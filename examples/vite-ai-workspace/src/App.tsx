'use client';
import { useState } from 'react';
import { MosaicI18nProvider, type MosaicLocale } from '@mosaic/ui';
import { Button } from '@mosaic/ui/actions';
import { PromptComposer, StreamingMessage, ToolCallCard } from '@mosaic/ui/agent';
import { StatCard } from '@mosaic/ui/data';
import { Field, Select, Switch } from '@mosaic/ui/inputs';
import { Grid, Heading, Stack, Text } from '@mosaic/ui/layout';
import { ConfirmProvider, Dialog, TooltipProvider } from '@mosaic/ui/overlays';
import { ToastProvider, useToast } from '@mosaic/ui/feedback';
import { McpCoreAppHost } from '@mosaic/ui/protocol/core';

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
      content: '## Deployment Plan Ready\n- **Bundle**: `3.19 KB` gzip for `@mosaic/ui/inputs` Form\n- **WCAG AA**: 66/66 surfaces passed',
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
            <StatCard label="Form Subpath" value="3.19 KB" delta="gzip" trend="up" sparkline={[14, 12, 9, 5, 3.2]} />
            <StatCard label="WCAG Surfaces" value="66 / 66" delta="0 violations" trend="up" />
            <StatCard label="AST Primitives" value="103" delta="MCP v4+" trend="neutral" />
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
              props: { gap: 10 },
              children: [
                {
                  type: 'Alert',
                  props: {
                    tone: 'info',
                    title: 'Sandboxed @mosaic/ui/protocol/core Widget',
                    description: 'Rendered without DataTable/Form/Agent chunks inside any React workspace.',
                  },
                },
                {
                  id: 'core-action-btn',
                  type: 'Button',
                  text: 'Run Core Protocol Action',
                  action: { name: 'run_core_probe', payload: { source: 'vite-ai-workspace' } },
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
