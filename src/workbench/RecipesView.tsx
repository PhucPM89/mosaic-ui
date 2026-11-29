import { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  FileCode2,
  FolderPlus,
  GitBranch,
  Rocket,
  Trash2,
} from 'lucide-react';
import {
  Alert,
  Avatar,
  AvatarGroup,
  Breadcrumbs,
  Button,
  CodeBlock,
  Combobox,
  ContextMenu,
  DataTable,
  DatePicker,
  FileDropzone,
  Pagination,
  PinInput,
  Progress,
  RadioGroup,
  ResizableSplit,
  SegmentedControl,
  Select,
  Slider,
  StatCard,
  Stepper,
  Switch,
  TextField,
  Timeline,
  TreeView,
  useConfirm,
  useToast,
  type DateRange,
  type TableColumn,
  type TreeNode,
  type UploadedFileItem,
} from '../components/ui';

type RecipeId = 'operations' | 'workspace' | 'release' | 'settings';

interface DeploymentRow {
  id: string;
  service: string;
  region: string;
  latencyMs: number;
  uptime: number;
  status: 'Healthy' | 'Degraded' | 'Paused';
}

const INITIAL_DEPLOYMENTS: DeploymentRow[] = [
  { id: 'edge-sg', service: 'Edge Gateway', region: 'Singapore', latencyMs: 18, uptime: 99.98, status: 'Healthy' },
  { id: 'auth-tyo', service: 'Identity Core', region: 'Tokyo', latencyMs: 24, uptime: 99.95, status: 'Healthy' },
  { id: 'billing-iad', service: 'Billing Ledger', region: 'Virginia', latencyMs: 49, uptime: 99.42, status: 'Degraded' },
  { id: 'jobs-fra', service: 'Queue Workers', region: 'Frankfurt', latencyMs: 31, uptime: 99.91, status: 'Healthy' },
  { id: 'media-sin', service: 'Asset Pipeline', region: 'Singapore', latencyMs: 64, uptime: 98.8, status: 'Paused' },
];

