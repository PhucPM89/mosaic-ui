import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { renderToString } from 'react-dom/server';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import {
  Button,
  Combobox,
  DropdownMenu,
  Field,
  HoverCard,
  McpAppHost,
  MosaicCoreRenderer,
  MosaicI18nProvider,
  MosaicRenderer,
  Popover,
  PROTOCOL_COMPONENT_SPECS,
  Select,
  Switch,
  TimePicker,
  Tooltip,
  TooltipProvider,
  isSafeRegexPattern,
  validateUiProtocol,
} from '..';
import { McpCoreAppHost } from '../../../subpaths/protocol-core';

describe('mosaic-ui-react v7.0 Modular Protocol, SSR Overlay Parity, ReDoS & A11y Hardening', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('produces zero useLayoutEffect warnings during SSR across all floating overlay & input components', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const html = renderToString(
      <MosaicI18nProvider locale="en">
        <TooltipProvider>
          <div>
            <Select label="Region" options={[{ value: 'us', label: 'US' }]} />
            <Combobox label="Tags" options={[{ value: 'a', label: 'Alpha' }]} />
            <TimePicker label="Window" defaultValue="09:30" />
            <DropdownMenu
              trigger={(p) => <Button {...p}>Menu</Button>}
              items={[{ id: 'one', label: 'Action', onSelect: () => {} }]}
            />
            <Tooltip content="Tip">
              <Button>Hover</Button>
            </Tooltip>
            <Popover trigger={(p) => <Button {...p}>Pop</Button>}>
              {() => <span>Body</span>}
            </Popover>
            <HoverCard trigger={<Button>Card</Button>}>
              <span>Details</span>
            </HoverCard>
          </div>
        </TooltipProvider>
      </MosaicI18nProvider>,
    );

    expect(html).toContain('Region');
    const messages = [
      ...errSpy.mock.calls.map((c) => c.join(' ')),
      ...warnSpy.mock.calls.map((c) => c.join(' ')),
    ];
    expect(messages.some((m) => /useLayoutEffect/i.test(m))).toBe(false);
  });

  it('focuses Select trigger on FormErrorSummary click and wires Switch through FieldContext', () => {
    const onAction = vi.fn();
    render(
      <div>
        <Field label="Maintenance mode" disabled>
          <Switch label="Maintenance mode" />
        </Field>
        <MosaicRenderer
          onAction={onAction}
          node={{
            type: 'Form',
            children: [
              {
                type: 'Select',
                props: {
                  name: 'region',
                  label: 'Target Region',
                  required: true,
                  options: [{ value: 'ap', label: 'AP Southeast' }],
                },
              },
              { type: 'Button', text: 'Continue', props: { type: 'submit' } },
            ],
          }}
        />
      </div>,
    );

    const switchInput = screen.getByRole('switch') as HTMLInputElement;
    expect(switchInput.disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    const summaryLink = screen.getByRole('button', { name: /Target Region: Target Region is required/i });
    fireEvent.click(summaryLink);
    expect(document.activeElement?.id).toBe('mosaic-field-region');
    expect(onAction).not.toHaveBeenCalled();
  });

  it('blocks ReDoS regex patterns and untrusted cross-origin McpAppHost messages by default', () => {
    expect(isSafeRegexPattern('^[a-z0-9-]+$')).toBe(true);
    expect(isSafeRegexPattern('(a+)+$')).toBe(false);

    const report = validateUiProtocol({
      type: 'TextField',
      props: { name: 'slug', pattern: '(a+)+$' },
    });
    expect(report.valid).toBe(false);
    expect(report.issues.some((i) => i.rule === 'unsafe-pattern')).toBe(true);

    render(<McpAppHost initialNode={{ type: 'Text', text: 'Safe host' }} />);
    fireEvent(
      window,
      new MessageEvent('message', {
        origin: 'https://evil.example',
        data: { type: 'mosaic:render', node: { type: 'Text', text: 'Spoofed cross-origin' } },
      }),
    );
    expect(screen.queryByText('Spoofed cross-origin')).toBeNull();
    expect(screen.getByText('Safe host')).toBeTruthy();
  });

  it('renders mosaic-ui-react/protocol/core lightly and reports missing optional plugins clearly', () => {
    render(
      <McpCoreAppHost
        initialNode={{
          type: 'Stack',
          children: [
            { type: 'StatCard', props: { label: 'Core Ready', value: '16' } },
            { type: 'DataTable', props: { columns: [], rows: [] } },
          ],
        }}
      />,
    );
    expect(screen.getByText('Core Ready')).toBeTruthy();
    expect(screen.getByText(/Plugin adapter not registered for "DataTable"/)).toBeTruthy();

    render(<MosaicCoreRenderer node={{ type: 'Heading', text: 'Core Title' }} />);
    expect(screen.getByRole('heading', { name: 'Core Title' })).toBeTruthy();
  });

  it('serves streaming validation and 35-component mosaic://protocol-schema over MCP stdio', () => {
    expect(PROTOCOL_COMPONENT_SPECS).toHaveLength(35);
    const mcpPath = resolve(process.cwd(), 'bin/mosaic-mcp.mjs');
    const stdout = execFileSync(process.execPath, [mcpPath], {
      encoding: 'utf8',
      input: [
        JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: 'validate_ui_protocol',
            arguments: {
              payload: '{"type":"Stack","children":[{"type":"StatCard","props":{"label":"OK","value":"1"}},{"type":"StatC',
              streaming: true,
            },
          },
        }),
        JSON.stringify({
          jsonrpc: '2.0',
          id: 2,
          method: 'resources/read',
          params: { uri: 'mosaic://protocol-schema' },
        }),
      ].join('\n') + '\n',
    });

    const [valRes, schemaRes] = stdout.trim().split(/\r?\n/).map((l) => JSON.parse(l));
    const valPayload = JSON.parse(valRes.result.content[0].text) as {
      valid: boolean;
      sanitizedNode: { children: Array<{ type: string }> };
    };
    expect(valPayload.valid).toBe(true);
    expect(valPayload.sanitizedNode.children[1].type).toBe('Skeleton');

    const schemaDoc = JSON.parse(schemaRes.result.contents[0].text) as {
      'x-components': Array<{ type: string }>;
    };
    expect(schemaDoc['x-components']).toHaveLength(35);
  });
});
