'use client';
import { useState } from 'react';
import { MosaicI18nProvider, type MosaicLocale } from 'mosaic-ui-react';
import { Button } from 'mosaic-ui-react/actions';
import { PromptComposer, StreamingMessage, ToolCallCard } from 'mosaic-ui-react/agent';
import { StatCard } from 'mosaic-ui-react/data';
import { Field, Select, Switch } from 'mosaic-ui-react/inputs';
import { Grid, Heading, Stack, Text } from 'mosaic-ui-react/layout';
import { ConfirmProvider, Dialog, TooltipProvider } from 'mosaic-ui-react/overlays';
import { ToastProvider, useToast } from 'mosaic-ui-react/feedback';
import { McpCoreAppHost } from 'mosaic-ui-react/protocol/core';

function WorkspaceShell() {
  const { pushToast } = useToast();
  const [surface, setSurface] = useState<'light' | 'dark'>('light');
  const [dir, setDir] = useState<'ltr' | 'rtl'>('ltr');
  const [locale, setLocale] = useState<MosaicLocale>('en');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [promptText, setPromptText] = useState('');
  const [toolStatus, setToolStatus] = useState<'queued' | 'running' | 'completed' | 'failed'>('queued');
  const [messages, setMessages] = useState([
    {
      role: 'assistant' as const,
      reasoning: 'Verified token contrast ratios via validate_theme_contrast (all >= 4.5:1).',
      content: '## Deployment Plan Ready\n- **Bundle**: `3.46 KB` gzip for `mosaic-ui-react/inputs` Form\n- **WCAG AA**: 70/70 browser surfaces passed',
    },
  ]);

  return (
    <MosaicI18nProvider locale={locale}>
      <div
        data-surface={surface}
        dir={dir}
        style={{
          minHeight: '100vh',
          padding: 24,
          backgroundColor: 'var(--bg-page)',
          color: 'var(--text-primary)',
          fontFamily: 'var(--font-sans)',
        }}
      >
        <Stack gap={20}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <Heading level={2}>Mosaic AI Workspace</Heading>
              <Text tone="muted">Zero-runtime CSS layers · Tree-shaken domain subpaths · RTL & Bilingual</Text>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Button variant="secondary" size="sm" onClick={() => setSurface((s) => (s === 'light' ? 'dark' : 'light'))}>
                Surface: {surface}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setDir((d) => (d === 'ltr' ? 'rtl' : 'ltr'))}>
                {dir.toUpperCase()}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setLocale((l) => (l === 'en' ? 'vi' : 'en'))}>
                {locale.toUpperCase()}
              </Button>
              <Button variant="primary" size="sm" onClick={() => setSettingsOpen(true)}>
                Settings
              </Button>
            </div>
          </div>

          <Grid minItemWidth={200} gap={12}>
            <StatCard label="Form Subpath" value="3.46 KB" delta="gzip" trend="up" sparkline={[14, 12, 9, 5, 3.5]} />
            <StatCard label="WCAG Surfaces" value="70 / 70" delta="0 violations" trend="up" />
            <StatCard label="AST Primitives" value="135" delta="35 protocol" trend="neutral" />
          </Grid>

          <Stack gap={12}>
            {messages.map((m, idx) => (
              <StreamingMessage key={idx} role={m.role} content={m.content} reasoning={m.reasoning} markdown />
            ))}
            <ToolCallCard
              toolName="verify_ui_live"
              status={toolStatus}
              argsJson='{"surface":"dark","dir":"rtl","viewportWidth":375}'
              requiresApproval={toolStatus === 'queued'}
              onApprove={() => {
                setToolStatus('completed');
                pushToast({ tone: 'success', title: 'Tool approved & verified in Chromium' });
              }}
              onReject={() => setToolStatus('failed')}
            />
          </Stack>

          <PromptComposer
            value={promptText}
            onChange={setPromptText}
            onSubmit={(text) => {
              setMessages((prev) => [...prev, { role: 'assistant', reasoning: '', content: `Received: **${text}**` }]);
              setPromptText('');
            }}
          />

          <McpCoreAppHost
            surface={surface}
            dir={dir}
            initialNode={{
              type: 'Stack',
              state: { acknowledged: false, badge: 'v9.0 Reactive' },
              props: { gap: 10 },
              children: [
                {
                  type: 'Alert',
                  props: {
                    tone: 'info',
                    title: 'Reactive mosaic-ui-react/protocol/core Widget',
                    description: 'Zero-eval visibleWhen, disabledWhen & $bind state updates at 60fps.',
                  },
                },
                {
                  type: 'Tag',
                  props: { label: { $bind: '/badge' } },
                },
                {
                  id: 'core-toggle-btn',
                  type: 'Button',
                  text: 'Toggle Diagnostics',
                  action: {
                    name: 'toggle_diagnostics',
                    setState: {
                      acknowledged: { $toggle: '/acknowledged' },
                      badge: 'Verified Local State',
                    },
                  },
                },
                {
                  type: 'Alert',
                  visibleWhen: { op: 'truthy', path: '/acknowledged' },
                  props: {
                    tone: 'success',
                    title: 'Diagnostics Visible (Zero Server Round-Trip)',
                  },
                },
              ],
            }}
            onAction={(evt) => {
              pushToast({ tone: 'success', title: `Protocol action: ${evt.action}` });
            }}
          />
        </Stack>

        <Dialog
          open={settingsOpen}
          title="Workspace Preferences"
          description="Inherited automatically into Portals across dark mode and RTL."
          onClose={() => setSettingsOpen(false)}
          footer={<Button variant="primary" onClick={() => setSettingsOpen(false)}>Done</Button>}
        >
          <Stack gap={12}>
            <Field label="Default Region">
              <Select
                name="region"
                defaultValue="sg"
                options={[
                  { value: 'us', label: 'US East' },
                  { value: 'eu', label: 'EU Central' },
                  { value: 'sg', label: 'AP Southeast' },
                ]}
              />
            </Field>
            <Switch label="Auto-verify generated UI via MCP" defaultChecked />
          </Stack>
        </Dialog>
      </div>
    </MosaicI18nProvider>
  );
}

export function App() {
  return (
    <TooltipProvider>
      <ToastProvider>
        <ConfirmProvider>
          <WorkspaceShell />
        </ConfirmProvider>
      </ToastProvider>
    </TooltipProvider>
  );
}