function OperationsRecipe() {
  const [timeframe, setTimeframe] = useState<'7d' | '30d' | '90d'>('30d');
  const [rows, setRows] = useState<DeploymentRow[]>(INITIAL_DEPLOYMENTS);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [page, setPage] = useState(1);
  const confirm = useConfirm();
  const { pushToast } = useToast();

  const metrics = {
    '7d': { rev: '$34,820', delta: '+6.4%', spark: [28, 31, 30, 35, 34, 39, 42] },
    '30d': { rev: '$128,450', delta: '+14.2%', spark: [82, 89, 86, 95, 108, 114, 128] },
    '90d': { rev: '$362,900', delta: '+22.8%', spark: [210, 235, 250, 275, 305, 340, 363] },
  }[timeframe];

  const columns: TableColumn<DeploymentRow>[] = [
    {
      key: 'service',
      header: 'Service',
      sortable: true,
      sortValue: (r) => r.service,
      render: (r) => <span style={{ fontWeight: 600 }}>{r.service}</span>,
    },
    {
      key: 'region',
      header: 'Region',
      sortable: true,
      sortValue: (r) => r.region,
      render: (r) => r.region,
    },
    {
      key: 'latency',
      header: 'P95 Latency',
      numeric: true,
      sortable: true,
      sortValue: (r) => r.latencyMs,
      render: (r) => `${r.latencyMs} ms`,
    },
    {
      key: 'uptime',
      header: 'Uptime',
      numeric: true,
      sortable: true,
      sortValue: (r) => r.uptime,
      render: (r) => `${r.uptime.toFixed(2)}%`,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => {
        const tone = r.status === 'Healthy' ? 'success' : r.status === 'Degraded' ? 'warning' : 'error';
        return <span className={`ui-status-cell ui-status-cell--${tone}`}>{r.status}</span>;
      },
    },
  ];

  const handleBulkPause = async () => {
    const ok = await confirm({
      title: `Pause ${selected.size} selected services?`,
      description: 'Traffic will route to fallback regions until resumed.',
      confirmLabel: 'Pause services',
      tone: 'destructive',
    });
    if (!ok) return;
    const prevRows = rows;
    setRows((cur) =>
      cur.map((r) => (selected.has(r.id) ? { ...r, status: 'Paused' } : r))
    );
    setSelected(new Set());
    pushToast({
      tone: 'warning',
      title: 'Services paused',
      description: 'Routing updated across selected edge nodes.',
      action: { label: 'Undo', onClick: () => setRows(prevRows) },
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 'var(--text-heading)', marginBottom: 4 }}>Production operations</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
            Real-time metrics, sortable service table, bulk actions, and audit timeline.
          </p>
        </div>
        <SegmentedControl
          ariaLabel="Timeframe"
          size="sm"
          value={timeframe}
          onChange={setTimeframe}
          options={[
            { value: '7d', label: '7 days' },
            { value: '30d', label: '30 days' },
            { value: '90d', label: '90 days' },
          ]}
        />
      </div>

      <div className="wb-kpi-grid">
        <StatCard
          label="Net recurring volume"
          value={metrics.rev}
          delta={metrics.delta}
          trend="up"
          sparkline={metrics.spark}
        />
        <StatCard
          label="Global availability"
          value="99.94%"
          delta="+0.04%"
          trend="up"
          sparkline={[99.8, 99.86, 99.9, 99.89, 99.92, 99.94]}
        />
        <StatCard
          label="Median edge latency"
          value="24 ms"
          delta="-4 ms"
          trend="up"
          sparkline={[34, 31, 29, 28, 25, 24]}
        />
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        getRowKey={(r) => r.id}
        searchable
        searchPlaceholder="Filter services or regions..."
        columnToggle
        exportCsvFilename="deployments.csv"
        selectable
        selectedKeys={selected}
        onToggleRow={(key) =>
          setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
          })
        }
        onToggleAll={(checked) =>
          setSelected(checked ? new Set(rows.map((r) => r.id)) : new Set())
        }
        bulkActions={() => (
          <Button size="sm" variant="destructive" onClick={handleBulkPause}>
            Pause selected
          </Button>
        )}
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <Pagination page={page} totalPages={8} onPageChange={setPage} />
        <div style={{ width: 240 }}>
          <Progress label="Monthly quota used" value={68} />
        </div>
      </div>

      <div style={{ paddingTop: 8, borderTop: '1px solid var(--border-hairline)' }}>
        <h3 style={{ fontSize: 'var(--text-body)', fontWeight: 700, marginBottom: 14 }}>
          Recent activity
        </h3>
        <Timeline
          entries={[
            {
              id: '1',
              title: 'Edge Gateway v2.14 rolled out to Singapore',
              timestamp: '12m ago',
              description: 'Zero failed health checks across 16 pods.',
              tone: 'success',
              icon: <CheckCircle2 size={11} />,
            },
            {
              id: '2',
              title: 'Billing Ledger latency threshold alert',
              timestamp: '1h ago',
              description: 'P95 climbed to 49 ms during batch settlement.',
              tone: 'accent',
              icon: <GitBranch size={11} />,
            },
          ]}
        />
      </div>
    </div>
  );
}

const TREE_DATA: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    meta: '4',
    children: [
      {
        id: 'tokens',
        label: 'tokens.css',
        meta: '3.2 kB',
        icon: <FileCode2 size={15} />,
      },
      {
        id: 'button',
        label: 'Button.tsx',
        meta: '2.4 kB',
        icon: <FileCode2 size={15} />,
      },
      {
        id: 'datepicker',
        label: 'DatePicker.tsx',
        meta: '6.8 kB',
        icon: <FileCode2 size={15} />,
      },
      {
        id: 'hooks',
        label: 'hooks.ts',
        meta: '2.1 kB',
        icon: <FileCode2 size={15} />,
      },
    ],
  },
  {
    id: 'tests',
    label: 'primitives.test.tsx',
    meta: '11 specs',
    icon: <FileCode2 size={15} />,
  },
];

const FILE_SNIPPETS: Record<string, string> = {
  tokens: `:root {\n  --accent: #1d4ed8;\n  --bg-surface: #ffffff;\n  --radius-md: 8px;\n}`,
  button: `export function Button({ variant = 'primary', loading, ...props }: ButtonProps) {\n  return <button aria-busy={loading || undefined} {...props} />;\n}`,
  datepicker: `export function DatePicker({ mode = 'single', onChange }: DatePickerProps) {\n  return <Portal><Calendar mode={mode} onChange={onChange} /></Portal>;\n}`,
  hooks: `export function useHotkeys(bindings: HotkeyBinding[]) {\n  // Declarative global shortcuts ignoring form inputs\n}`,
  tests: `it('traps focus inside Dialog and closes on Escape', async () => {\n  await user.keyboard('{Escape}');\n  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();\n});`,
};

