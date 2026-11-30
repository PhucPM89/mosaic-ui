import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  MosaicRenderer,
  Portal,
  StreamingMessage,
  isSafeProtocolHref,
  validateUiProtocol,
  type MosaicActionEvent,
} from '..';
import { McpCoreAppHost } from '../../../subpaths/protocol-core';
import * as AlertExports from '../Alert';
import * as ActionControlsExports from '../ActionControls';

describe('mosaic-ui-react v8.0.0 fixes, atomic splits, reactive state, MCP/AG-UI adapters & CLI 3-way merge', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    delete (window as { acquireVsCodeApi?: unknown }).acquireVsCodeApi;
  });

  it('aligns ToolCallCard statuses across schema validation and runtime icon rendering', () => {
    expect(
      validateUiProtocol({ type: 'ToolCallCard', props: { toolName: 'deploy', status: 'completed' } })
        .valid,
    ).toBe(true);
    expect(
      validateUiProtocol({ type: 'ToolCallCard', props: { toolName: 'deploy', status: 'success' } })
        .valid,
    ).toBe(true);

    const { container } = render(
      <MosaicRenderer
        node={{
          type: 'Stack',
          children: [
            { type: 'ToolCallCard', props: { toolName: 'schema-ok', status: 'success' } },
            { type: 'ToolCallCard', props: { toolName: 'schema-err', status: 'error' } },
          ],
        }}
      />,
    );
    expect(container.querySelector('.ui-status-cell--success')).not.toBeNull();
    expect(container.querySelector('.ui-status-cell--error')).not.toBeNull();
  });

  it('blocks protocol-relative // URLs, safely terminates markdown tables, and merges Portal ancestor CSS vars', () => {
    expect(isSafeProtocolHref('https://mosaic-ui.dev/docs')).toBe(true);
    expect(isSafeProtocolHref('/relative/path')).toBe(true);
    expect(isSafeProtocolHref('#section')).toBe(true);
    expect(isSafeProtocolHref('//evil.com/phish')).toBe(false);
    expect(isSafeProtocolHref('javascript:alert(1)')).toBe(false);

    render(
      <StreamingMessage
        role="assistant"
        markdown
        content={'Intro text\n| Col |\n| --- |\n| [Bad](//evil.com) |'}
      />,
    );
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getByText('Bad').tagName).not.toBe('A');

    const { container } = render(
      <div style={{ '--accent': '#047857' } as Record<string, string>}>
        <div style={{ padding: 12 }}>
          <Portal>
            <div data-testid="portal-child">Inherited</div>
          </Portal>
        </div>
      </div>,
    );
    void container;
    const portalRoot = document.body.querySelector('.ui-portal-root') as HTMLElement;
    expect(portalRoot).not.toBeNull();
    expect(portalRoot.style.getPropertyValue('--accent')).toBe('#047857');
  });

  it('fixes base.css class selectors, agent.css slices, Checkbox id focus forwarding, and atomic Alert/ActionControls splits', () => {
    const rootDir = resolve(__dirname, '../../../..');
    const baseCss = readFileSync(resolve(rootDir, 'src/components/ui/styles/base.css'), 'utf8');
    expect(baseCss).toContain("[class*=' ui-']");
    const agentCss = readFileSync(resolve(rootDir, 'dist-lib/agent.css'), 'utf8');
    expect(agentCss).toContain('.ui-btn');
    expect(agentCss).toContain('.ui-codeblock');

    expect(AlertExports.Alert).toBeTruthy();
    expect(AlertExports.Banner).toBeTruthy();
    expect(typeof ActionControlsExports.HoldToConfirmButton).toBe('function');
    expect(typeof ActionControlsExports.ToggleGroup).toBe('function');
    expect(ActionControlsExports.ToggleButton).toBeTruthy();

    render(
      <MosaicRenderer
        node={{
          type: 'Form',
          props: { ariaLabel: 'Terms' },
          children: [
            { type: 'Checkbox', props: { name: 'agree', label: 'Agree', required: true } },
            { type: 'Button', text: 'Submit', props: { type: 'submit' } },
          ],
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    const errBtn = screen.getByRole('button', { name: /Agree must be enabled/i });
    const checkbox = document.getElementById('mosaic-field-agree');
    expect(checkbox).not.toBeNull();
    fireEvent.click(errBtn);
    expect(document.activeElement).toBe(checkbox);
  });

  it('supports zero-eval Reactive Protocol state store ($bind, visibleWhen, disabledWhen, action.setState)', async () => {
    const user = userEvent.setup();
    const events: MosaicActionEvent[] = [];

    expect(
      validateUiProtocol({
        type: 'Alert',
        visibleWhen: { op: 'eval' as never, path: '/x' },
      }).valid,
    ).toBe(false);

    render(
      <MosaicRenderer
        onAction={(ev) => events.push(ev)}
        node={{
          type: 'Stack',
          state: { agreed: false, advanced: false, tagLabel: 'Draft' },
          children: [
            {
              type: 'Checkbox',
              bind: '/agreed',
              props: { name: 'agreed', label: 'Accept terms' },
            },
            {
              type: 'Button',
              text: 'Toggle Details',
              action: {
                name: 'toggle_details',
                setState: {
                  advanced: { $toggle: '/advanced' },
                  tagLabel: 'Live Ready',
                },
              },
            },
            {
              type: 'Tag',
              props: { label: { $bind: '/tagLabel' } },
            },
            {
              type: 'Alert',
              visibleWhen: { op: 'truthy', path: '/advanced' },
              props: { tone: 'success', title: 'Advanced Panel Open' },
            },
            {
              type: 'Button',
              text: 'Continue',
              disabledWhen: { op: 'not', path: '/agreed' },
              action: { name: 'continue' },
            },
          ],
        }}
      />,
    );

    expect(screen.queryByText('Advanced Panel Open')).toBeNull();
    expect(screen.getByText('Draft')).toBeTruthy();
    const continueBtn = screen.getByRole('button', { name: 'Continue' }) as HTMLButtonElement;
    expect(continueBtn.disabled).toBe(true);

    await user.click(screen.getByRole('checkbox', { name: /Accept terms/i }));
    expect(continueBtn.disabled).toBe(false);

    await user.click(screen.getByRole('button', { name: 'Toggle Details' }));
    expect(screen.getByText('Advanced Panel Open')).toBeTruthy();
    expect(screen.getByText('Live Ready')).toBeTruthy();
    expect(events.some((e) => e.action === 'toggle_details')).toBe(true);
  });

  it('speaks MCP Apps JSON-RPC 2.0 and AG-UI STATE_SNAPSHOT/STATE_DELTA natively in McpCoreAppHost', async () => {
    const postMessage = vi.fn();
    (window as { acquireVsCodeApi?: unknown }).acquireVsCodeApi = () => ({ postMessage });

    render(
      <McpCoreAppHost
        surface="light"
        initialNode={{
          type: 'Stack',
          state: { status: 'Initial' },
          children: [
            { type: 'Tag', props: { label: { $bind: '/status' } } },
            { type: 'Button', text: 'Ping Host', action: { name: 'ping_host' } },
          ],
        }}
      />,
    );

    // 1. MCP Apps handshake sets dark + rtl and responds with JSON-RPC result
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            jsonrpc: '2.0',
            id: 99,
            method: 'ui/initialize',
            params: { hostContext: { theme: 'dark', dir: 'rtl' } },
          },
        }),
      );
    });
    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        jsonrpc: '2.0',
        id: 99,
        result: expect.objectContaining({ protocolVersion: '2025-11-21' }),
      }),
    );
    const hostEl = document.querySelector('[data-mosaic-mcp-host="true"]') as HTMLElement;
    expect(hostEl.getAttribute('data-surface')).toBe('dark');
    expect(hostEl.getAttribute('dir')).toBe('rtl');

    // 2. AG-UI STATE_DELTA mutates /state/status cleanly
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            type: 'STATE_DELTA',
            delta: [{ op: 'replace', path: '/status', value: 'Synchronized' }],
          },
        }),
      );
    });
    expect(screen.getByText('Synchronized')).toBeTruthy();

    // 3. Action emits both mosaic:action and MCP Apps ui/message notification
    fireEvent.click(screen.getByRole('button', { name: 'Ping Host' }));
    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        jsonrpc: '2.0',
        method: 'ui/message',
      }),
    );

    // 4. MCP Apps ui/notifications/tool-result replaces widget
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            jsonrpc: '2.0',
            method: 'ui/notifications/tool-result',
            params: {
              structuredContent: {
                ui: { type: 'Heading', text: 'Rendered From Tool Result' },
              },
            },
          },
        }),
      );
    });
    expect(screen.getByText('Rendered From Tool Result')).toBeTruthy();
  });

  it('handles mosaic-ui-react/* NPM imports in VS Code Extension preview compiler', async () => {
    const rootDir = resolve(__dirname, '../../../..');
    const { buildLivePreviewPayload } = await import('../../../../tools/vscode-mosaic/src/compiler');

    const consumerAppPath = resolve(rootDir, 'examples/vite-ai-workspace/src/App.tsx');
    const payload = buildLivePreviewPayload(rootDir, consumerAppPath);
    expect(payload.compileError).toBeNull();
    expect(payload.modules['mosaic-ui-react/actions']).toBeDefined();
    expect(payload.modules['mosaic-ui-react/protocol/core']).toBeDefined();
  });

  it('tracks tokens.css in mosaic-ui diff and preserves local edits via 3-way CLI merge', () => {
    const rootDir = resolve(__dirname, '../../../..');
    const cli = resolve(rootDir, 'bin/mosaic-ui.mjs');
    const tmp = mkdtempSync(join(tmpdir(), 'mosaic-cli-v80-'));
    try {
      mkdirSync(join(tmp, 'src'), { recursive: true });
      writeFileSync(join(tmp, 'package.json'), JSON.stringify({ name: 'cli-test', version: '1.0.0' }));

      execFileSync(process.execPath, [cli, 'add', 'Button', '--dest', 'src/components/ui'], {
        cwd: tmp,
        encoding: 'utf8',
      });

      const buttonPath = join(tmp, 'src/components/ui/Button.tsx');
      const localEdited = `${readFileSync(buttonPath, 'utf8')}\n// custom-team-override\n`;
      writeFileSync(buttonPath, localEdited, 'utf8');

      // Mutate tokens.css and confirm `mosaic-ui diff --check` detects it
      const tokensPath = join(tmp, 'src/styles/tokens.css');
      writeFileSync(tokensPath, `${readFileSync(tokensPath, 'utf8')}\n/* custom */\n`, 'utf8');
      expect(() =>
        execFileSync(process.execPath, [cli, 'diff', '--dest', 'src/components/ui', '--check'], {
          cwd: tmp,
          stdio: 'pipe',
        }),
      ).toThrow();

      // Update with --merge preserves custom team override via 3-way snapshot merge
      execFileSync(process.execPath, [cli, 'update', 'Button', '--dest', 'src/components/ui', '--merge'], {
        cwd: tmp,
        encoding: 'utf8',
      });
      expect(readFileSync(buttonPath, 'utf8')).toContain('// custom-team-override');
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('keeps bin/mosaic-mcp.mjs compose_screen and schema vm fallback clean', async () => {
    // @ts-expect-error untyped ESM MCP server module
    const mcp = await import('../../../../bin/mosaic-mcp.mjs');
    const blueprint = mcp.composeScreen({ intent: 'core widget telemetry' });
    expect(blueprint.importStatements.some((s: string) => s.includes('mosaic-ui-react/protocol/core'))).toBe(true);
    const loadingBlueprint = mcp.composeScreen({ intent: 'status loading banner' });
    expect(loadingBlueprint.cliCopyOwnCommand).toContain('Progress');
    expect(loadingBlueprint.cliCopyOwnCommand).not.toContain('Disclosure');
  });
});
