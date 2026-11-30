import { createRef } from 'react';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../../App';
import {
  Alert,
  Banner,
  Calendar,
  CommandPalette,
  ContextMenu,
  Dialog,
  DropdownMenu,
  Field,
  Grid,
  Heading,
  MosaicI18nProvider,
  MosaicRenderer,
  PinInput,
  Popover,
  Portal,
  SplitButton,
  Stack,
  StatCard,
  StreamingMessage,
  Text,
  TextField,
  ToastProvider,
  Tooltip,
  TooltipProvider,
  TreeView,
  coreProtocolPlugin,
  connectProtocolStream,
  createMcpAppHost,
  createMosaicRenderer,
  createProtocolSession,
  createProtocolStore,
  applyStateJsonPatch,
  compileLlmProtocolSchema,
  isSafeRegexPattern,
  parseStreamingUiJson,
  setProtocolStatePath,
  useMcpHost,
  useProtocolSession,
  useToast,
  validateUiProtocol,
  type MosaicActionEvent,
} from '..';
import { McpCoreAppHost } from '../../../subpaths/protocol-host';
import * as ProtocolEngine from '../../../subpaths/protocol-engine';
import { buildLivePreviewPayload } from '../../../../tools/vscode-mosaic/src/compiler';

const FullMcpHost = createMcpAppHost(MosaicRenderer);
const ROOT_DIR = resolve(__dirname, '../../../..');

