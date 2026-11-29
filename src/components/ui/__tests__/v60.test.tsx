import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  McpAppHost,
  MosaicRenderer,
  parseStreamingUiJson,
  validateUiProtocol,
  type MosaicActionEvent,
} from '../index';
// @ts-expect-error ESM bin script verified directly in Vitest
import { handleRpcRequest } from '../../../../bin/mosaic-mcp.mjs';

describe('v6.0.0 — Agentic Generative UI Protocol, Streaming Repair & MCP App Bridge', () => {
  it('deterministically repairs partial streaming LLM JSON and renders progressive UI without crashing', () => {
    const partial =
      '{"type":"Stack","props":{"gap":12},"children":[{"type":"Heading","text":"Deploying cluster"},{"type":"StatCard","props":{"label":"Uptime","value":"99.98%';

    const parsed = parseStreamingUiJson(partial);
    expect(parsed.complete).toBe(false);
    expect(parsed.repaired).toBe(true);
    expect(parsed.node?.type).toBe('Stack');

    render(<MosaicRenderer partialJson={partial} streaming />);
    expect(screen.getByRole('heading', { name: 'Deploying cluster' })).toBeInTheDocument();
    expect(screen.getByText('Uptime')).toBeInTheDocument();
    expect(screen.getByText('99.98%')).toBeInTheDocument();
  });

  it('strips unsafe props, prototype keys, unknown tags, XSS URLs, and enforces depth/node limits', () => {
    const hostile = {
      type: 'Stack',
      props: {
        dangerouslySetInnerHTML: { __html: '<img src=x onerror=alert(1)>' },
        onClick: 'alert(1)',
        href: 'javascript:alert(1)',
      },
      children: [
        {
          type: 'ScriptInjection',
          text: 'evil',
        },
        {
          type: 'StreamingMessage',
          props: {
            role: 'assistant',
            content: 'Hello',
            citations: [{ label: 'Bad Source', href: 'javascript:evil()' }],
          },
        },
      ],
    };

    const report = validateUiProtocol(hostile);
    expect(report.valid).toBe(false);
    const rules = report.issues.map((i) => i.rule);
    expect(rules).toContain('blocked-prop');
    expect(rules).toContain('unsafe-url');
    expect(rules).toContain('unknown-component');
    // Citation href was stripped while preserving safe label
    const streamNode = report.sanitizedNode?.children?.[0];
    expect(streamNode?.type).toBe('StreamingMessage');
    expect((streamNode?.props?.citations as Array<{ label: string; href?: string }>)[0].href).toBeUndefined();

    // Enforce maxDepth
    const deep = validateUiProtocol(
      {
        type: 'Stack',
        children: [{ type: 'Stack', children: [{ type: 'Heading', text: 'Too deep' }] }],
      },
      { maxDepth: 2 },
    );
    expect(deep.valid).toBe(false);
    expect(deep.issues.some((i) => i.rule === 'max-depth-exceeded')).toBe(true);
  });

  it('emits structured declarative MosaicActionEvent payloads from Button, ToolCallCard & DiffViewer', async () => {
    const user = userEvent.setup();
    const events: MosaicActionEvent[] = [];

    render(
      <MosaicRenderer
        onAction={(e) => events.push(e)}
        node={{
          type: 'Stack',
          children: [
            {
              id: 'btn-run',
              type: 'Button',
              text: 'Execute Migration',
              action: { name: 'run_migration', payload: { env: 'staging' } },
            },
            {
              id: 'tool-1',
              type: 'ToolCallCard',
              props: {
                toolName: 'apply_patch',
                status: 'queued',
                requiresApproval: true,
              },
              action: { name: 'patch_decision', payload: { toolId: 't-1' } },
            },
            {
              id: 'diff-1',
              type: 'DiffViewer',
              props: {
                filename: 'schema.sql',
                lines: [{ type: 'add', lineNumber: 1, content: 'ALTER TABLE users;' }],
              },
            },
          ],
        }}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Execute Migration' }));
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    await user.click(screen.getByRole('button', { name: 'Accept' }));

    expect(events).toEqual([
      {
        action: 'run_migration',
        component: 'Button',
        nodeId: 'btn-run',
        payload: { env: 'staging' },
      },
      {
        action: 'patch_decision',
        component: 'ToolCallCard',
        nodeId: 'tool-1',
        payload: { toolId: 't-1', decision: 'approve' },
      },
      {
        action: 'accept_hunk',
        component: 'DiffViewer',
        nodeId: 'diff-1',
        payload: { decision: 'accept' },
      },
    ]);
  });

  it('updates theme/UI live via McpAppHost postMessage bridge and validates via MCP server tool', async () => {
    const onAction = vi.fn();
    const { container } = render(
      <McpAppHost
        initialNode={{ type: 'Heading', text: 'Initial Host' }}
        onAction={onAction}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Initial Host' })).toBeInTheDocument();

    act(() => {
      fireEvent(
        window,
        new MessageEvent('message', {
          data: { type: 'mosaic:theme', surface: 'dark', dir: 'rtl' },
        }),
      );
      fireEvent(
        window,
        new MessageEvent('message', {
          data: {
            type: 'mosaic:render',
            node: {
              type: 'Alert',
              props: { tone: 'success', title: 'Live MCP Update' },
            },
          },
        }),
      );
    });

    const hostEl = container.querySelector('[data-mosaic-mcp-host="true"]');
    expect(hostEl).toHaveAttribute('data-surface', 'dark');
    expect(hostEl).toHaveAttribute('dir', 'rtl');
    expect(screen.getByText('Live MCP Update')).toBeInTheDocument();

    const rpcRes = handleRpcRequest({
      jsonrpc: '2.0',
      id: 99,
      method: 'tools/call',
      params: {
        name: 'validate_ui_protocol',
        arguments: {
          payload: { type: 'Heading', props: { level: 1 }, text: 'Verified by MCP' },
        },
      },
    }) as { result: { content: Array<{ text: string }> } };

    const parsedRpc = JSON.parse(rpcRes.result.content[0].text) as { valid: boolean; nodeCount: number };
    expect(parsedRpc.valid).toBe(true);
    expect(parsedRpc.nodeCount).toBe(1);
  });
});
