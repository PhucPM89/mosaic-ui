import * as cryptoMod from 'node:crypto';
import * as fsMod from 'node:fs';
import { readFileSync } from 'node:fs';
import * as pathMod from 'node:path';
import { resolve } from 'node:path';
import ts from 'typescript';
import React from 'react';
import ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';
import * as jsxRuntime from 'react/jsx-runtime';
import * as LucideReact from 'lucide-react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  McpAppHost,
  MosaicRenderer,
  applyProtocolPatch,
  validateUiProtocol,
  type MosaicUiNode,
} from '..';
import { McpCoreAppHost } from '../../../subpaths/protocol-core';
import * as SplitButtonExports from '../SplitButton';
import * as ProgressExports from '../Progress';
import * as StatCardExports from '../StatCard';

describe('mosaic-ui-react v7.1.0 protocol, atomic splits, telemetry, and webview verification', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    delete (window as { acquireVsCodeApi?: unknown }).acquireVsCodeApi;
    delete (window as { __MOSAIC_VENDOR__?: unknown }).__MOSAIC_VENDOR__;
    delete (window as { __MOSAIC_MOD_FACTORIES__?: unknown }).__MOSAIC_MOD_FACTORIES__;
    delete (window as { __MOSAIC_REFRESH__?: unknown }).__MOSAIC_REFRESH__;
  });

  it('allows mosaic-ui-react/protocol/core and modular CSS slices in verify-ui-live allowlist', async () => {
    // @ts-expect-error untyped ESM verification module
    const mod = await import('../../../../bin/verify-ui-live.mjs');
    const re: RegExp = mod.ALLOWED_SNIPPET_SPECIFIER;
    expect(re.test('mosaic-ui-react/protocol/core')).toBe(true);
    expect(re.test('mosaic-ui-react/protocol')).toBe(true);
    expect(re.test('mosaic-ui-react/tokens.css')).toBe(true);
    expect(re.test('mosaic-ui-react/protocol.css')).toBe(true);
    expect(re.test('mosaic-ui-react/actions.css')).toBe(true);
    expect(re.test('fs')).toBe(false);
    expect(re.test('node:child_process')).toBe(false);
  });

  it('splits SplitButton, Progress, and StatCard cleanly with preserved public exports', async () => {
    expect(SplitButtonExports.SplitButton).toBeTruthy();
    expect(typeof ProgressExports.Progress).toBe('function');
    expect(typeof ProgressExports.Skeleton).toBe('function');
    expect(StatCardExports.StatCard).toBeTruthy();

    const buttonSubpath = await import('../../../subpaths/button');
    expect('SplitButton' in buttonSubpath).toBe(false);
    const actionsSubpath = await import('../../../subpaths/actions');
    expect(actionsSubpath.SplitButton).toBeTruthy();
  });

  it('trusts opaque "null" sandbox parent messages via event.source === window.parent and emits mosaic:error', async () => {
    const postMessage = vi.fn();
    (window as { acquireVsCodeApi?: unknown }).acquireVsCodeApi = () => ({ postMessage });
    const errors: Array<{ code: string; message: string }> = [];

    render(
      <McpCoreAppHost
        onError={(err) => errors.push(err)}
        initialNode={{ type: 'Heading', text: 'Initial Widget' }}
      />,
    );

    const parentMock = window.parent;
    const spoofedSource = {} as MessageEventSource;

    // Untrusted source with opaque origin "null" MUST be rejected
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: 'null',
          source: spoofedSource,
          data: { type: 'mosaic:render', node: { type: 'Heading', text: 'Spoofed' } },
        }),
      );
    });
    expect(screen.queryByText('Spoofed')).toBeNull();
    expect(screen.getByText('Initial Widget')).toBeTruthy();

    // Legitimate parent window even under opaque "null" origin MUST be accepted
    await act(async () => {
      Object.defineProperty(window, 'parent', { configurable: true, value: { postMessage } });
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: 'null',
          source: window.parent,
          data: {
            type: 'mosaic:render',
            partialJson: '{"type":"Stack","children":[]}',
            streaming: false,
          },
        }),
      );
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: 'null',
          source: window.parent,
          data: {
            type: 'mosaic:render',
            partialJson: '{"bad_json',
            streaming: false,
          },
        }),
      );
      Object.defineProperty(window, 'parent', { configurable: true, value: parentMock });
    });

    await waitFor(() => {
      expect(errors.length).toBeGreaterThanOrEqual(1);
    });
    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'mosaic:error',
        detail: expect.objectContaining({ code: expect.any(String) }),
      }),
    );
  });

  it('merges newly streamed ProtocolForm fields without overwriting user-edited input values', async () => {
    const user = userEvent.setup();
    const firstSchema: MosaicUiNode = {
      type: 'Form',
      props: { ariaLabel: 'Deploy form' },
      children: [
        {
          type: 'TextField',
          props: { name: 'service', label: 'Service', defaultValue: 'api' },
        },
        { type: 'Button', text: 'Save', props: { type: 'submit' } },
      ],
    };

    const { rerender } = render(<MosaicRenderer node={firstSchema} />);
    const serviceInput = screen.getByLabelText('Service') as HTMLInputElement;
    await user.clear(serviceInput);
    await user.type(serviceInput, 'billing-worker');
    expect(serviceInput.value).toBe('billing-worker');

    const secondSchema: MosaicUiNode = {
      type: 'Form',
      props: { ariaLabel: 'Deploy form' },
      children: [
        {
          type: 'TextField',
          props: { name: 'service', label: 'Service', defaultValue: 'api' },
        },
        {
          type: 'NumberField',
          props: { name: 'replicas', label: 'Replicas', defaultValue: 3 },
        },
        { type: 'Button', text: 'Save', props: { type: 'submit' } },
      ],
    };

    rerender(<MosaicRenderer node={secondSchema} />);
    expect((screen.getByLabelText('Service') as HTMLInputElement).value).toBe('billing-worker');
    expect((screen.getByLabelText('Replicas') as HTMLInputElement).value).toBe('3');
  });

  it('enforces per-component runtime prop constraints and emits Draft-2020-12 allOf rules in schema.json', () => {
    const badButton = validateUiProtocol({
      type: 'Button',
      text: 'Deploy',
      props: { variant: 'neon' },
    });
    expect(badButton.valid).toBe(false);
    expect(badButton.issues.some((i) => i.rule === 'invalid-prop')).toBe(true);

    const badTable = validateUiProtocol({
      type: 'DataTable',
      props: { columns: [], rows: 'not-an-array' },
    });
    expect(badTable.valid).toBe(false);
    expect(badTable.issues.some((i) => i.rule === 'invalid-prop')).toBe(true);

    const jsonSchema = JSON.parse(
      readFileSync(resolve(__dirname, '../../../../mosaic.protocol.schema.json'), 'utf8'),
    );
    expect(Array.isArray(jsonSchema.allOf)).toBe(true);
    expect(jsonSchema.allOf.length).toBeGreaterThanOrEqual(34);
    const btnBranch = jsonSchema.allOf.find(
      (b: { if?: { properties?: { type?: { const?: string } } } }) =>
        b?.if?.properties?.type?.const === 'Button',
    );
    const variantSchema = btnBranch.then.properties.props.properties.variant;
    expect(variantSchema.oneOf[0].enum).toContain('primary');
    expect(variantSchema.oneOf[1].$ref).toBe('#/$defs/BindRef');
  });

  it('applies RFC-6902 and @id protocol patches cleanly and blocks prototype pollution', () => {
    const base: MosaicUiNode = {
      type: 'Stack',
      children: [
        { id: 'alert-1', type: 'Alert', props: { tone: 'info', title: 'Pending' } },
        { type: 'Button', text: 'Trigger' },
      ],
    };
    const next = applyProtocolPatch(base, [
      { op: 'replace', path: '@id/alert-1/props/tone', value: 'success' },
      { op: 'replace', path: '/children/0/props/title', value: 'Healthy' },
      { op: 'add', path: '/children/-', value: { id: 'tag-1', type: 'Tag', props: { label: 'v7.1.0' } } },
    ]);

    expect(base.children).toHaveLength(2);
    expect(next.children).toHaveLength(3);
    expect(next.children?.[0].props?.tone).toBe('success');
    expect(next.children?.[0].props?.title).toBe('Healthy');
    expect(next.children?.[2].props?.label).toBe('v7.1.0');

    expect(() =>
      applyProtocolPatch(base, [{ op: 'replace', path: '/props/__proto__/polluted', value: true }]),
    ).toThrow(/Blocked prototype/i);
  });

  it('receives mosaic:patch updates over postMessage inside McpAppHost', async () => {
    render(
      <McpAppHost
        initialNode={{
          type: 'Stack',
          children: [{ id: 'status-alert', type: 'Alert', props: { tone: 'info', title: 'Queued' } }],
        }}
      />,
    );
    expect(screen.getByText('Queued')).toBeTruthy();

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            type: 'mosaic:patch',
            ops: [{ op: 'replace', path: '@id/status-alert/props/title', value: 'Deployed Live' }],
          },
        }),
      );
    });

    expect(screen.getByText('Deployed Live')).toBeTruthy();
  });

  it('executes real VS Code Extension buildWebviewHtml runtime in JSDOM and handles protocol live-update', async () => {
    const rootDir = resolve(__dirname, '../../../..');
    const compilerMod = await import('../../../../tools/vscode-mosaic/src/compiler');
    const { buildLivePreviewPayload } = compilerMod;

    const vscodeMock = {
      Uri: {
        file: (fsPath: string) => ({ fsPath, scheme: 'file', toString: () => `file://${fsPath}` }),
        joinPath: (base: { fsPath?: string }, ...parts: string[]) => {
          const joined = [base?.fsPath ?? '', ...parts].filter(Boolean).join('/');
          return { fsPath: joined, scheme: 'vscode-webview-resource', toString: () => joined };
        },
      },
      workspace: {
        workspaceFolders: [{ uri: { fsPath: rootDir } }],
        textDocuments: [],
        getWorkspaceFolder: () => ({ uri: { fsPath: rootDir } }),
      },
      window: {
        createOutputChannel: () => ({
          appendLine: () => undefined,
          show: () => undefined,
          dispose: () => undefined,
        }),
      },
    };
    const extSrc = readFileSync(resolve(rootDir, 'tools/vscode-mosaic/src/extension.ts'), 'utf8');
    const extJs = ts.transpileModule(extSrc, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const extMod = {
      exports: {} as {
        buildWebviewHtml: (
          webview: { cspSource: string; asWebviewUri: (u: unknown) => unknown },
          extUri: unknown,
          payload: unknown,
        ) => string;
      },
    };
    new Function('require', 'module', 'exports', extJs)(
      (spec: string) => {
        if (spec === 'vscode') return vscodeMock;
        if (spec === './compiler') return compilerMod;
        if (spec === 'node:crypto') return cryptoMod;
        if (spec === 'node:fs') return fsMod;
        if (spec === 'node:path') return pathMod;
        throw new Error(`Unexpected extension.ts import: ${spec}`);
      },
      extMod,
      extMod.exports,
    );
    const { buildWebviewHtml } = extMod.exports;

    const sampleProtoPath = resolve(rootDir, 'examples/sample.mosaic.json');
    const sampleSource = JSON.stringify({
      type: 'Stack',
      children: [{ id: 'ext-alert', type: 'Alert', props: { tone: 'success', title: 'Extension Protocol OK' } }],
    });

    const payload = buildLivePreviewPayload(
      rootDir,
      sampleProtoPath,
      new Map([[sampleProtoPath, sampleSource]]),
    );
    expect(payload.mode).toBe('protocol');
    expect(payload.compileError).toBeNull();

    const posted: unknown[] = [];
    (window as { acquireVsCodeApi?: unknown }).acquireVsCodeApi = () => ({
      postMessage: (m: unknown) => posted.push(m),
    });
    (window as { __MOSAIC_VENDOR__?: unknown }).__MOSAIC_VENDOR__ = {
      react: React,
      'react/jsx-runtime': jsxRuntime,
      'react-dom': ReactDOM,
      'react-dom/client': ReactDOMClient,
      'lucide-react': LucideReact,
    };

    const blobs = new Map<string, string>();
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    let blobSeq = 0;
    URL.createObjectURL = ((blob: Blob) => {
      const url = `blob:mosaic-test-${++blobSeq}`;
      blobs.set(url, (blob as unknown as { parts?: string[] }).parts?.join('') ?? '');
      return url;
    }) as typeof URL.createObjectURL;
    URL.revokeObjectURL = ((url: string) => {
      blobs.delete(url);
    }) as typeof URL.revokeObjectURL;

    const origBlob = globalThis.Blob;
    class CapturingBlob extends origBlob {
      parts: string[];
      constructor(parts: BlobPart[] = [], opts?: BlobPropertyBag) {
        super(parts, opts);
        this.parts = parts.map((p) => String(p));
      }
    }
    vi.stubGlobal('Blob', CapturingBlob);

    const origAppendChild = document.head.appendChild.bind(document.head);
    vi.spyOn(document.head, 'appendChild').mockImplementation((node: Node) => {
      if (node instanceof HTMLScriptElement && node.src.startsWith('blob:mosaic-test-')) {
        const jsCode = blobs.get(node.src) ?? '';
        new Function(jsCode)();
        setTimeout(() => node.onload?.(new Event('load')), 0);
        return node;
      }
      return origAppendChild(node);
    });

    const fakeWebview = {
      cspSource: "'self'",
      asWebviewUri: (uri: { toString: () => string }) => uri,
    };
    const html = buildWebviewHtml(fakeWebview as never, { fsPath: rootDir } as never, payload);

    document.body.innerHTML = '<div id="mosaic-webview-root"></div>';
    ['mosaic-tokens-css', 'mosaic-global-css', 'mosaic-ui-css', 'mosaic-wb-css'].forEach((id) => {
      const style = document.createElement('style');
      style.id = id;
      document.head.appendChild(style);
    });

    const parsedDoc = new DOMParser().parseFromString(html, 'text/html');
    const inlineScripts = Array.from(parsedDoc.querySelectorAll('script')).filter(
      (s) => !s.getAttribute('src') && (s.textContent ?? '').trim().length > 0,
    );
    expect(inlineScripts.length).toBeGreaterThanOrEqual(1);
    const runtimeScript = inlineScripts[inlineScripts.length - 1]!.textContent ?? '';
    new Function(runtimeScript)();

    await waitFor(
      () => {
        expect(screen.getByText('Extension Protocol OK')).toBeTruthy();
      },
      { timeout: 6000 },
    );

    const updatedSource = JSON.stringify({
      type: 'Stack',
      children: [{ id: 'ext-alert', type: 'Alert', props: { tone: 'info', title: 'Live Update Rendered' } }],
    });
    const updatedPayload = buildLivePreviewPayload(
      rootDir,
      sampleProtoPath,
      new Map([[sampleProtoPath, updatedSource]]),
    );

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type: 'live-update', payload: updatedPayload, switchActive: true },
        }),
      );
    });

    await waitFor(
      () => {
        expect(screen.getByText('Live Update Rendered')).toBeTruthy();
      },
      { timeout: 5000 },
    );

    expect(posted).toEqual(
      expect.arrayContaining([expect.objectContaining({ type: 'mosaic:ready' })]),
    );

    URL.createObjectURL = origCreateObjectURL;
    URL.revokeObjectURL = origRevokeObjectURL;
    vi.unstubAllGlobals();
  });
});