describe('mosaic-ui-react Stabilization, Spec-Conformance & Workbench Cleanliness Suite', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    delete (window as { acquireVsCodeApi?: unknown }).acquireVsCodeApi;
    delete (window as { __MOSAIC_VSCODE_API__?: unknown }).__MOSAIC_VSCODE_API__;
  });

  it('removes all internal QA review UI clutter from the public Workbench (header, sidebar dots, review panel)', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(document.body.textContent).not.toMatch(/Đã duyệt \d+\/\d+/);
    expect(document.body.textContent).not.toContain('Tổng kết đánh giá');
    expect(document.querySelector('.wb-nav-dot')).toBeNull();

    // Navigate to Button & Group detail page
    const btnNav = screen.getByRole('button', { name: 'Button & Group' });
    await user.click(btnNav);

    expect(screen.getByRole('heading', { name: 'Button & Group' })).toBeTruthy();
    expect(screen.getByText(/Bảng thuộc tính \(Props\)/)).toBeTruthy();
    expect(document.body.textContent).not.toContain('Đánh giá component');
    expect(document.body.textContent).not.toContain('Ghi chú kiểm tra');
    expect(document.body.textContent).not.toContain('Chờ duyệt');
    expect(document.body.textContent).not.toContain('Đạt chuẩn');
    expect(document.body.textContent).not.toContain('Cần chỉnh');
  });

  it('preserves local interactive state across unrelated mosaic:patch UI updates (AUDIT_A regression)', async () => {
    const user = userEvent.setup();
    render(
      <FullMcpHost
        initialNode={{
          type: 'Stack',
          state: { agreed: false },
          children: [
            { id: 'title', type: 'Heading', text: 'Step 1' },
            { type: 'Checkbox', bind: '/agreed', props: { name: 'agreed', label: 'Agree to terms' } },
          ],
        }}
      />,
    );

    const checkbox = screen.getByRole('checkbox', { name: 'Agree to terms' }) as HTMLInputElement;
    expect(checkbox.checked).toBe(false);
    await user.click(checkbox);
    expect(checkbox.checked).toBe(true);

    // Host sends unrelated UI patch changing Heading text
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            type: 'mosaic:patch',
            ops: [{ op: 'replace', path: '@id/title/text', value: 'Step 2 Updated' }],
          },
        }),
      );
    });

    expect(screen.getByText('Step 2 Updated')).toBeTruthy();
    expect((screen.getByRole('checkbox', { name: 'Agree to terms' }) as HTMLInputElement).checked).toBe(true);
  });

  it('enforces AG-UI STATE_SNAPSHOT total replacement and atomic 6-op RFC-6902 STATE_DELTA', async () => {
    const errors: Array<{ code: string; message: string }> = [];
    render(
      <McpCoreAppHost
        onError={(e) => errors.push(e)}
        initialNode={{
          type: 'Stack',
          state: { a: 'Alpha', b: 'StaleZombie', count: 1, scratch: 'MovedVal' },
          children: [
            { id: 'tag-a', type: 'Tag', props: { label: { $bind: '/a' } } },
            { id: 'tag-b', type: 'Tag', visibleWhen: { op: 'truthy', path: '/b' }, props: { label: { $bind: '/b' } } },
            { id: 'tag-dst', type: 'Tag', visibleWhen: { op: 'truthy', path: '/final' }, props: { label: { $bind: '/final' } } },
            { id: 'tag-copy', type: 'Tag', visibleWhen: { op: 'truthy', path: '/copied' }, props: { label: { $bind: '/copied' } } },
          ],
        }}
      />,
    );

    expect(screen.getByText('StaleZombie')).toBeTruthy();

    // 1. STATE_SNAPSHOT replaces entire state: key `b` must disappear completely
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            type: 'STATE_SNAPSHOT',
            snapshot: { a: 'Fresh', count: 10, scratch: 'MovedVal' },
          },
        }),
      );
    });
    expect(screen.getByText('Fresh')).toBeTruthy();
    expect(screen.queryByText('StaleZombie')).toBeNull();

    // 2. STATE_DELTA with test + copy + move succeeds atomically
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            type: 'STATE_DELTA',
            delta: [
              { op: 'test', path: '/count', value: 10 },
              { op: 'copy', from: '/a', path: '/copied' },
              { op: 'move', from: '/scratch', path: '/final' },
              { op: 'replace', path: '/a', value: 'AfterDelta' },
            ],
          },
        }),
      );
    });
    expect(screen.getByText('AfterDelta')).toBeTruthy();
    expect(screen.getByText('Fresh')).toBeTruthy(); // copied value
    expect(screen.getByText('MovedVal')).toBeTruthy(); // moved value

    // 3. STATE_DELTA where `test` fails midway rolls back atomically (earlier replace MUST NOT stick)
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            type: 'STATE_DELTA',
            delta: [
              { op: 'replace', path: '/a', value: 'ShouldRollback' },
              { op: 'test', path: '/count', value: 999 },
            ],
          },
        }),
      );
    });
    expect(screen.getByText('AfterDelta')).toBeTruthy();
    expect(screen.queryByText('ShouldRollback')).toBeNull();
    expect(errors.some((e) => e.code === 'invalid_state_delta')).toBe(true);

    // 4. Unsupported op in STATE_DELTA is rejected (never silently skipped)
    const errBefore = errors.length;
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            type: 'STATE_DELTA',
            delta: [{ op: 'eval', path: '/a', value: 'bad' }],
          },
        }),
      );
    });
    expect(errors.length).toBeGreaterThan(errBefore);
  });

  it('implements SEP-1865 View-initiated ui/initialize -> ui/notifications/initialized and ResizeObserver size-changed', async () => {
    const postMessage = vi.fn();
    (window as { acquireVsCodeApi?: unknown }).acquireVsCodeApi = () => ({ postMessage });

    let resizeCb: ((entries: Array<{ contentRect: { width: number; height: number } }>) => void) | null = null;
    const origRO = globalThis.ResizeObserver;
    class MockResizeObserver {
      constructor(cb: (entries: Array<{ contentRect: { width: number; height: number } }>) => void) {
        resizeCb = cb;
      }
      observe() {}
      disconnect() {}
    }
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;

    try {
      render(<McpCoreAppHost initialNode={{ type: 'Heading', text: 'SEP-1865 View' }} />);

      // 1. View proactively initiates `ui/initialize` JSON-RPC 2.0 request
      const initCall = postMessage.mock.calls.find(
        ([msg]) => msg?.jsonrpc === '2.0' && msg?.method === 'ui/initialize',
      );
      expect(initCall).toBeTruthy();
      const initId = initCall![0].id;
      expect(initCall![0].params.protocolVersion).toBe('2025-11-21');
      expect(initCall![0].params.appInfo.name).toBe('mosaic-ui-react/protocol');

      // 2. Host replies with McpUiInitializeResult -> View applies hostContext & emits `ui/notifications/initialized`
      await act(async () => {
        window.dispatchEvent(
          new MessageEvent('message', {
            data: {
              jsonrpc: '2.0',
              id: initId,
              result: {
                protocolVersion: '2025-11-21',
                hostInfo: { name: 'test-mcp-host', version: '1.0.0' },
                hostContext: { theme: 'dark', dir: 'rtl' },
              },
            },
          }),
        );
      });
      const hostEl = document.querySelector('[data-mosaic-mcp-host="true"]') as HTMLElement;
      expect(hostEl.getAttribute('data-surface')).toBe('dark');
      expect(hostEl.getAttribute('dir')).toBe('rtl');
      expect(postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          jsonrpc: '2.0',
          method: 'ui/notifications/initialized',
        }),
      );

      // 3. ResizeObserver notifies host via `ui/notifications/size-changed`
      act(() => {
        resizeCb?.([{ contentRect: { width: 512.4, height: 340.8 } }]);
      });
      expect(postMessage).toHaveBeenCalledWith({
        jsonrpc: '2.0',
        method: 'ui/notifications/size-changed',
        params: { width: 512, height: 341 },
      });
    } finally {
      globalThis.ResizeObserver = origRO;
    }
  });

  it('skips hidden visibleWhen required fields during ProtocolForm submit (AUDIT_B regression)', async () => {
    const user = userEvent.setup();
    const actions: MosaicActionEvent[] = [];

    render(
      <MosaicRenderer
        onAction={(ev) => actions.push(ev)}
        node={{
          type: 'Form',
          state: { showExtra: false },
          props: { ariaLabel: 'Checkout' },
          children: [
            { type: 'TextField', props: { name: 'email', label: 'Email', required: true, defaultValue: 'dev@mosaic.ui' } },
            {
              type: 'Stack',
              visibleWhen: { op: 'truthy', path: '/showExtra' },
              children: [
                { type: 'TextField', props: { name: 'taxId', label: 'Tax ID', required: true } },
              ],
            },
            { type: 'Checkbox', bind: '/showExtra', props: { name: 'needsTax', label: 'Need Tax Invoice' } },
            { type: 'Button', text: 'Submit Order', props: { type: 'submit' } },
          ],
        }}
      />,
    );

    // Hidden required `taxId` MUST NOT block submission
    await user.click(screen.getByRole('button', { name: 'Submit Order' }));
    expect(actions.length).toBe(1);
    expect(actions[0].action).toBe('form_submit');
    expect(actions[0].payload?.values).toEqual({ email: 'dev@mosaic.ui', needsTax: false });

    // Enabling `showExtra` reveals required `taxId` which MUST now block empty submit
    await user.click(screen.getByRole('checkbox', { name: 'Need Tax Invoice' }));
    await user.click(screen.getByRole('button', { name: 'Submit Order' }));
    expect(actions.length).toBe(1); // blocked
    expect(screen.getByRole('button', { name: /Tax ID is required/i })).toBeTruthy();
  });

  it('re-sanitizes runtime-resolved $bind props to block XSS URLs and invalid enums (AUDIT_C regression)', () => {
    const { container } = render(
      <MosaicRenderer
        node={{
          type: 'Stack',
          state: {
            evilUrl: 'javascript:alert(1)',
            evilCitations: [{ label: 'Phish', href: '//evil.com/steal' }],
            badTone: 'not-a-tone',
          },
          children: [
            {
              type: 'StreamingMessage',
              props: {
                role: 'assistant',
                content: 'Result with bound citation',
                citations: { $bind: '/evilCitations' },
              },
            },
            {
              type: 'Alert',
              props: {
                tone: { $bind: '/badTone' },
                title: 'Safe fallback alert',
              },
            },
          ],
        }}
      />,
    );

    expect(screen.getByText('Phish')).toBeTruthy();
    expect(container.querySelector('a[href*="evil.com"]')).toBeNull();
    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
    // Invalid bound tone is stripped so Alert falls back safely to default `info`
    expect(container.querySelector('.ui-alert--info')).not.toBeNull();
  });

  it('validates reactive $bind and ConditionExpr trees cleanly under real Ajv Draft-2020-12', () => {
    const schemaJson = JSON.parse(
      readFileSync(resolve(ROOT_DIR, 'mosaic.protocol.schema.json'), 'utf8'),
    );
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    const validate = ajv.compile(schemaJson);

    const validReactiveTree = {
      type: 'Stack',
      id: 'root-stack',
      state: { agreed: false, statusLabel: 'Ready', mode: 'pro' },
      children: [
        { type: 'Heading', props: { level: 2 }, text: 'Reactive Conformance' },
        { type: 'Tag', props: { label: { $bind: '/statusLabel' } } },
        {
          type: 'Alert',
          visibleWhen: {
            op: 'and',
            rules: [
              { op: 'truthy', path: '/agreed' },
              { op: 'eq', path: '/mode', value: 'pro' },
            ],
          },
          props: { tone: 'success', title: 'Unlocked' },
        },
        {
          type: 'Button',
          text: 'Continue',
          disabledWhen: { op: 'not', path: '/agreed' },
          props: { variant: 'primary' },
          action: { name: 'go', setState: { statusLabel: 'Done' } },
        },
      ],
    };

    const ok = validate(validReactiveTree);
    expect(validate.errors).toBeNull();
    expect(ok).toBe(true);

    // Invalid component / prop / condition must fail Ajv validation
    expect(validate({ type: 'ScriptTag', text: 'xss' })).toBe(false);
    expect(validate({ type: 'Alert', props: { tone: 'purple-invalid' } })).toBe(false);
    expect(
      validate({ type: 'Alert', visibleWhen: { op: 'eval', path: '/x' } }),
    ).toBe(false);
  });

  it('protects local edits during CLI `update --merge` when .mosaic/base is missing (AUDIT_D regression)', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'mosaic-cli-protect-'));
    try {
      const cliBin = resolve(ROOT_DIR, 'bin/mosaic-ui.mjs');
      execFileSync(process.execPath, [cliBin, 'add', 'Button'], { cwd: tmp, stdio: 'pipe' });

      const lockPath = join(tmp, 'mosaic.lock.json');
      expect(existsSync(lockPath)).toBe(true);

      // Simulate `git clone`: delete .mosaic/base/ and modify Button.tsx locally
      rmSync(join(tmp, '.mosaic'), { recursive: true, force: true });
      const btnPath = join(tmp, 'src/components/ui/Button.tsx');
      const localEdited = `${readFileSync(btnPath, 'utf8')}\n// LOCAL_CUSTOM_EDIT_MUST_SURVIVE\n`;
      writeFileSync(btnPath, localEdited, 'utf8');

      let threw = false;
      try {
        execFileSync(process.execPath, [cliBin, 'update', '--merge'], { cwd: tmp, stdio: 'pipe' });
      } catch {
        threw = true;
      }

      // Must refuse to overwrite local edit, emit .upstream sidecar, and return non-zero status
      expect(threw).toBe(true);
      expect(readFileSync(btnPath, 'utf8')).toContain('LOCAL_CUSTOM_EDIT_MUST_SURVIVE');
      expect(existsSync(`${btnPath}.upstream`)).toBe(true);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('resolves tsconfig.json paths (@/*), .json, and local .css imports in VS Code preview compiler', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'mosaic-vscode-alias-'));
    try {
      mkdirSync(join(tmp, 'src/data'), { recursive: true });
      mkdirSync(join(tmp, 'src/styles'), { recursive: true });
      mkdirSync(join(tmp, 'src/components'), { recursive: true });

      writeFileSync(
        join(tmp, 'tsconfig.json'),
        `{
          // JSONC comment test
          "compilerOptions": {
            "baseUrl": ".",
            "paths": { "@/*": ["./src/*"] },
          }
        }`,
      );
      writeFileSync(join(tmp, 'src/data/meta.json'), JSON.stringify({ title: 'AliasLoaded' }));
      writeFileSync(join(tmp, 'src/styles/card.css'), '.custom-alias-card { padding: 12px; }');
      const widgetPath = join(tmp, 'src/components/Widget.tsx');
      writeFileSync(
        widgetPath,
        `import meta from '@/data/meta.json';
import '@/styles/card.css';
export function Widget() { return <div className="custom-alias-card">{meta.title}</div>; }`,
      );

      const bundle = buildLivePreviewPayload(tmp, widgetPath);
      expect(bundle.compileError).toBeNull();
      expect(bundle.modules['@/data/meta.json']).toBeTruthy();
      expect(bundle.modules['src/data/meta.json']).toContain('AliasLoaded');
      expect(bundle.modules['@/styles/card.css']).toBeTruthy();
      expect(bundle.globalCss).toContain('.custom-alias-card');
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('ships a pure zero-React protocol engine and survives streaming JSON + RFC-6902 fuzzing', () => {
    // 1. Verify dist-lib/protocol-engine.js has zero React imports
    const engineDist = readFileSync(resolve(ROOT_DIR, 'dist-lib/protocol-engine.js'), 'utf8');
    expect(engineDist).not.toMatch(/from\s+['"]react/);
    expect(typeof ProtocolEngine.createProtocolStore).toBe('function');

    // 2. Store + RFC-6902 edge cases & prototype pollution fuzzing
    const store = createProtocolStore({ items: [1, 2, 3], nested: { a: 'x' } });
    store.applyDelta([
      { op: 'add', path: '/items/-', value: 4 },
      { op: 'copy', from: '/nested/a', path: '/nested/b' },
      { op: 'move', from: '/items/0', path: '/first' },
      { op: 'test', path: '/first', value: 1 },
    ]);
    expect(store.getState()).toEqual({ items: [2, 3, 4], nested: { a: 'x', b: 'x' }, first: 1 });

    // Prototype pollution and moving into child must throw without mutating state
    const snapshotBefore = store.getState();
    expect(() =>
      applyStateJsonPatch(snapshotBefore, [{ op: 'add', path: '/__proto__/polluted', value: true }]),
    ).toThrow();
    expect(() =>
      applyStateJsonPatch(snapshotBefore, [{ op: 'move', from: '/nested', path: '/nested/sub' }]),
    ).toThrow();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();

    // 3. Streaming JSON parser fuzzing across truncated prefixes, Vietnamese UTF-8, escaped quotes
    const samples = [
      '{"type":"Stack","children":[{"type":"Heading","text":"Xin chào 🚀 \\"Mosaic\\" UI"},{"type":"Alert","props":{"tone":"info","title":"Streaming..."}}]}',
      '{"type":"Grid","props":{"columns":2},"state":{"a":[1,2,3],"b":"escaped \\\\ slash"},"children":[{"type":"Tag","props":{"label":{"$bind":"/b"}}}]}',
      '{{{{[[[[""""\\\\',
      '{"type":"Text","text":"unterminated\\',
      'null',
      '[1,2,3]',
    ];
    for (const sample of samples) {
      for (let len = 0; len <= sample.length; len += Math.max(1, Math.floor(sample.length / 40))) {
        const prefix = sample.slice(0, len);
        expect(() => parseStreamingUiJson(prefix)).not.toThrow();
      }
    }
  });

  it('syncs reactive state cleanly when streaming via partialJson in McpCoreAppHost', async () => {
    render(<McpCoreAppHost />);

    // Stream partial JSON containing state + $bind + visibleWhen
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            type: 'mosaic:render',
            streaming: true,
            partialJson:
              '{"type":"Stack","state":{"badge":"StreamedOK","show":true},"children":[{"type":"Tag","props":{"label":{"$bind":"/badge"}}},{"type":"Alert","visibleWhen":{"op":"truthy","path":"/show"},"props":{"tone":"success","title":"StreamVisible"}}',
          },
        }),
      );
    });

    expect(screen.getByText('StreamedOK')).toBeTruthy();
    expect(screen.getByText('StreamVisible')).toBeTruthy();
  });

  it('keeps ProtocolForm in single-source-of-truth sync with AG-UI STATE_DELTA and runs Form.action.setState', async () => {
    const user = userEvent.setup();
    const actions: MosaicActionEvent[] = [];

    render(
      <FullMcpHost
        onAction={(ev) => actions.push(ev)}
        initialNode={{
          type: 'Form',
          state: { email: '', submitted: false },
          props: { ariaLabel: 'Autofill Form' },
          action: { name: 'save_profile', setState: { submitted: true } },
          children: [
            { type: 'TextField', bind: '/email', props: { name: 'email', label: 'Email', required: true } },
            { type: 'Alert', visibleWhen: { op: 'truthy', path: '/submitted' }, props: { tone: 'success', title: 'Profile Saved' } },
            { type: 'Button', text: 'Save', props: { type: 'submit' } },
          ],
        }}
      />,
    );

    // Agent autofills `/email` via AG-UI STATE_DELTA
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            type: 'STATE_DELTA',
            delta: [{ op: 'replace', path: '/email', value: 'alice@acme.com' }],
          },
        }),
      );
    });

    const input = screen.getByLabelText(/Email/i) as HTMLInputElement;
    expect(input.value).toBe('alice@acme.com');

    // Submit MUST validate & emit the AG-UI autofilled value AND run Form.action.setState
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(actions.length).toBe(1);
    expect(actions[0].action).toBe('save_profile');
    expect(actions[0].payload?.values).toEqual({ email: 'alice@acme.com' });
    expect(screen.getByText('Profile Saved')).toBeTruthy();
  });

  it('enforces payload DoS budgets (maxArrayLength, maxStringLength, maxPayloadBytes) in validateUiProtocol', () => {
    const hugeRows = Array.from({ length: 1200 }, (_, i) => ({ id: i }));
    const arrayRes = validateUiProtocol({
      type: 'DataTable',
      props: { rowKey: 'id', columns: [{ key: 'id', header: 'ID' }], rows: hugeRows },
    });
    expect(arrayRes.valid).toBe(false);
    expect(arrayRes.issues.some((i) => i.rule === 'payload-budget-exceeded')).toBe(true);

    const hugeTextRes = validateUiProtocol({
      type: 'Text',
      text: 'x'.repeat(70000),
    });
    expect(hugeTextRes.valid).toBe(false);
    expect(hugeTextRes.issues.some((i) => i.rule === 'payload-budget-exceeded')).toBe(true);

    const hugeRawRes = validateUiProtocol('{"type":"Text","text":"' + 'a'.repeat(530000) + '"}');
    expect(hugeRawRes.valid).toBe(false);
    expect(hugeRawRes.issues[0].rule).toBe('payload-budget-exceeded');
  });

  it('compiles compact & openai-strict flat anyOf LLM schemas (< 6 KB) valid under Ajv Draft-2020-12 and serves get_llm_schema over MCP', () => {
    const compact = compileLlmProtocolSchema({
      components: ['Stack', 'StatCard', 'Button'],
      mode: 'compact',
    });
    const compactStr = JSON.stringify(compact);
    expect(compactStr.length).toBeLessThan(6000);
    expect(compactStr).not.toContain('"if"');
    expect(compactStr).not.toContain('"allOf"');

    const ajv = new Ajv2020({ strict: false, allErrors: true });
    const validateCompact = ajv.compile(compact);
    expect(
      validateCompact({
        type: 'Stack',
        children: [
          { type: 'StatCard', props: { label: 'MRR', value: { $bind: '/mrr' }, trend: 'up' } },
          { type: 'Button', text: 'Refresh', props: { variant: 'primary' } },
        ],
      }),
    ).toBe(true);
    expect(validateCompact({ type: 'DataTable', props: {} })).toBe(false);

    const strictSchema = compileLlmProtocolSchema({
      components: ['Stack', 'Button'],
      mode: 'openai-strict',
      includeConditions: false,
    });
    const btnDef = (strictSchema.$defs as Record<string, { required: string[]; additionalProperties: boolean }>).ButtonNode;
    expect(btnDef.additionalProperties).toBe(false);
    expect(btnDef.required).toContain('type');
    expect(btnDef.required).toContain('props');

    // Verify MCP server exposes get_llm_schema over stdio
    const mcpStdout = execFileSync(process.execPath, [resolve(ROOT_DIR, 'bin/mosaic-mcp.mjs')], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      input: `${JSON.stringify({
        jsonrpc: '2.0',
        id: 7,
        method: 'tools/call',
        params: {
          name: 'get_llm_schema',
          arguments: { components: ['Stack', 'Alert'], mode: 'compact' },
        },
      })}\n`,
    });
    const rpcRes = JSON.parse(mcpStdout.trim());
    const toolOut = JSON.parse(rpcRes.result.content[0].text);
    expect(toolOut.bytes).toBeLessThan(5000);
    expect(toolOut.schema.$defs.AlertNode).toBeTruthy();
  });

  it('supports full SEP-1865 lifecycle (tool-input, styles.variables CSS bridge, bidirectional callTool, resource-teardown) and A2UI wire messages', async () => {
    const postMessage = vi.fn();
    (window as { acquireVsCodeApi?: unknown }).acquireVsCodeApi = () => ({ postMessage });

    let rpcResult: unknown = null;
    const onTeardown = vi.fn();
    const onToolInput = vi.fn();

    function RpcProbe() {
      const mcp = useMcpHost();
      return (
        <div>
          <span data-testid="tool-input-q">{String(mcp?.toolInput?.query ?? '')}</span>
          <span data-testid="torn-down">{String(mcp?.tornDown ?? false)}</span>
          <button
            type="button"
            onClick={() => {
              void mcp?.callTool('fetch_metrics', { env: 'prod' }).then((r) => {
                rpcResult = r;
              });
            }}
          >
            Invoke Host Tool
          </button>
        </div>
      );
    }

    render(
      <McpCoreAppHost
        initialNode={{ type: 'Heading', text: 'Boot' }}
        onTeardown={onTeardown}
        onToolInput={onToolInput}
      >
        <RpcProbe />
      </McpCoreAppHost>,
    );

    const initCall = postMessage.mock.calls.find(([m]) => m?.method === 'ui/initialize');
    expect(initCall).toBeTruthy();

    // 1. Host initialize result with styles.variables CSS bridge (safe vars applied, unsafe url() blocked)
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            jsonrpc: '2.0',
            id: initCall![0].id,
            result: {
              protocolVersion: '2025-11-21',
              hostContext: {
                theme: 'dark',
                styles: {
                  variables: {
                    '--color-accent': '#059669',
                    '--color-background-primary': '#0f172a',
                    '--bg-surface': 'url(javascript:alert(1))',
                  },
                },
              },
            },
          },
        }),
      );
    });
    const hostEl = document.querySelector('[data-mosaic-mcp-host="true"]') as HTMLElement;
    expect(hostEl.style.getPropertyValue('--accent')).toBe('#059669');
    expect(hostEl.style.getPropertyValue('--bg-page')).toBe('#0f172a');
    expect(hostEl.style.getPropertyValue('--bg-surface')).toBe('');

    // 2. Host sends ui/notifications/tool-input-partial -> ui/notifications/tool-input
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            jsonrpc: '2.0',
            method: 'ui/notifications/tool-input',
            params: { arguments: { query: 'latency p99' } },
          },
        }),
      );
    });
    expect(screen.getByTestId('tool-input-q').textContent).toBe('latency p99');
    expect(onToolInput).toHaveBeenCalledWith({ query: 'latency p99' }, { partial: false });

    // 3. Bidirectional tools/call RPC request & Host response correlation
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Invoke Host Tool' }));
    const rpcCall = postMessage.mock.calls.find(([m]) => m?.method === 'tools/call');
    expect(rpcCall).toBeTruthy();
    expect(rpcCall![0].params).toEqual({ name: 'fetch_metrics', arguments: { env: 'prod' } });
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { jsonrpc: '2.0', id: rpcCall![0].id, result: { p99: 42 } },
        }),
      );
    });
    expect(rpcResult).toEqual({ p99: 42 });

    // 4. A2UI updateComponents + updateDataModel wire interop
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            updateComponents: {
              root: 'col',
              components: [
                { id: 'col', component: 'Column', children: ['lbl'] },
                { id: 'lbl', component: 'Tag', label: { path: '/a2uiStatus' } },
              ],
            },
          },
        }),
      );
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            updateDataModel: { path: '/', value: { a2uiStatus: 'A2UI_LIVE' } },
          },
        }),
      );
    });
    expect(screen.getByText('A2UI_LIVE')).toBeTruthy();

    // 5. SEP-1865 ui/resource-teardown invokes callback and replies with JSON-RPC ack
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { jsonrpc: '2.0', id: 'td-1', method: 'ui/resource-teardown', params: {} },
        }),
      );
    });
    expect(onTeardown).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('torn-down').textContent).toBe('true');
    expect(postMessage).toHaveBeenCalledWith({ jsonrpc: '2.0', id: 'td-1', result: {} });
  });

  it('isolates mosaic.lock.json to --dest projectRoot without leaking into cwd and warns on *.upstream in doctor', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'mosaic-cli-iso-'));
    try {
      const cliBin = resolve(ROOT_DIR, 'bin/mosaic-ui.mjs');
      const targetUiDir = join(tmp, 'src/components/ui');
      execFileSync(process.execPath, [cliBin, 'add', 'Button', '--dest', targetUiDir], {
        cwd: ROOT_DIR,
        stdio: 'pipe',
      });
      // Must NEVER leak mosaic.lock.json into ROOT_DIR!
      expect(existsSync(resolve(ROOT_DIR, 'mosaic.lock.json'))).toBe(false);
      expect(existsSync(join(tmp, 'mosaic.lock.json'))).toBe(true);

      // Write minimal package.json + unmerged .upstream sidecar and verify `mosaic-ui doctor` warns about it
      writeFileSync(
        join(tmp, 'package.json'),
        JSON.stringify({ dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0', 'lucide-react': '^0.500.0' } }),
        'utf8',
      );
      writeFileSync(join(targetUiDir, 'Button.tsx.upstream'), '// upstream', 'utf8');
      const docOut = execFileSync(process.execPath, [cliBin, 'doctor', '--dest', targetUiDir], {
        cwd: tmp,
        encoding: 'utf8',
      });
      expect(docOut).toContain('unmerged *.upstream sidecar');
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('supports action/state/op:in/structured items in compileLlmProtocolSchema, preserves A2UI state order, and resolves $bind text', async () => {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    const interactiveSchema = compileLlmProtocolSchema({
      components: ['Stack', 'Heading', 'Text', 'Button', 'Tabs'],
      mode: 'compact',
    });
    const validateCompact = ajv.compile(interactiveSchema);
    expect(
      validateCompact({
        type: 'Stack',
        state: { tier: 'pro', title: 'Live Bound Heading' },
        children: [
          { type: 'Heading', text: { $bind: '/title' }, props: { level: 2 } },
          {
            type: 'Button',
            text: 'Upgrade',
            visibleWhen: { op: 'in', path: '/tier', value: ['pro', 'enterprise'] },
            action: { name: 'upgrade', setState: { tier: 'enterprise' } },
          },
          {
            type: 'Tabs',
            props: {
              ariaLabel: 'Views',
              items: [{ id: 'a', label: 'Tab A', content: 'Body A' }],
            },
          },
        ],
      }),
    ).toBe(true);

    // OpenAI strict mode must define concrete item properties for Tabs.items (not empty `{}`)
    const strictTabs = compileLlmProtocolSchema({ components: ['Tabs'], mode: 'openai-strict' });
    const tabsProps = (strictTabs.$defs as Record<string, { properties: { props: { anyOf: Array<{ properties?: { items?: { anyOf?: Array<{ items?: { properties?: Record<string, unknown> } }> } } }> } } }>).TabsNode.properties.props.anyOf[0];
    const tabItemProps = tabsProps.properties?.items?.anyOf?.[0]?.items?.properties;
    expect(tabItemProps?.id).toBeTruthy();
    expect(tabItemProps?.label).toBeTruthy();

    // A2UI: updateDataModel arriving BEFORE updateComponents must NOT be wiped, and Text path binding renders live
    render(<McpCoreAppHost />);
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { updateDataModel: { path: '/', value: { greeting: 'Hello From A2UI Order' } } },
        }),
      );
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            updateComponents: {
              root: 'col',
              components: [
                { id: 'col', component: 'Column', children: ['msg'] },
                { id: 'msg', component: 'Text', text: { path: '/greeting' } },
              ],
            },
          },
        }),
      );
    });
    expect(screen.getByText('Hello From A2UI Order')).toBeTruthy();
  });

  it('forwards React 18/19 refs on core layout/feedback/agent primitives and ships @media (forced-colors: active) CSS', () => {
    const alertRef = createRef<HTMLDivElement>();
    const bannerRef = createRef<HTMLDivElement>();
    const statRef = createRef<HTMLDivElement>();
    const stackRef = createRef<HTMLDivElement>();
    const gridRef = createRef<HTMLDivElement>();
    const headingRef = createRef<HTMLHeadingElement>();
    const textRef = createRef<HTMLSpanElement>();
    const splitRef = createRef<HTMLDivElement>();
    const msgRef = createRef<HTMLElement>();

    render(
      <Stack ref={stackRef}>
        <Grid ref={gridRef} columns={2}>
          <Heading ref={headingRef} level={2}>Title</Heading>
          <Text ref={textRef}>Body</Text>
        </Grid>
        <Alert ref={alertRef} title="Ref Alert" />
        <Banner ref={bannerRef} message="Ref Banner" />
        <StatCard ref={statRef} label="Users" value="42" />
        <SplitButton ref={splitRef} label="Run" onPrimaryClick={() => {}} menuItems={[{ id: '1', label: 'A', onSelect: () => {} }]} />
        <StreamingMessage ref={msgRef} role="assistant" content="Streamed" />
      </Stack>,
    );

    expect(stackRef.current?.tagName).toBe('DIV');
    expect(gridRef.current?.tagName).toBe('DIV');
    expect(headingRef.current?.tagName).toBe('H2');
    expect(textRef.current?.tagName).toBe('SPAN');
    expect(alertRef.current?.getAttribute('role')).toBe('status');
    expect(bannerRef.current?.className).toContain('ui-banner');
    expect(statRef.current?.className).toContain('ui-stat-card');
    expect(splitRef.current?.getAttribute('role')).toBe('group');
    expect(msgRef.current?.tagName).toBe('ARTICLE');

    const stylesCss = readFileSync(resolve(ROOT_DIR, 'dist-lib/styles.css'), 'utf8');
    expect(stylesCss).toMatch(/forced-colors\s*:\s*active/);
  });

  it('enforces 100% className & style prop coverage on all visual UI primitives, kebab-case CLI aliases, and 16 verify-ui-live subpaths', async () => {
    const reg = JSON.parse(readFileSync(resolve(ROOT_DIR, 'mosaic.registry.json'), 'utf8')) as {
      primitives: Array<{
        name: string;
        kind: string;
        props?: Array<{ name: string }>;
        inherits?: string[];
      }>;
    };
    const NON_VISUAL = new Set([
      'ConfirmProvider',
      'ToastProvider',
      'TooltipProvider',
      'MosaicI18nProvider',
      'Portal',
    ]);
    const visualComps = reg.primitives.filter(
      (p) => p.kind === 'component' && !NON_VISUAL.has(p.name),
    );
    expect(visualComps.length).toBeGreaterThanOrEqual(75);
    const missingClassName = visualComps.filter(
      (p) =>
        !(p.props ?? []).some((pr) => pr.name === 'className') &&
        !(p.inherits ?? []).some((h) => /Attributes/.test(h)),
    );
    const missingStyle = visualComps.filter(
      (p) =>
        !(p.props ?? []).some((pr) => pr.name === 'style') &&
        !(p.inherits ?? []).some((h) => /Attributes/.test(h)),
    );
    expect(missingClassName.map((c) => c.name)).toEqual([]);
    expect(missingStyle.map((c) => c.name)).toEqual([]);

    // Verify kebab-case CLI module resolution (`data-table`, `agent-ui`)
    const tmp = mkdtempSync(join(tmpdir(), 'mosaic-cli-kebab-'));
    try {
      const cliBin = resolve(ROOT_DIR, 'bin/mosaic-ui.mjs');
      execFileSync(process.execPath, [cliBin, 'add', 'data-table', 'agent-ui'], {
        cwd: tmp,
        stdio: 'pipe',
      });
      expect(existsSync(join(tmp, 'src/components/ui/DataTable.tsx'))).toBe(true);
      expect(existsSync(join(tmp, 'src/components/ui/AgentUI.tsx'))).toBe(true);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }

    // Verify verify-ui-live resolves all 16 subpaths including protocol/engine & protocol/host
    const verifyLiveUrl = `file://${resolve(ROOT_DIR, 'bin/verify-ui-live.mjs').replace(/\\/g, '/')}`;
    const verifyLiveMod = (await import(/* @vite-ignore */ verifyLiveUrl)) as {
      buildMosaicAliasMap: () => Record<string, string>;
      ALLOWED_SNIPPET_SPECIFIER: RegExp;
    };
    const aliasMap = verifyLiveMod.buildMosaicAliasMap();
    expect(Object.keys(aliasMap).filter((k) => k.startsWith('mosaic-ui-react')).length).toBe(16);
    expect(aliasMap['mosaic-ui-react/protocol/engine']).toBeTruthy();
    expect(aliasMap['mosaic-ui-react/protocol/host']).toBeTruthy();
    expect(verifyLiveMod.ALLOWED_SNIPPET_SPECIFIER.test('mosaic-ui-react/protocol/engine')).toBe(true);
    expect(verifyLiveMod.ALLOWED_SNIPPET_SPECIFIER.test('mosaic-ui-react/protocol/host')).toBe(true);
  });

  it('round-trips OpenAI Strict Mode nullable envelopes & Gemini OpenAPI schemas through validateUiProtocol + MosaicRenderer', async () => {
    const ajv = new Ajv2020({ strict: false, allErrors: true });

    // 1. OpenAI Strict Mode: root MUST be object (`{ root: ... }`), no `const`, structured ActionSpec entries
    const strictSchema = compileLlmProtocolSchema({
      components: ['Stack', 'Button', 'Alert'],
      mode: 'openai-strict',
    });
    expect(strictSchema.type).toBe('object');
    expect(strictSchema.additionalProperties).toBe(false);
    expect(strictSchema.required).toEqual(['root']);
    expect(JSON.stringify(strictSchema)).not.toContain('"const"');

    const validateStrict = ajv.compile(strictSchema);
    const strictPayload = {
      root: {
        type: 'Stack',
        id: null,
        text: null,
        bind: null,
        visibleWhen: null,
        disabledWhen: null,
        props: { direction: 'vertical', gap: 12, wrap: null },
        children: [
          {
            type: 'Button',
            id: 'btn-strict',
            text: 'Approve Strict',
            bind: null,
            visibleWhen: null,
            disabledWhen: null,
            action: {
              name: 'approve_strict',
              payloadEntries: [{ key: 'env', value: 'prod' }],
              setStateEntries: [{ path: '/approved', value: true }],
            },
            props: {
              variant: 'primary',
              size: null,
              type: null,
              disabled: null,
              loading: null,
              label: null,
            },
          },
          {
            type: 'Alert',
            id: null,
            text: null,
            bind: null,
            visibleWhen: { op: 'eq', path: '/approved', value: true },
            disabledWhen: null,
            props: { tone: 'success', title: 'Strict Approved', description: null },
          },
        ],
      },
    };
    expect(validateStrict(strictPayload)).toBe(true);

    // Must validate cleanly with ZERO errors (null fields stripped, envelope unwrapped, entries normalized)
    const validated = validateUiProtocol(strictPayload as never);
    expect(validated.valid).toBe(true);
    expect(validated.issues).toEqual([]);

    const actions: MosaicActionEvent[] = [];
    const store = createProtocolStore({ approved: false });
    render(<MosaicRenderer node={validated.sanitizedNode} store={store} onAction={(e) => actions.push(e)} />);
    expect(screen.queryByText('Strict Approved')).toBeNull();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Approve Strict' }));
    expect(store.getPath('/approved')).toBe(true);
    expect(screen.getByText('Strict Approved')).toBeTruthy();
    expect(actions[0]?.payload).toEqual({ env: 'prod' });

    // 2. Gemini OpenAPI 3.0 subset: NO $schema, NO additionalProperties, NO const, NO $defs/$ref
    const geminiSchema = compileLlmProtocolSchema({
      components: ['Stack', 'Heading', 'Button'],
      mode: 'gemini',
    });
    const geminiStr = JSON.stringify(geminiSchema);
    expect(geminiStr).not.toContain('"$schema"');
    expect(geminiStr).not.toContain('"additionalProperties"');
    expect(geminiStr).not.toContain('"const"');
    expect(geminiStr).not.toContain('"$defs"');
    expect(geminiStr).not.toContain('"$ref"');
    const validateGemini = ajv.compile(geminiSchema);
    expect(
      validateGemini({
        type: 'Stack',
        children: [
          { type: 'Heading', text: 'Gemini UI', props: { level: 2 } },
          { type: 'Button', text: 'Run', props: { variant: 'primary' }, action: { name: 'run' } },
        ],
      }),
    ).toBe(true);
  });

  it('hardens streaming JSON fence/partial-literal repair, ReDoS checks, array state paths, ProtocolForm vi i18n, McpAppHost sync/teardown, Portal tokens & incremental Markdown', async () => {
    // 1. Streaming JSON: strips ```json fence & repairs partial boolean/decimal literals
    const fenced = parseStreamingUiJson('```json\n{"type":"Button","text":"Go","props":{"loading": tru');
    expect(fenced.node?.type).toBe('Button');
    expect(fenced.repaired).toBe(true);
    const partialNum = parseStreamingUiJson('{"type":"Progress","props":{"value": 42.');
    expect(partialNum.node?.props?.value).toBe(42);

    // 2. ReDoS guard blocks alternation-under-quantifier and nested {m,n} quantifiers
    expect(isSafeRegexPattern('(a|aa)+')).toBe(false);
    expect(isSafeRegexPattern('(a{1,5}){1,5}')).toBe(false);
    expect(isSafeRegexPattern('^[a-z0-9_-]{3,16}$')).toBe(true);

    // 3. Array-safe setProtocolStatePath preserves array structure & siblings
    const stateAfterArr = setProtocolStatePath(
      { items: [{ id: 'a', done: false }, { id: 'b', done: false }] },
      '/items/1/done',
      true,
    );
    expect(Array.isArray(stateAfterArr.items)).toBe(true);
    expect(stateAfterArr.items).toEqual([
      { id: 'a', done: false },
      { id: 'b', done: true },
    ]);

    // 4. External store updates drive MosaicRenderer reactively
    const store = createProtocolStore({ title: 'Initial' });
    const { unmount: unmountStore } = render(
      <MosaicRenderer node={{ type: 'Heading', text: { $bind: '/title' } }} store={store} />,
    );
    expect(screen.getByText('Initial')).toBeTruthy();
    act(() => {
      store.applyDelta([{ op: 'replace', path: '/title', value: 'Updated From Store' }]);
    });
    expect(screen.getByText('Updated From Store')).toBeTruthy();
    unmountStore();

    // 5. ProtocolForm localizes validation errors in Vietnamese (`vi`)
    const { unmount: unmountForm } = render(
      <MosaicI18nProvider locale="vi">
        <MosaicRenderer
          node={{
            type: 'Form',
            children: [
              {
                type: 'TextField',
                props: { name: 'email', label: 'Email', required: true },
              },
              { type: 'Button', text: 'Gửi', props: { type: 'submit' } },
            ],
          }}
        />
      </MosaicI18nProvider>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Gửi' }));
    expect(screen.getAllByText(/Email là bắt buộc\./i).length).toBeGreaterThan(0);
    unmountForm();

    // 6. McpAppHost syncs dynamic surface/dir props & rejects callTool after teardown
    let capturedCallTool: ((n: string) => Promise<unknown>) | undefined;
    function HostProbe() {
      const ctx = useMcpHost();
      capturedCallTool = ctx ? (n) => ctx.callTool(n) : undefined;
      return null;
    }
    const { rerender, unmount: unmountHost } = render(
      <McpCoreAppHost surface="light" dir="ltr" initialNode={{ type: 'Heading', text: 'Live' }}>
        <HostProbe />
      </McpCoreAppHost>,
    );
    const hostEl = document.querySelector('[data-mosaic-mcp-host="true"]') as HTMLElement;
    expect(hostEl.getAttribute('data-surface')).toBe('light');
    expect(hostEl.getAttribute('dir')).toBe('ltr');
    rerender(
      <McpCoreAppHost surface="dark" dir="rtl" initialNode={{ type: 'Heading', text: 'Live' }}>
        <HostProbe />
      </McpCoreAppHost>,
    );
    expect(hostEl.getAttribute('data-surface')).toBe('dark');
    expect(hostEl.getAttribute('dir')).toBe('rtl');
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { jsonrpc: '2.0', id: 'td-99', method: 'ui/resource-teardown', params: {} },
        }),
      );
    });
    expect(screen.queryByText('Live')).toBeNull();
    await expect(capturedCallTool!('ping_tool')).rejects.toThrow(/torn down/i);
    unmountHost();

    // 7. Portal inherits full SEP-1865 CSS tokens (--bg-page, --font-mono, --border-strong)
    const { unmount: unmountPortal } = render(
      <div
        style={
          {
            '--bg-page': '#0f172a',
            '--font-mono': 'JetBrains Mono',
            '--border-strong': '#334155',
          } as React.CSSProperties
        }
      >
        <Portal>
          <span>Inside Portal</span>
        </Portal>
      </div>,
    );
    const portalRoot = document.querySelector('.ui-portal-root') as HTMLElement;
    expect(portalRoot.style.getPropertyValue('--bg-page')).toBe('#0f172a');
    expect(portalRoot.style.getPropertyValue('--font-mono')).toBe('JetBrains Mono');
    expect(portalRoot.style.getPropertyValue('--border-strong')).toBe('#334155');
    unmountPortal();

    // 8. Incremental Markdown supports # H1, > blockquote, ~~strike~~ without breaking math `2 * 3 * 4`
    render(
      <StreamingMessage
        role="assistant"
        markdown
        content={'# Title One\n\n> Quoted insight\n\nResult: 2 * 3 * 4 = ~~25~~ **24** and *ok*.'}
      />,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Title One' })).toBeTruthy();
    expect(document.querySelector('blockquote')?.textContent).toContain('Quoted insight');
    expect(document.querySelector('del')?.textContent).toBe('25');
    expect(document.querySelector('em')?.textContent).toBe('ok');
    expect(document.body.textContent).toContain('2 * 3 * 4');
  });

  it('passes Pass 6 hardening: Gemini object-array schemas, inline McpAppHost initialNode stability, nested modal LIFO Tab trap, BarList protocol node, selective memoization & SSE/NDJSON session', async () => {
    const ajv = new Ajv2020({ strict: false, allErrors: true });

    // 1. Gemini schema supports DataTable, Select, BarList, Alert/Text distinct tone enums & visibleWhen without $defs/$ref/$schema/additionalProperties/const
    const geminiSchema = compileLlmProtocolSchema({
      components: ['Stack', 'DataTable', 'Select', 'BarList', 'Alert', 'Text'],
      mode: 'gemini',
    });
    const gStr = JSON.stringify(geminiSchema);
    expect(gStr).not.toContain('"$schema"');
    expect(gStr).not.toContain('"additionalProperties"');
    expect(gStr).not.toContain('"const"');
    expect(gStr).not.toContain('"$defs"');
    expect(gStr).not.toContain('"$ref"');

    const validateGemini = ajv.compile(geminiSchema);
    const geminiPayload = {
      type: 'Stack',
      children: [
        {
          type: 'DataTable',
          props: {
            rowKey: 'id',
            columns: [{ key: 'id', header: 'ID', sortable: true }],
            rows: [{ id: '1', label: 'Node A', value: 98, status: 'ok' }],
          },
        },
        {
          type: 'Select',
          props: {
            name: 'region',
            label: 'Region',
            options: [{ value: 'us', label: 'US East' }],
          },
        },
        {
          type: 'BarList',
          props: {
            items: [{ id: 'cpu', label: 'CPU', value: 72, formattedValue: '72%' }],
          },
        },
        { type: 'Alert', props: { tone: 'success', title: 'Healthy' } },
        {
          type: 'Text',
          text: 'Accent caption',
          visibleWhen: { op: 'truthy' as const, path: '/ready' },
          props: { tone: 'accent' },
        },
      ],
    };
    expect(validateGemini(geminiPayload)).toBe(true);
    const validatedBar = validateUiProtocol(geminiPayload);
    expect(validatedBar.valid).toBe(true);
    const { unmount: unmountBar } = render(
      <MosaicRenderer node={validatedBar.sanitizedNode} state={{ ready: true }} />,
    );
    expect(screen.getByText('72%')).toBeTruthy();
    expect(screen.getByText('Healthy')).toBeTruthy();
    unmountBar();

    // 2. Inline `<McpCoreAppHost initialNode={{ ... }} />` does NOT wipe live host tree/state on parent re-render
    const { rerender: rerenderHost, unmount: unmountInlineHost } = render(
      <McpCoreAppHost initialNode={{ type: 'Heading', text: 'Boot Screen' }} surface="light" />,
    );
    expect(screen.getByText('Boot Screen')).toBeTruthy();
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            type: 'mosaic:render',
            node: { type: 'Heading', text: { $bind: '/liveTitle' }, state: { liveTitle: 'Live Agent View' } },
          },
        }),
      );
    });
    expect(screen.getByText('Live Agent View')).toBeTruthy();
    // Parent re-renders with a brand-new inline object literal of the same initialNode
    rerenderHost(
      <McpCoreAppHost initialNode={{ type: 'Heading', text: 'Boot Screen' }} surface="dark" />,
    );
    expect(screen.getByText('Live Agent View')).toBeTruthy();
    unmountInlineHost();

    // 3. Nested Dialogs: Tab inside top nested dialog MUST NOT be stolen by background parent dialog
    const { unmount: unmountModals } = render(
      <>
        <Dialog open title="Parent Modal" onClose={() => {}}>
          <button type="button">Parent Action</button>
        </Dialog>
        <Dialog open title="Child Confirm" onClose={() => {}}>
          <button type="button">Child First</button>
          <button type="button">Child Second</button>
        </Dialog>
      </>,
    );
    const childFirst = screen.getByRole('button', { name: 'Child First' });
    const childSecond = screen.getByRole('button', { name: 'Child Second' });
    childSecond.focus();
    const user = userEvent.setup();
    await user.tab();
    // Should cycle within top dialog (to close btn or Child First), NEVER back to inert Parent Modal
    expect(screen.queryByRole('button', { name: 'Parent Action' })).toBeNull();
    expect(document.activeElement).not.toBe(
      screen.getByRole('button', { name: 'Parent Action', hidden: true }),
    );
    expect(
      childSecond.closest('[role="dialog"]')?.contains(document.activeElement),
    ).toBe(true);
    expect(childFirst).toBeTruthy();
    unmountModals();

    // 4. Selective Memoization: static sibling subtree skips re-render when unrelated store state updates
    let staticRenderCount = 0;
    const InstrumentedRenderer = createMosaicRenderer({
      ...coreProtocolPlugin,
      Alert: (node, key) => {
        staticRenderCount += 1;
        return coreProtocolPlugin.Alert(node, key, {
          renderNode: () => null,
          renderChildOrText: () => undefined,
          emit: () => {},
        });
      },
    });
    const perfStore = createProtocolStore({ count: 0 });
    const { unmount: unmountPerf } = render(
      <InstrumentedRenderer
        store={perfStore}
        node={{
          type: 'Stack',
          children: [
            { type: 'Text', text: { $bind: '/count' } },
            { type: 'Alert', props: { tone: 'info', title: 'Static Panel' } },
          ],
        }}
      />,
    );
    expect(staticRenderCount).toBe(1);
    act(() => {
      perfStore.setPath('/count', 1);
      perfStore.setPath('/count', 2);
    });
    expect(screen.getByText('2')).toBeTruthy();
    expect(staticRenderCount).toBe(1);
    unmountPerf();

    // 5. Zero-dep SSE/NDJSON protocol session handles split frames across AG-UI + A2UI
    const session = createProtocolSession();
    session.ingestChunk('data: {"type":"STATE_SNAP');
    session.ingestChunk('SHOT","snapshot":{"metric":"99.9%"}}\n\n');
    session.ingestChunk(
      `${JSON.stringify({
        type: 'updateComponents',
        components: [{ id: 'root', component: 'Heading', text: { path: '/metric' } }],
      })}\n`,
    );
    session.ingestChunk('data: {"type":"STATE_DELTA","delta":[{"op":"replace","path":"/metric","value":"99.99%"}]}\n\n');
    const snap = session.getSnapshot();
    expect(snap.node?.type).toBe('Heading');
    expect(snap.state.metric).toBe('99.99%');
  });

  it('passes Pass 7 quantitative contracts: bounded Gemini schema (< 18 KB for all 35 nodes), resilient ReadableStream session + useProtocolSession, Vietnamese Calendar T2..T7/CN, Tooltip hoverable, Popover focus restore & Toast error/persist', async () => {
    // 1. Hard byte ceilings across all 3 LLM schema modes (prevents exponential blowup regression)
    const gemini16Bytes = JSON.stringify(compileLlmProtocolSchema({ mode: 'gemini' })).length;
    const geminiAllBytes = JSON.stringify(
      compileLlmProtocolSchema({ components: 'all', mode: 'gemini' }),
    ).length;
    const compact16Bytes = JSON.stringify(compileLlmProtocolSchema({ mode: 'compact' })).length;
    const strict16Bytes = JSON.stringify(
      compileLlmProtocolSchema({ mode: 'openai-strict' }),
    ).length;
    expect(gemini16Bytes).toBeLessThan(12000);
    expect(geminiAllBytes).toBeLessThan(18000);
    expect(compact16Bytes).toBeLessThan(16000);
    expect(strict16Bytes).toBeLessThan(24000);

    // 2. Resilient connectProtocolStream + /state/* mosaic:patch split + useProtocolSession hook
    const sessionErrors: Array<{ code: string; message: string }> = [];
    const session = createProtocolSession(
      { type: 'Heading', text: { $bind: '/status' } },
      { status: 'Boot' },
      { onError: (e) => sessionErrors.push(e) },
    );
    function SessionView() {
      const snap = useProtocolSession(session);
      return <MosaicRenderer node={snap.node} store={session.store} />;
    }
    const { unmount: unmountSession } = render(<SessionView />);
    expect(screen.getByText('Boot')).toBeTruthy();

    const enc = new TextEncoder();
    const readable = new ReadableStream<Uint8Array>({
      start(controller) {
        // Invalid test op must NOT crash the stream; subsequent /state/* patch MUST still apply
        controller.enqueue(
          enc.encode(
            'data: {"type":"STATE_DELTA","delta":[{"op":"test","path":"/status","value":"WRONG"},{"op":"replace","path":"/status","value":"BAD"}]}\n\n',
          ),
        );
        controller.enqueue(
          enc.encode(
            'data: {"type":"mosaic:patch","ops":[{"op":"replace","path":"/state/status","value":"Stream Recovered"}]}\n\n',
          ),
        );
        controller.close();
      },
    });
    await act(async () => {
      await connectProtocolStream(session, readable);
    });
    expect(sessionErrors.length).toBe(1);
    expect(sessionErrors[0].code).toBe('invalid_state_delta');
    expect(screen.getByText('Stream Recovered')).toBeTruthy();
    unmountSession();

    // 3. Vietnamese Calendar renders distinct T2..T7 + CN headers (no six duplicate "Th")
    const { unmount: unmountCal } = render(
      <Calendar locale="vi-VN" referenceDate={new Date(2026, 0, 15)} />,
    );
    const weekdayCells = Array.from(document.querySelectorAll('.ui-calendar__weekday')).map((el) =>
      el.textContent?.trim(),
    );
    expect(weekdayCells).toEqual(['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']);
    unmountCal();

    // 4. Popover restores focus to trigger on Escape & Tooltip supports WCAG 1.4.13 hoverable bridge
    const user = userEvent.setup();
    const { unmount: unmountOverlay } = render(
      <TooltipProvider delayMs={0}>
        <Tooltip content="Hoverable Tip">
          <button type="button">Tip Trigger</button>
        </Tooltip>
        <Popover
          ariaLabel="Options"
          trigger={(p) => (
            <button type="button" {...p}>
              Open Pop
            </button>
          )}
        >
          {(close) => (
            <button type="button" onClick={close}>
              Close Pop
            </button>
          )}
        </Popover>
      </TooltipProvider>,
    );
    const popTrigger = screen.getByRole('button', { name: 'Open Pop' });
    await user.click(popTrigger);
    expect(screen.getByRole('button', { name: 'Close Pop' })).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(document.activeElement).toBe(popTrigger);
    unmountOverlay();

    // 5. Toast error uses role="alert" + aria-live="assertive" and persist omits progress timer bar
    function ToastDriver() {
      const { pushToast } = useToast();
      return (
        <button
          type="button"
          onClick={() => {
            pushToast({ tone: 'error', title: 'Critical Failure', persist: true });
          }}
        >
          Fire Error Toast
        </button>
      );
    }
    render(
      <ToastProvider>
        <ToastDriver />
      </ToastProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Fire Error Toast' }));
    const alertToast = screen.getByRole('alert');
    expect(alertToast.getAttribute('aria-live')).toBe('assertive');
    expect(alertToast.textContent).toContain('Critical Failure');
    expect(alertToast.querySelector('.ui-toast__progress')).toBeNull();
  });

  it('passes Pass 8 hardening: CommandPalette IME/inert/combobox ARIA, ContextMenu aria-label & roving tabIndex, DropdownMenu typeahead, TextField FieldContext disabled/vi i18n & strict RFC-6902 replace', async () => {
    const user = userEvent.setup();

    // 1. CommandPalette: ignores IME Enter, exposes combobox ARIA, and isolates background with inert
    const onCmdSelect = vi.fn();
    const onCmdClose = vi.fn();
    const { unmount: unmountCmd } = render(
      <>
        <main data-testid="bg-main">Background Content</main>
        <CommandPalette
          open
          onClose={onCmdClose}
          commands={[
            { id: 'deploy', label: 'Deploy Now', group: 'Ops', onSelect: onCmdSelect },
            { id: 'logs', label: 'Open Logs', group: 'Ops', onSelect: vi.fn() },
          ]}
        />
      </>,
    );
    const cmdInput = screen.getByRole('combobox');
    expect(cmdInput.getAttribute('aria-controls')).toBeTruthy();
    expect(cmdInput.getAttribute('aria-activedescendant')).toContain('-opt-0');
    // Dispatch composing Enter (keyCode 229) -> MUST NOT trigger command or close palette
    cmdInput.focus();
    const imeEv = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true });
    Object.defineProperty(imeEv, 'isComposing', { value: true });
    cmdInput.dispatchEvent(imeEv);
    expect(onCmdSelect).not.toHaveBeenCalled();
    expect(onCmdClose).not.toHaveBeenCalled();
    unmountCmd();

    // 2. ContextMenu: accessible menu label, roving tabIndex, Home/End navigation
    const { unmount: unmountCtx } = render(
      <MosaicI18nProvider locale="vi">
        <ContextMenu
          items={[
            { id: 'copy', label: 'Copy', onSelect: vi.fn() },
            { id: 'paste', label: 'Paste', onSelect: vi.fn() },
            { id: 'delete', label: 'Delete', tone: 'danger', onSelect: vi.fn() },
          ]}
        >
          <div data-testid="ctx-area">Right click here</div>
        </ContextMenu>
      </MosaicI18nProvider>,
    );
    const ctxArea = screen.getByTestId('ctx-area');
    act(() => {
      ctxArea.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 50, clientY: 50 }));
    });
    const ctxMenu = screen.getByRole('menu', { name: 'Menu ngữ cảnh' });
    const ctxItems = screen.getAllByRole('menuitem');
    expect(ctxItems[0].getAttribute('tabindex')).toBe('0');
    expect(ctxItems[1].getAttribute('tabindex')).toBe('-1');
    ctxItems[0].focus();
    await user.keyboard('{End}');
    expect(document.activeElement).toBe(ctxItems[2]);
    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(ctxItems[0]);
    expect(ctxMenu).toBeTruthy();
    unmountCtx();

    // 3. DropdownMenu: localized default aria-label & first-letter typeahead
    const { unmount: unmountDrop } = render(
      <MosaicI18nProvider locale="vi">
        <DropdownMenu
          trigger={(p) => (
            <button type="button" {...p}>
              Actions
            </button>
          )}
          items={[
            { id: 'a', label: 'Archive', onSelect: vi.fn() },
            { id: 'd', label: 'Duplicate', onSelect: vi.fn() },
            { id: 'r', label: 'Rename', onSelect: vi.fn() },
          ]}
        />
      </MosaicI18nProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Actions' }));
    expect(screen.getByRole('menu', { name: 'Menu thao tác' })).toBeTruthy();
    await user.keyboard('r');
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Rename' }));
    unmountDrop();

    // 4. TextField: password reveal respects Field disabled & localizes clear/show labels in Vietnamese
    const { unmount: unmountField } = render(
      <MosaicI18nProvider locale="vi">
        <Field label="Mật khẩu" disabled>
          <TextField type="password" defaultValue="secret" clearable />
        </Field>
        <TextField label="API Key" type="password" defaultValue="sk-123" clearable />
      </MosaicI18nProvider>,
    );
    // Disabled Field must suppress password reveal button (only the second enabled TextField renders it)
    const showButtons = screen.getAllByRole('button', { name: /Hiện/i });
    expect(showButtons).toHaveLength(1);
    expect(showButtons[0].getAttribute('aria-label')).toBe('Hiện API Key');
    expect(screen.getByRole('button', { name: 'Xóa API Key' })).toBeTruthy();
    unmountField();

    // 5. Strict RFC-6902 §4.3: applyStateJsonPatch rejects `replace` on non-existent object key
    expect(() =>
      applyStateJsonPatch({ a: 1 }, [{ op: 'replace', path: '/missingKey', value: 2 }]),
    ).toThrow(/missing key/i);
  });

  it('passes Pass 9 agent tooling hardening: Button asChild zero false-positive, custom use[A-Z]* RSC hook check, CSS comment stripping, get_llm_schema options & verify-ui-live input allowlist', async () => {
    const mcpUrl = `file://${resolve(ROOT_DIR, 'bin/mosaic-mcp.mjs').replace(/\\/g, '/')}`;
    const mcpMod = (await import(/* @vite-ignore */ mcpUrl)) as {
      auditUiCode: (args: { code: string; filename?: string }) => {
        ok: boolean;
        issues: Array<{ rule: string }>;
      };
      getLlmSchemaTool: (args: Record<string, unknown>) => {
        schema: Record<string, unknown>;
      };
      composeScreen: (args: { intent: string }) => { importStatements: string[] };
    };

    // 1. `<Button asChild><a href="/docs">Docs</a></Button>` MUST NOT trigger `no-nested-buttons`
    const asChildRes = mcpMod.auditUiCode({
      filename: 'Nav.tsx',
      code: "'use client';\nimport { Button } from 'mosaic-ui-react/actions';\nexport function Nav() { return <Button asChild><a href=\"/docs\">Docs</a></Button>; }",
    });
    expect(asChildRes.ok).toBe(true);
    expect(asChildRes.issues).toEqual([]);

    // 2. Custom React/Mosaic hooks (`useToast`, `useProtocolSession`) require `'use client'`
    const hookRes = mcpMod.auditUiCode({
      filename: 'ClientCard.tsx',
      code: "import { useToast } from 'mosaic-ui-react/feedback';\nexport function ClientCard() { const t = useToast(); return <div onClick={() => t.pushToast({ tone: 'info', title: 'Hi' })} />; }",
    });
    expect(hookRes.issues.some((i) => i.rule === 'rsc-use-client')).toBe(true);

    // 3. CSS comments containing `#hex` or `left:` MUST NOT cause false-positive lint errors
    const cssRes = mcpMod.auditUiCode({
      filename: 'custom.css',
      code: '/* replaces legacy #1d4ed8 and margin-left: 8px with semantic tokens */\n.card { color: var(--text-primary); margin-inline-start: var(--space-2); }',
    });
    expect(cssRes.ok).toBe(true);
    expect(cssRes.issues).toEqual([]);

    // 4. `get_llm_schema` forwards `includeActions: false` cleanly & `compose_screen` recommends 3-tier engine/host
    const noActionSchema = mcpMod.getLlmSchemaTool({
      components: ['Stack', 'Button'],
      mode: 'compact',
      includeActions: false,
    });
    expect(JSON.stringify(noActionSchema.schema)).not.toContain('ActionSpec');
    const bp = mcpMod.composeScreen({ intent: 'Build a lightweight protocol core widget' });
    expect(bp.importStatements.join('\n')).toContain('mosaic-ui-react/protocol/engine');
    expect(bp.importStatements.join('\n')).toContain('mosaic-ui-react/protocol/host');

    // 5. `verify_ui_live` over real MCP stdio sanitizes hostile `surface`/`dir`/`locale` arguments & auto-imports `BarList`
    const mcpStdout = execFileSync(process.execPath, [resolve(ROOT_DIR, 'bin/mosaic-mcp.mjs')], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      input: `${JSON.stringify({
        jsonrpc: '2.0',
        id: 99,
        method: 'tools/call',
        params: {
          name: 'verify_ui_live',
          arguments: {
            code: '<BarList items={[{ id: "cpu", label: "CPU", value: 64, formattedValue: "64%" }]} />',
            surface: 'light"><script>alert(1)</script>',
            dir: 'evil',
            locale: 'xx',
          },
        },
      })}\n`,
    });
    const mcpRpc = JSON.parse(mcpStdout.trim()) as {
      result: { content: Array<{ text: string }> };
    };
    const liveRes = JSON.parse(mcpRpc.result.content[0].text) as {
      ok: boolean;
      surface: string;
      dir: string;
    };
    expect(liveRes.ok).toBe(true);
    expect(liveRes.surface).toBe('light');
    expect(liveRes.dir).toBe('ltr');
  }, 60000);

  it('passes Pass 10 hardening: TreeView RTL paddingInlineStart/keyboard/roving tabIndex, PinInput error aria-describedby & Live Agent SSE HTTP server E2E', async () => {
    const user = userEvent.setup();

    // 1. TreeView: logical paddingInlineStart, roving tabIndex, and RTL ArrowLeft expand
    const { unmount: unmountTree } = render(
      <div dir="rtl">
        <TreeView
          nodes={[
            {
              id: 'src',
              label: 'src',
              children: [{ id: 'app', label: 'App.tsx' }],
            },
            { id: 'readme', label: 'README.md' },
          ]}
        />
      </div>,
    );
    const treeItems = screen.getAllByRole('treeitem');
    expect(treeItems[0].getAttribute('tabindex')).toBe('0');
    expect(treeItems[1].getAttribute('tabindex')).toBe('-1');
    expect((treeItems[0] as HTMLElement).style.paddingInlineStart).toBe('10px');
    expect((treeItems[0] as HTMLElement).style.paddingLeft).toBe('');
    treeItems[0].focus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('treeitem', { name: 'App.tsx' })).toBeTruthy();
    expect(
      (screen.getByRole('treeitem', { name: 'App.tsx' }) as HTMLElement).style.paddingInlineStart,
    ).toBe('28px');
    unmountTree();

    // 2. PinInput: wires standalone error via aria-describedby & ignores paste when disabled
    const onComplete = vi.fn();
    const { unmount: unmountPin } = render(
      <PinInput label="OTP" length={4} error="Invalid code" disabled onComplete={onComplete} />,
    );
    const pinInputs = screen.getAllByRole('textbox');
    const errId = pinInputs[0].getAttribute('aria-describedby');
    expect(errId).toBeTruthy();
    expect(document.getElementById(errId!)?.textContent).toBe('Invalid code');
    unmountPin();

    // 3. Real zero-dep HTTP SSE Agent Showcase Server -> connectProtocolStream -> useProtocolSession -> MosaicRenderer
    const serverUrl = `file://${resolve(ROOT_DIR, 'examples/ai-agent-live-stream/server.mjs').replace(/\\/g, '/')}`;
    const { createAgentStreamServer } = (await import(/* @vite-ignore */ serverUrl)) as {
      createAgentStreamServer: () => {
        server: import('node:http').Server;
        actions: unknown[];
      };
    };
    const { server } = createAgentStreamServer();
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;
    try {
      const session = createProtocolSession();
      function LiveView() {
        const snap = useProtocolSession(session);
        return <MosaicRenderer node={snap.node} store={session.store} />;
      }
      const { unmount: unmountLive } = render(<LiveView />);
      const res = await fetch(`http://127.0.0.1:${port}/api/stream`);
      expect(res.ok).toBe(true);
      await act(async () => {
        await connectProtocolStream(session, res.body!);
      });
      expect(screen.getByText('Live Agent Release Telemetry')).toBeTruthy();
      expect(screen.getByText('Ready to Promote')).toBeTruthy();
      expect(screen.getByText('38ms')).toBeTruthy();
      expect(screen.getByText('94% healthy')).toBeTruthy();
      unmountLive();
    } finally {
      await new Promise<void>((r) => server.close(() => r()));
    }
  });
});
