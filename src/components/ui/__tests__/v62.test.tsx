import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import {
  MosaicRenderer,
  McpAppHost,
  parseStreamingUiJson,
  validateUiProtocol,
} from '..';

describe('mosaic-ui-react v6.2.0 Protocol & Host Suite', () => {
  afterEach(() => {
    cleanup();
    delete (window as { acquireVsCodeApi?: unknown }).acquireVsCodeApi;
    vi.restoreAllMocks();
  });

  it('replaces trailing partial child with Skeleton when streaming={true} and rejects when strict', () => {
    const partialJson = '{"type":"Stack","props":{"gap":"sm"},"children":[{"type":"StatCard","props":{"label":"Users","value":"42"}},{"type":"StatC';
    const parsed = parseStreamingUiJson(partialJson);
    expect(parsed.node).not.toBeNull();
    expect(parsed.repaired).toBe(true);

    const strictResult = validateUiProtocol(parsed.node!, { streaming: false });
    expect(strictResult.valid).toBe(false);
    expect(strictResult.issues.some((issue) => issue.rule === 'unknown-component')).toBe(true);

    const streamResult = validateUiProtocol(parsed.node!, { streaming: true });
    expect(streamResult.valid).toBe(true);
    const streamChildren = (streamResult.sanitizedNode?.children ?? []) as Array<{ type: string }>;
    expect(streamChildren).toHaveLength(2);
    expect(streamChildren[1].type).toBe('Skeleton');
    expect(streamResult.issues.some((issue) => issue.rule === 'streaming-partial-node')).toBe(true);

    const { container } = render(<MosaicRenderer partialJson={partialJson} streaming />);
    expect(screen.getByText('Users')).toBeTruthy();
    expect(container.querySelector('.ui-skeleton')).not.toBeNull();
  });

  it('renders DataTable with declarative formatters, interactive Tabs, and Accordion from JSON', () => {
    const onAction = vi.fn();

    render(
      <MosaicRenderer
        onAction={onAction}
        node={{
          type: 'Stack',
          props: { gap: 'md' },
          children: [
            {
              type: 'DataTable',
              props: {
                rowKey: 'id',
                searchable: true,
                columns: [
                  { key: 'id', header: 'Endpoint', format: 'code' },
                  { key: 'latency', header: 'P95 ms', format: 'number', sortable: true },
                  { key: 'health', header: 'Status', format: 'status' },
                ],
                rows: [
                  { id: '/v1/chat', latency: 42, health: 'success' },
                  { id: '/v1/embed', latency: 18, health: 'warning' },
                ],
              },
            },
            {
              type: 'Tabs',
              props: {
                ariaLabel: 'Inspector tabs',
                items: [
                  {
                    id: 'overview',
                    label: 'Overview',
                    content: 'Overview content ready',
                  },
                  {
                    id: 'faq',
                    label: 'Details',
                    child: {
                      type: 'Accordion',
                      props: {
                        items: [
                          { id: 'sec-1', title: 'Security Policy', content: 'Zero runtime JS eval.' },
                        ],
                      },
                    },
                  },
                ],
              },
            },
          ],
        }}
      />,
    );

    expect(screen.getByText('/v1/chat').tagName).toBe('CODE');
    expect(screen.getByText('success')).toBeTruthy();
    expect(screen.getByText('Overview content ready')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Details' }));
    expect(onAction).toHaveBeenCalledWith({
      action: 'tab_change',
      component: 'Tabs',
      payload: { activeId: 'faq' },
    });
    expect(screen.getByText('Security Policy')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Security Policy/ }));
    expect(screen.getByText('Zero runtime JS eval.')).toBeTruthy();
  });

  it('emits mosaic:ready v6.2 to acquireVsCodeApi and enforces allowedOrigins', () => {
    const postMessageMock = vi.fn();
    (window as { acquireVsCodeApi?: () => { postMessage: (msg: unknown) => void } }).acquireVsCodeApi =
      () => ({ postMessage: postMessageMock });
    const onAction = vi.fn();

    render(
      <McpAppHost
        allowedOrigins={['https://trusted.example']}
        targetOrigin="https://trusted.example"
        onAction={onAction}
        initialNode={{
          type: 'Button',
          text: 'Run Check',
          action: { name: 'run_check' },
        }}
      />,
    );

    expect(postMessageMock).toHaveBeenCalledWith({
      type: 'mosaic:ready',
      protocolVersion: '9.0',
    });

    fireEvent(
      window,
      new MessageEvent('message', {
        origin: 'https://untrusted.example',
        data: {
          type: 'mosaic:render',
          node: { type: 'Text', text: 'Injected text' },
        },
      }),
    );
    expect(screen.queryByText('Injected text')).toBeNull();

    fireEvent(
      window,
      new MessageEvent('message', {
        origin: 'https://trusted.example',
        data: {
          type: 'mosaic:render',
          node: { type: 'Text', text: 'Trusted update' },
        },
      }),
    );
    expect(screen.getByText('Trusted update')).toBeTruthy();
  });
});
