import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  Alert,
  Button,
  CodeBlock,
  MosaicRenderer,
  SegmentedControl,
  Stack,
  Tag,
  applyStateJsonPatch,
  compileLlmProtocolSchema,
  type LlmSchemaMode,
  type MosaicActionEvent,
  type MosaicUiNode,
} from '../components/ui';
import type { Locale } from './i18n';

const PRESETS: Record<
  'reactive' | 'dashboard' | 'form',
  { labelVi: string; labelEn: string; node: MosaicUiNode }
> = {
  reactive: {
    labelVi: 'Phê duyệt Reactive',
    labelEn: 'Reactive Approval',
    node: {
      type: 'Stack',
      state: { approved: false, env: 'production', status: 'Pending Review' },
      props: { gap: 12 },
      children: [
        { type: 'Heading', text: { $bind: '/status' }, props: { level: 2 } },
        {
          type: 'Grid',
          props: { columns: 2, gap: 12 },
          children: [
            { type: 'StatCard', props: { label: 'Target Env', value: { $bind: '/env' }, trend: 'up', delta: 'Ready' } },
            { type: 'StatCard', props: { label: 'Protocol Nodes', value: '35', trend: 'up', delta: 'Ajv 2020-12' } },
          ],
        },
        { type: 'Checkbox', bind: '/approved', props: { name: 'approved', label: 'Confirm canary rollout policy' } },
        {
          type: 'Alert',
          visibleWhen: { op: 'truthy', path: '/approved' },
          props: { tone: 'success', title: 'Canary gate unlocked', description: 'Ready to execute deployment action.' },
        },
        {
          type: 'Button',
          text: 'Deploy Release',
          disabledWhen: { op: 'not', path: '/approved' },
          props: { variant: 'primary' },
          action: { name: 'deploy_release', setState: { status: 'Deployment Triggered' } },
        },
      ],
    },
  },
  dashboard: {
    labelVi: 'AI Telemetry',
    labelEn: 'AI Telemetry',
    node: {
      type: 'Stack',
      state: { latency: '42ms', badge: 'Live Stream' },
      props: { gap: 12 },
      children: [
        { type: 'Tag', props: { label: { $bind: '/badge' } } },
        {
          type: 'Grid',
          props: { columns: 2, gap: 12 },
          children: [
            { type: 'StatCard', props: { label: 'p99 Latency', value: { $bind: '/latency' }, delta: '-14%', trend: 'up', sparkline: [68, 61, 55, 49, 44, 42] } },
            { type: 'Progress', props: { label: 'Context Budget Used', value: 28 } },
          ],
        },
        {
          type: 'ToolCallCard',
          props: {
            toolName: 'compile_llm_schema',
            status: 'completed',
            durationMs: 4,
            outputText: 'Compiled compact anyOf schema (~3.2 KB, 95% token reduction).',
          },
        },
      ],
    },
  },
  form: {
    labelVi: 'Form Điều kiện',
    labelEn: 'Conditional Form',
    node: {
      type: 'Form',
      state: { needsVat: false, email: 'team@mosaic.ui', submitted: false },
      props: { ariaLabel: 'Invoice form' },
      action: { name: 'submit_invoice', setState: { submitted: true } },
      children: [
        { type: 'TextField', bind: '/email', props: { name: 'email', label: 'Billing Email', required: true } },
        { type: 'Checkbox', bind: '/needsVat', props: { name: 'needsVat', label: 'Include VAT Tax ID' } },
        {
          type: 'TextField',
          visibleWhen: { op: 'truthy', path: '/needsVat' },
          props: { name: 'vatId', label: 'VAT ID', required: true, placeholder: 'VN-0123456789' },
        },
        {
          type: 'Alert',
          visibleWhen: { op: 'truthy', path: '/submitted' },
          props: { tone: 'success', title: 'Form validated & submitted' },
        },
        { type: 'Button', text: 'Submit', props: { type: 'submit', variant: 'primary' } },
      ],
    },
  },
};