function WorkspaceRecipe() {
  const [selectedFile, setSelectedFile] = useState('datepicker');
  const { pushToast } = useToast();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Breadcrumbs
          items={[
            { label: 'mosaic-ui' },
            { label: 'src' },
            { label: selectedFile },
          ]}
        />
        <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
          Right-click the explorer pane for ContextMenu, or drag the divider.
        </span>
      </div>

      <ResizableSplit
        height={340}
        defaultRatio={34}
        left={
          <ContextMenu
            items={[
              {
                id: 'new',
                label: 'New component file',
                icon: <FolderPlus size={14} />,
                shortcut: 'N',
                onSelect: () => pushToast({ tone: 'info', title: 'New file action triggered' }),
              },
              {
                id: 'copy',
                label: 'Copy relative path',
                icon: <Copy size={14} />,
                shortcut: 'C',
                onSelect: () =>
                  pushToast({ tone: 'success', title: `Copied src/${selectedFile}` }),
              },
              {
                id: 'del',
                label: 'Delete file',
                icon: <Trash2 size={14} />,
                tone: 'danger',
                separatorBefore: true,
                onSelect: () => pushToast({ tone: 'warning', title: 'Delete prevented in demo' }),
              },
            ]}
          >
            <div style={{ minHeight: 338 }}>
              <TreeView
                nodes={TREE_DATA}
                selectedId={selectedFile}
                onSelect={setSelectedFile}
                defaultExpandedIds={['src']}
              />
            </div>
          </ContextMenu>
        }
        right={
          <div style={{ padding: 16 }}>
            <CodeBlock
              filename={`src/${selectedFile}`}
              code={FILE_SNIPPETS[selectedFile] ?? FILE_SNIPPETS.tokens}
            />
          </div>
        }
      />
    </div>
  );
}

function ReleaseWizardRecipe() {
  const [step, setStep] = useState(0);
  const [version, setVersion] = useState('v0.3.0');
  const [targets, setTargets] = useState<string[]>(['npm', 'cdn']);
  const [region, setRegion] = useState('ap-southeast-1');
  const [windowRange, setWindowRange] = useState<DateRange>({
    start: new Date(),
    end: new Date(Date.now() + 3 * 86400000),
  });
  const [files, setFiles] = useState<UploadedFileItem[]>([]);
  const [pin, setPin] = useState('');
  const confirm = useConfirm();
  const { pushToast } = useToast();

  const handlePublish = async () => {
    const ok = await confirm({
      title: `Publish ${version} to production?`,
      description: 'Packages and CSS tokens will become available immediately.',
      confirmLabel: 'Publish now',
    });
    if (ok) {
      pushToast({
        tone: 'success',
        title: `Release ${version} published`,
        description: `Deployed to ${targets.join(', ')}.`,
      });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <Stepper
        activeIndex={step}
        onStepClick={setStep}
        steps={[
          { id: 'meta', title: 'Release metadata', description: 'Tag and target channels' },
          { id: 'window', title: 'Window & artifacts', description: 'Schedule and bundles' },
          { id: 'verify', title: 'Security sign-off', description: 'Confirm 6-digit code' },
        ]}
      />

      {step === 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
          <TextField label="Version tag" value={version} onChange={(e) => setVersion(e.target.value)} />
          <Select
            label="Primary registry mirror"
            value={region}
            onChange={setRegion}
            options={[
              { value: 'ap-southeast-1', label: 'Singapore Mirror' },
              { value: 'us-east-1', label: 'US East Mirror' },
              { value: 'eu-central-1', label: 'Frankfurt Mirror' },
            ]}
          />
          <div style={{ gridColumn: '1 / -1' }}>
            <Combobox
              label="Distribution channels"
              value={targets}
              onChange={setTargets}
              options={[
                { value: 'npm', label: 'npm registry' },
                { value: 'cdn', label: 'Global CDN' },
                { value: 'github', label: 'GitHub Packages' },
                { value: 'storybook', label: 'Docs Portal' },
              ]}
            />
          </div>
        </div>
      )}

      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <DatePicker
            label="Rollout window"
            mode="range"
            rangeValue={windowRange}
            onRangeChange={setWindowRange}
          />
          <FileDropzone
            label="Release tarballs or checksums"
            files={files}
            onFilesAdded={(added) =>
              setFiles((prev) => [
                ...prev,
                ...added.map((file, idx) => ({
                  id: `${Date.now()}-${idx}`,
                  file,
                  progress: 100,
                })),
              ])
            }
            onRemoveFile={(id) => setFiles((prev) => prev.filter((f) => f.id !== id))}
          />
        </div>
      )}

      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Alert
            tone="info"
            title="Two-factor approval required"
            description="Enter any 6 digits (supports paste) to verify the publish action."
          />
          <PinInput label="Authenticator code" value={pin} onChange={setPin} />
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--border-hairline)' }}>
        <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
          Back
        </Button>
        {step < 2 ? (
          <Button variant="primary" onClick={() => setStep((s) => Math.min(2, s + 1))}>
            Continue
          </Button>
        ) : (
          <Button
            variant="primary"
            leftIcon={<Rocket size={15} />}
            disabled={pin.length < 6}
            onClick={handlePublish}
          >
            Publish release
          </Button>
        )}
      </div>
    </div>
  );
}

