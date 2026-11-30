import { resolve } from 'node:path';
import { renderToString } from 'react-dom/server';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import {
  MosaicRenderer,
  MosaicI18nProvider,
  PROTOCOL_COMPONENTS,
  validateUiProtocol,
  DatePicker,
} from '..';
import { buildLivePreviewPayload } from '../../../../tools/vscode-mosaic/src/compiler';

describe('mosaic-ui-react v6.3.0 Protocol Forms, SSR Parity & VS Code Protocol Mode', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('validates Form constraints in mosaic-ui-react/protocol, renders FormErrorSummary on invalid submit, and emits values on valid submit', () => {
    const onAction = vi.fn();
    const schema = {
      type: 'Form',
      id: 'deploy-form',
      props: { ariaLabel: 'Deploy settings' },
      action: { name: 'deploy_submit', payload: { env: 'prod' } },
      children: [
        {
          type: 'Field',
          props: { label: 'Service Name', required: true },
          children: [
            {
              type: 'TextField',
              props: {
                name: 'service',
                placeholder: 'api-gateway',
                required: true,
                minLength: 3,
                pattern: '^[a-z0-9-]+$',
              },
            },
          ],
        },
        {
          type: 'Select',
          props: {
            name: 'region',
            label: 'Region',
            options: [
              { value: 'us-east', label: 'US East' },
              { value: 'ap-southeast', label: 'AP Southeast' },
            ],
            defaultValue: 'ap-southeast',
          },
        },
        {
          type: 'Switch',
          props: { name: 'canary', label: 'Canary rollout', defaultChecked: true },
        },
        {
          type: 'NumberField',
          props: { name: 'replicas', label: 'Replicas', min: 1, max: 10, defaultValue: 2 },
        },
        {
          type: 'Button',
          text: 'Deploy Now',
          props: { type: 'submit', variant: 'primary' },
        },
      ],
    };

    expect(PROTOCOL_COMPONENTS.length).toBeGreaterThanOrEqual(34);
    expect(validateUiProtocol(schema).valid).toBe(true);

    render(<MosaicRenderer node={schema} onAction={onAction} />);

    // Submit empty required field -> renders FormErrorSummary AND field-level error, does NOT emit action
    fireEvent.click(screen.getByRole('button', { name: 'Deploy Now' }));
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getAllByText(/Service Name is required/i).length).toBeGreaterThanOrEqual(2);
    expect(onAction).not.toHaveBeenCalled();

    // Fill invalid pattern (< 3 chars) -> catches pattern / minLength cleanly
    const input = screen.getByPlaceholderText('api-gateway') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'BAD!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Deploy Now' }));
    expect(screen.getAllByText(/Service Name format is invalid/i).length).toBeGreaterThanOrEqual(2);
    expect(onAction).not.toHaveBeenCalled();

    // Fill valid slug & submit -> clears summary and emits structured payload.values
    fireEvent.change(input, { target: { value: 'edge-proxy' } });
    fireEvent.click(screen.getByRole('button', { name: 'Deploy Now' }));

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction).toHaveBeenCalledWith({
      action: 'deploy_submit',
      component: 'Form',
      nodeId: 'deploy-form',
      payload: {
        env: 'prod',
        values: {
          service: 'edge-proxy',
          region: 'ap-southeast',
          canary: true,
          replicas: 2,
        },
      },
    });
  });

  it('produces zero React useLayoutEffect warnings during server render of layout-measuring primitives', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const html = renderToString(
      <MosaicI18nProvider locale="vi">
        <DatePicker label="Ngày phát hành" defaultValue={new Date(2026, 0, 15)} />
      </MosaicI18nProvider>,
    );

    expect(html).toContain('Ngày phát hành');
    const messages = [
      ...errSpy.mock.calls.map((c) => c.join(' ')),
      ...warnSpy.mock.calls.map((c) => c.join(' ')),
    ];
    expect(messages.some((m) => /useLayoutEffect/i.test(m))).toBe(false);
  });

  it('compiles .mosaic.json files in protocol mode with live dirty buffer overrides for VS Code Live Preview', () => {
    const absProtocolPath = resolve(process.cwd(), 'tmp-screen.mosaic.json');
    const sampleJson = JSON.stringify({
      type: 'Form',
      children: [{ type: 'TextField', props: { name: 'token', label: 'API Key' } }],
    });
    const overrides = new Map<string, string>([[absProtocolPath, sampleJson]]);

    const payload = buildLivePreviewPayload(process.cwd(), absProtocolPath, overrides);
    expect(payload.mode).toBe('protocol');
    expect(payload.compileError).toBeNull();
    expect(payload.protocolSource).toBe(sampleJson);
    expect(payload.entryModule).toBe('src/components/ui/protocol/index.ts');
    expect(Object.keys(payload.modules)).toContain('src/components/ui/protocol/McpAppHost.tsx');
    expect(Object.keys(payload.modules)).toContain('src/components/ui/protocol/MosaicRenderer.tsx');
  });
});