export function ProtocolSandboxView({
  locale,
  surface,
  onSurfaceChange,
  customStyle,
}: {
  locale: Locale;
  surface: 'light' | 'dark';
  onSurfaceChange: (s: 'light' | 'dark') => void;
  customStyle: CSSProperties;
}) {
  const [presetKey, setPresetKey] = useState<'reactive' | 'dashboard' | 'form'>('reactive');
  const [rawJson, setRawJson] = useState(() => JSON.stringify(PRESETS.reactive.node, null, 2));
  const [liveState, setLiveState] = useState<Record<string, unknown>>(
    () => PRESETS.reactive.node.state ?? {},
  );
  const [streamLen, setStreamLen] = useState<number | null>(null);
  const [schemaMode, setSchemaMode] = useState<LlmSchemaMode>('compact');
  const [actions, setActions] = useState<MosaicActionEvent[]>([]);
  const timerRef = useRef<number | null>(null);

  const selectPreset = (key: 'reactive' | 'dashboard' | 'form') => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setStreamLen(null);
    setPresetKey(key);
    const nextNode = PRESETS[key].node;
    setRawJson(JSON.stringify(nextNode, null, 2));
    setLiveState({ ...(nextNode.state ?? {}) });
    setActions([]);
  };

  useEffect(() => () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
  }, []);

  const simulateStreaming = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    let idx = 24;
    setStreamLen(idx);
    timerRef.current = window.setInterval(() => {
      idx += Math.max(18, Math.floor(rawJson.length / 22));
      if (idx >= rawJson.length) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        setStreamLen(null);
      } else {
        setStreamLen(idx);
      }
    }, 55);
  };

  const applySampleAgUiDelta = () => {
    setLiveState((prev) => {
      try {
        return applyStateJsonPatch(prev, [
          { op: 'add', path: '/status', value: 'Synced via AG-UI STATE_DELTA' },
          { op: 'add', path: '/badge', value: 'AG-UI Delta Applied' },
          { op: 'add', path: '/latency', value: '19ms' },
        ]);
      } catch {
        return prev;
      }
    });
  };

  const compiledSchema = useMemo(
    () =>
      compileLlmProtocolSchema({
        components: ['Stack', 'Grid', 'Heading', 'StatCard', 'Alert', 'Button', 'Checkbox'],
        mode: schemaMode,
      }),
    [schemaMode],
  );
  const schemaText = useMemo(() => JSON.stringify(compiledSchema, null, 2), [compiledSchema]);
  const schemaBytes = schemaText.length;

  const displayedJson = streamLen !== null ? rawJson.slice(0, streamLen) : rawJson;

  return (
    <Stack gap={24}>
      <div className="wb-title-block">
        <div>
          <h1 className="wb-h1">
            {locale === 'vi' ? 'Protocol & Agent Sandbox' : 'Protocol & Agent Sandbox'}
          </h1>
          <p className="wb-summary">
            {locale === 'vi'
              ? 'Thử trực tiếp Streaming JSON repair, Reactive State ($bind / visibleWhen), AG-UI STATE_DELTA và trình biên dịch compact LLM Schema.'
              : 'Test live streaming JSON repair, zero-eval reactive state ($bind / visibleWhen), AG-UI STATE_DELTA, and compact LLM schema compilation.'}
          </p>
        </div>

        <SegmentedControl
          ariaLabel="Sandbox surface"
          size="sm"
          value={surface}
          onChange={onSurfaceChange}
          options={[
            { value: 'light', label: locale === 'vi' ? 'Nền sáng' : 'Light' },
            { value: 'dark', label: locale === 'vi' ? 'Nền tối' : 'Dark' },
          ]}
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <SegmentedControl
          ariaLabel="Protocol preset"
          size="sm"
          value={presetKey}
          onChange={selectPreset}
          options={[
            { value: 'reactive', label: locale === 'vi' ? PRESETS.reactive.labelVi : PRESETS.reactive.labelEn },
            { value: 'dashboard', label: locale === 'vi' ? PRESETS.dashboard.labelVi : PRESETS.dashboard.labelEn },
            { value: 'form', label: locale === 'vi' ? PRESETS.form.labelVi : PRESETS.form.labelEn },
          ]}
        />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button size="sm" variant="secondary" onClick={simulateStreaming}>
            {locale === 'vi' ? 'Giả lập Stream JSON' : 'Simulate JSON Stream'}
          </Button>
          <Button size="sm" variant="secondary" onClick={applySampleAgUiDelta}>
            {locale === 'vi' ? 'Gửi AG-UI STATE_DELTA' : 'Dispatch AG-UI Delta'}
          </Button>
        </div>
      </div>

      <div className="wb-studio-grid">
        <Stack gap={12}>
          <label htmlFor="wb-proto-json" style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>
            {locale === 'vi' ? 'Mosaic Protocol JSON (chỉnh trực tiếp)' : 'Mosaic Protocol JSON (live editable)'}
          </label>
          <textarea
            id="wb-proto-json"
            value={displayedJson}
            readOnly={streamLen !== null}
            onChange={(e) => setRawJson(e.target.value)}
            rows={18}
            style={{
              width: '100%',
              fontFamily: 'var(--font-mono)',
              fontSize: 'var(--text-sm)',
              padding: 12,
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-strong)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
            }}
          />
          <CodeBlock filename="live-tree-state.json" code={JSON.stringify(liveState, null, 2)} />
        </Stack>

        <Stack gap={16}>
          <div
            className="wb-stage-canvas"
            data-surface={surface}
            style={{ ...customStyle, minHeight: 280, padding: 20 }}
          >
            <div style={{ width: '100%' }}>
              <MosaicRenderer
                partialJson={displayedJson}
                streaming={streamLen !== null}
                state={liveState}
                onStateChange={setLiveState}
                onAction={(ev) => setActions((prev) => [ev, ...prev].slice(0, 6))}
              />
            </div>
          </div>

          {actions.length > 0 && (
            <Alert
              tone="info"
              title={`Latest action: ${actions[0].action} (${actions[0].component})`}
              description={JSON.stringify(actions[0].payload ?? {})}
            />
          )}

          <Stack gap={10}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontSize: 'var(--text-sm)' }}>compileLlmProtocolSchema()</strong>
                <Tag label={`${(schemaBytes / 1024).toFixed(1)} KB (~${Math.ceil(schemaBytes / 4)} tokens)`} />
              </div>
              <SegmentedControl
                ariaLabel="LLM schema mode"
                size="sm"
                value={schemaMode}
                onChange={setSchemaMode}
                options={[
                  { value: 'compact', label: 'compact' },
                  { value: 'openai-strict', label: 'openai-strict' },
                  { value: 'gemini', label: 'gemini' },
                ]}
              />
            </div>
            <CodeBlock
              filename={`mosaic-llm-${schemaMode}.schema.json`}
              code={`${schemaText.slice(0, 900)}\n  // ... (${schemaBytes} bytes total vs 74 KB full schema)`}
            />
          </Stack>
        </Stack>
      </div>
    </Stack>
  );
}