function SettingsRecipe() {
  const [plan, setPlan] = useState<'starter' | 'team' | 'enterprise'>('team');
  const [concurrency, setConcurrency] = useState(60);
  const [auditLogs, setAuditLogs] = useState(true);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 'var(--text-heading)', marginBottom: 4 }}>Workspace configuration</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
            Manage active maintainers, compute allocation, and compliance controls.
          </p>
        </div>
        <AvatarGroup>
          <Avatar name="Minh Pham" />
          <Avatar name="Linh Tran" />
          <Avatar name="Alex Rivera" />
          <Avatar name="Klara Novak" />
        </AvatarGroup>
      </div>

      <RadioGroup
        name="workspace-plan"
        ariaLabel="Subscription tier"
        value={plan}
        onChange={setPlan}
        options={[
          { value: 'starter', label: 'Starter', description: 'Up to 3 maintainers and community support.' },
          { value: 'team', label: 'Team', description: 'Unlimited design tokens, CI previews, and SSO.' },
          { value: 'enterprise', label: 'Enterprise', description: 'Dedicated runners and 90-day audit retention.' },
        ]}
      />

      <Slider
        label="Concurrent build workers"
        value={concurrency}
        onChange={setConcurrency}
        min={10}
        max={100}
        step={10}
        unit="%"
      />

      <Switch
        label="Enforce immutable audit trail"
        description="Retains signed deployment records across all environments."
        checked={auditLogs}
        onChange={setAuditLogs}
      />
    </div>
  );
}

export function RecipesView({
  initialRecipe = 'operations',
  captureOnly = false,
}: {
  initialRecipe?: RecipeId;
  captureOnly?: boolean;
} = {}) {
  const [recipe, setRecipe] = useState<RecipeId>(initialRecipe);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {!captureOnly && (
        <div className="wb-title-block">
          <div>
            <h1 className="wb-h1">Composed Interfaces</h1>
            <p className="wb-summary">
              Complete interactive screens assembled directly from Mosaic UI primitives without custom one-off widgets.
            </p>
          </div>
          <SegmentedControl
            ariaLabel="Interface recipe"
            size="sm"
            value={recipe}
            onChange={setRecipe}
            options={[
              { value: 'operations', label: 'Operations' },
              { value: 'workspace', label: 'IDE Split' },
              { value: 'release', label: 'Release Flow' },
              { value: 'settings', label: 'Settings' },
            ]}
          />
        </div>
      )}

      <div className="wb-recipe-surface">
        {recipe === 'operations' && <OperationsRecipe />}
        {recipe === 'workspace' && <WorkspaceRecipe />}
        {recipe === 'release' && <ReleaseWizardRecipe />}
        {recipe === 'settings' && <SettingsRecipe />}
      </div>
    </div>
  );
}
