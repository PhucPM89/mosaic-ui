import { useState } from 'react';
import {
  ArrowRight,
  Copy,
  Download,
  Mail,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import {
  Accordion,
  Alert,
  Avatar,
  AvatarGroup,
  Banner,
  BarList,
  Blockquote,
  Breadcrumbs,
  Button,
  ButtonGroup,
  Checkbox,
  CodeBlock,
  ColorPicker,
  Combobox,
  CommandPalette,
  ContextMenu,
  CopyButton,
  DataTable,
  DatePicker,
  DescriptionList,
  Dialog,
  DiffViewer,
  Divider,
  DropdownMenu,
  EditableText,
  EmptyState,
  FileDropzone,
  FilterBuilder,
  Grid,
  Heading,
  HoldToConfirmButton,
  HoverCard,
  IconButton,
  Kbd,
  NumberField,
  Pagination,
  PinInput,
  Popover,
  Progress,
  ProgressRing,
  PromptComposer,
  RadioGroup,
  ResizableSplit,
  SearchInput,
  SegmentedControl,
  Select,
  Skeleton,
  Slider,
  Spinner,
  SplitButton,
  Stack,
  StatCard,
  Stepper,
  StreamingMessage,
  Switch,
  Tabs,
  Tag,
  TagInput,
  Text,
  Textarea,
  TextField,
  TimePicker,
  Timeline,
  ToggleButton,
  ToggleGroup,
  ToolCallCard,
  Tooltip,
  TreeView,
  useConfirm,
  useToast,
  type DateRange,
  type FilterRule,
  type TableColumn,
  type UploadedFileItem,
} from '../components/ui';
import type { ComponentSpec } from './types';

function ButtonPlayground() {
  const [variant, setVariant] = useState<'primary' | 'secondary' | 'soft' | 'outline' | 'ghost' | 'destructive' | 'link'>('primary');
  const [size, setSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [loading, setLoading] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [withIcon, setWithIcon] = useState(true);
  const [pinned, setPinned] = useState(true);
  const [formats, setFormats] = useState<string[]>(['bold']);
  const [clicks, setClicks] = useState(0);

  return {
    stage: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <Button
            variant={variant}
            size={size}
            loading={loading}
            disabled={disabled}
            leftIcon={
              withIcon && variant !== 'destructive' ? (
                <Plus size={16} />
              ) : variant === 'destructive' && withIcon ? (
                <Trash2 size={16} />
              ) : undefined
            }
            rightIcon={withIcon && variant === 'primary' ? <ArrowRight size={16} /> : undefined}
            onClick={() => setClicks((c) => c + 1)}
          >
            {variant === 'destructive' ? 'Delete workspace' : 'Publish release'}
          </Button>
          <IconButton
            aria-label="Open settings"
            variant="secondary"
            size={size}
            loading={loading}
            disabled={disabled}
            icon={<Settings size={16} />}
            onClick={() => setClicks((c) => c + 1)}
          />
          <ToggleButton pressed={pinned} onPressedChange={setPinned} size={size}>
            {pinned ? 'Pinned' : 'Pin'}
          </ToggleButton>
          <CopyButton value="npm install mosaic-ui-react" size={size === 'lg' ? 'md' : 'sm'} />
          <SplitButton
            label="Deploy"
            size={size}
            variant="secondary"
            disabled={disabled}
            onPrimaryClick={() => setClicks((c) => c + 1)}
            menuItems={[
              { id: 'staging', label: 'Deploy to staging', onSelect: () => setClicks((c) => c + 1) },
              { id: 'prod', label: 'Deploy to production', onSelect: () => setClicks((c) => c + 1) },
            ]}
          />
          <span className="tabular-nums" style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
            Activated {clicks} {clicks === 1 ? 'time' : 'times'}
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}>
          <ToggleGroup
            ariaLabel="Text formatting"
            value={formats}
            onChange={setFormats}
            options={[
              { value: 'bold', label: 'B', ariaLabel: 'Bold' },
              { value: 'italic', label: 'I', ariaLabel: 'Italic' },
              { value: 'code', label: '</>', ariaLabel: 'Code' },
            ]}
          />
          <HoldToConfirmButton
            label="Hold to purge cache"
            size="sm"
            onConfirm={() => setClicks((c) => c + 1)}
          />
          <ButtonGroup ariaLabel="Document actions">
            <Button variant="secondary" size="sm" leftIcon={<Copy size={14} />}>
              Copy
            </Button>
            <Button variant="secondary" size="sm" leftIcon={<Download size={14} />}>
              Export
            </Button>
          </ButtonGroup>
        </div>
      </div>
    ),
    controls: (
      <>
        <div className="wb-control-group">
          <span className="wb-control-label">Variant</span>
          <Select
            ariaLabel="Button variant"
            value={variant}
            onChange={setVariant}
            options={[
              { value: 'primary', label: 'Primary' },
              { value: 'secondary', label: 'Secondary' },
              { value: 'soft', label: 'Soft' },
              { value: 'outline', label: 'Outline' },
              { value: 'ghost', label: 'Ghost' },
              { value: 'destructive', label: 'Destructive' },
              { value: 'link', label: 'Link' },
            ]}
          />
        </div>
        <div className="wb-control-group">
          <span className="wb-control-label">Size</span>
          <SegmentedControl
            ariaLabel="Button size"
            size="sm"
            value={size}
            onChange={setSize}
            options={[
              { value: 'sm', label: 'Small' },
              { value: 'md', label: 'Medium' },
              { value: 'lg', label: 'Large' },
            ]}
          />
        </div>
        <Switch label="Loading state" checked={loading} onChange={setLoading} />
        <Switch label="Disabled" checked={disabled} onChange={setDisabled} />
        <Switch label="Include icons" checked={withIcon} onChange={setWithIcon} />
      </>
    ),
    code: `import { Button, IconButton, ButtonGroup } from 'mosaic-ui-react';

<Button variant="${variant}" size="${size}"${loading ? ' loading' : ''}${disabled ? ' disabled' : ''}>
  ${variant === 'destructive' ? 'Delete workspace' : 'Publish release'}
</Button>
<IconButton aria-label="Open settings" size="${size}" icon={<Settings size={16} />} />`,
  };
}

function SegmentedAndTabsPlayground() {
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('week');
  const [tab, setTab] = useState<'overview' | 'events' | 'settings'>('overview');
  const [fullWidth, setFullWidth] = useState(false);

  return {
    stage: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, width: '100%' }}>
        <SegmentedControl
          ariaLabel="Reporting interval"
          value={period}
          onChange={setPeriod}
          fullWidth={fullWidth}
          options={[
            { value: 'day', label: 'Daily' },
            { value: 'week', label: 'Weekly' },
            { value: 'month', label: 'Monthly' },
          ]}
        />
        <Tabs
          ariaLabel="Component sections"
          activeId={tab}
          onChange={setTab}
          items={[
            {
              id: 'overview',
              label: 'Overview',
              content: (
                <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                  Showing aggregated activity for the{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{period}</strong> window. Use Left and Right arrow keys to move focus between tabs.
                </p>
              ),
            },
            {
              id: 'events',
              label: 'Recent events',
              content: (
                <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                  14 deployments recorded in the selected {period} interval with zero rollbacks.
                </p>
              ),
            },
            {
              id: 'settings',
              label: 'Retention',
              content: (
                <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                  Logs are retained for 90 days across active environments.
                </p>
              ),
            },
          ]}
        />
      </div>
    ),
    controls: (
      <>
        <div className="wb-control-group">
          <span className="wb-control-label">Active period</span>
          <SegmentedControl
            ariaLabel="Override period"
            size="sm"
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'day', label: 'Daily' },
              { value: 'week', label: 'Weekly' },
              { value: 'month', label: 'Monthly' },
            ]}
          />
        </div>
        <Switch label="Full-width segmented control" checked={fullWidth} onChange={setFullWidth} />
      </>
    ),
    code: `import { SegmentedControl, Tabs } from 'mosaic-ui-react';

<SegmentedControl
  ariaLabel="Reporting interval"
  value="${period}"
  onChange={setPeriod}${fullWidth ? '\n  fullWidth' : ''}
  options={options}
/>`,
  };
}

function DropdownMenuPlayground() {
  const [lastAction, setLastAction] = useState('None');
  const [align, setAlign] = useState<'start' | 'end'>('start');

  return {
    stage: (
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <DropdownMenu
          align={align}
          trigger={(props) => (
            <Button variant="secondary" rightIcon={<MoreHorizontal size={16} />} {...props}>
              Release actions
            </Button>
          )}
          items={[
            {
              id: 'copy',
              label: 'Copy package import',
              icon: <Copy size={15} />,
              shortcut: 'C',
              onSelect: () => setLastAction('Copied import'),
            },
            {
              id: 'download',
              label: 'Download tarball',
              icon: <Download size={15} />,
              shortcut: 'D',
              onSelect: () => setLastAction('Downloaded tarball'),
            },
            {
              id: 'archive',
              label: 'Deprecate version',
              icon: <Trash2 size={15} />,
              tone: 'danger',
              separatorBefore: true,
              onSelect: () => setLastAction('Deprecated version'),
            },
          ]}
        />
        <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
          Last action: <strong style={{ color: 'var(--text-primary)' }}>{lastAction}</strong>
        </span>
      </div>
    ),
    controls: (
      <div className="wb-control-group">
        <span className="wb-control-label">Menu alignment</span>
        <SegmentedControl
          ariaLabel="Menu alignment"
          size="sm"
          value={align}
          onChange={setAlign}
          options={[
            { value: 'start', label: 'Start' },
            { value: 'end', label: 'End' },
          ]}
        />
      </div>
    ),
    code: `import { DropdownMenu, Button } from 'mosaic-ui-react';

<DropdownMenu
  align="${align}"
  trigger={(props) => <Button {...props}>Release actions</Button>}
  items={items}
/>`,
  };
}

function TextFieldPlayground() {
  const [text, setText] = useState('design-tokens-v2');
  const [notes, setNotes] = useState('Verified WCAG AA foreground contrast on light and dark surfaces.');
  const [retries, setRetries] = useState(3);
  const [mode, setMode] = useState<'default' | 'search' | 'error'>('default');
  const [disabled, setDisabled] = useState(false);

  return {
    stage: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, width: '100%', maxWidth: 440 }}>
        <TextField
          label={mode === 'search' ? 'Filter components' : 'Branch name'}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onClear={() => setText('')}
          clearable
          disabled={disabled}
          maxLength={mode === 'search' ? undefined : 32}
          prefix={mode === 'search' ? <Search size={15} /> : <Mail size={15} />}
          placeholder={mode === 'search' ? 'Search by name or prop' : 'Enter branch slug'}
          helperText={mode === 'default' ? 'Lowercase letters, numbers, and hyphens only.' : undefined}
          error={mode === 'error' ? 'This branch name already exists on origin.' : undefined}
        />
        <Textarea
          label="Release summary"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={160}
          disabled={disabled}
        />
        <NumberField
          label="Max retry attempts"
          value={retries}
          onChange={setRetries}
          min={0}
          max={10}
          disabled={disabled}
          helperText="Bounded between 0 and 10 via keyboard or steppers."
        />
      </div>
    ),
    controls: (
      <>
        <div className="wb-control-group">
          <span className="wb-control-label">Field state</span>
          <SegmentedControl
            ariaLabel="Text field state"
            size="sm"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'default', label: 'Default' },
              { value: 'search', label: 'Search' },
              { value: 'error', label: 'Error' },
            ]}
          />
        </div>
        <Switch label="Disabled" checked={disabled} onChange={setDisabled} />
      </>
    ),
    code: `import { TextField, Textarea, NumberField } from 'mosaic-ui-react';

<TextField
  label="${mode === 'search' ? 'Filter components' : 'Branch name'}"
  value={value}
  onChange={(e) => setValue(e.target.value)}
  clearable${disabled ? ' disabled' : ''}
/>
<NumberField label="Max retry attempts" value={${retries}} min={0} max={10} />`,
  };
}

function SelectPlayground() {
  const [region, setRegion] = useState('ap-southeast-1');
  const [searchable, setSearchable] = useState(true);
  const [disabled, setDisabled] = useState(false);

  return {
    stage: (
      <div style={{ width: '100%', maxWidth: 360 }}>
        <Select
          label="Primary deployment region"
          value={region}
          onChange={setRegion}
          searchable={searchable}
          disabled={disabled}
          options={[
            { value: 'ap-southeast-1', label: 'Singapore (ap-southeast-1)', group: 'Asia Pacific' },
            { value: 'ap-northeast-1', label: 'Tokyo (ap-northeast-1)', group: 'Asia Pacific' },
            { value: 'us-east-1', label: 'Virginia (us-east-1)', group: 'Americas & Europe' },
            { value: 'eu-central-1', label: 'Frankfurt (eu-central-1)', group: 'Americas & Europe' },
            { value: 'sa-east-1', label: 'Sao Paulo (maintenance)', group: 'Americas & Europe', disabled: true },
          ]}
        />
      </div>
    ),
    controls: (
      <>
        <Switch label="Searchable filter" checked={searchable} onChange={setSearchable} />
        <Switch label="Disabled" checked={disabled} onChange={setDisabled} />
      </>
    ),
    code: `import { Select } from 'mosaic-ui-react';

<Select
  label="Primary deployment region"
  value="${region}"
  onChange={setRegion}${searchable ? '\n  searchable' : ''}${disabled ? '\n  disabled' : ''}
  options={regions}
/>`,
  };
}

function SelectionControlsPlayground() {
  const [autoSave, setAutoSave] = useState(true);
  const [checks, setChecks] = useState({ tokens: true, a11y: false });
  const [cadence, setCadence] = useState<'instant' | 'daily' | 'weekly'>('daily');

  const allChecked = checks.tokens && checks.a11y;
  const someChecked = (checks.tokens || checks.a11y) && !allChecked;

  return {
    stage: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22, width: '100%', maxWidth: 460 }}>
        <Switch
          label="Save draft automatically"
          description="Stores local edits before you publish changes."
          checked={autoSave}
          onChange={setAutoSave}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Checkbox
            label="Run all release checks"
            checked={allChecked}
            indeterminate={someChecked}
            onChange={(next) => setChecks({ tokens: next, a11y: next })}
          />
          <div style={{ paddingLeft: 28, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Checkbox
              label="Validate color contrast tokens"
              checked={checks.tokens}
              onChange={(next) => setChecks((p) => ({ ...p, tokens: next }))}
            />
            <Checkbox
              label="Verify keyboard focus order"
              checked={checks.a11y}
              onChange={(next) => setChecks((p) => ({ ...p, a11y: next }))}
            />
          </div>
        </div>

        <RadioGroup
          name="digest-cadence"
          ariaLabel="Summary digest cadence"
          value={cadence}
          onChange={setCadence}
          options={[
            {
              value: 'instant',
              label: 'Immediate notifications',
              description: 'Deliver alerts as soon as a build fails.',
            },
            {
              value: 'daily',
              label: 'Daily summary',
              description: 'Single morning digest at 09:00 local time.',
            },
            {
              value: 'weekly',
              label: 'Weekly rollup',
              description: 'Monday summary for quiet monitoring.',
            },
          ]}
        />
      </div>
    ),
    controls: (
      <>
        <Switch label="Auto-save toggle" checked={autoSave} onChange={setAutoSave} />
        <div className="wb-control-group">
          <span className="wb-control-label">Digest option</span>
          <SegmentedControl
            ariaLabel="Digest cadence"
            size="sm"
            value={cadence}
            onChange={setCadence}
            options={[
              { value: 'instant', label: 'Instant' },
              { value: 'daily', label: 'Daily' },
              { value: 'weekly', label: 'Weekly' },
            ]}
          />
        </div>
      </>
    ),
    code: `import { Switch, Checkbox, RadioGroup } from 'mosaic-ui-react';

<Switch label="Save draft automatically" checked={${autoSave}} onChange={setAutoSave} />
<RadioGroup name="digest" ariaLabel="Digest cadence" value="${cadence}" onChange={setCadence} options={options} />`,
  };
}

function SliderPlayground() {
  const [concurrency, setConcurrency] = useState(40);
  const [disabled, setDisabled] = useState(false);

  return {
    stage: (
      <div style={{ width: '100%', maxWidth: 420 }}>
        <Slider
          label="Worker pool allocation"
          value={concurrency}
          onChange={setConcurrency}
          min={0}
          max={100}
          step={5}
          unit="%"
          disabled={disabled}
        />
      </div>
    ),
    controls: (
      <>
        <div className="wb-control-group">
          <span className="wb-control-label">Preset</span>
          <SegmentedControl
            ariaLabel="Slider preset"
            size="sm"
            value={String(concurrency)}
            onChange={(v) => setConcurrency(Number(v))}
            options={[
              { value: '15', label: '15%' },
              { value: '40', label: '40%' },
              { value: '85', label: '85%' },
            ]}
          />
        </div>
        <Switch label="Disabled" checked={disabled} onChange={setDisabled} />
      </>
    ),
    code: `import { Slider } from 'mosaic-ui-react';

<Slider
  label="Worker pool allocation"
  value={${concurrency}}
  onChange={setConcurrency}
  min={0}
  max={100}
  step={5}
  unit="%"${disabled ? '\n  disabled' : ''}
/>`,
  };
}

function DialogPlayground() {
  const [open, setOpen] = useState(false);
  const [variant, setVariant] = useState<'modal' | 'drawer'>('modal');

  return {
    stage: (
      <div>
        <Button onClick={() => setOpen(true)}>
          {variant === 'modal' ? 'Open confirmation dialog' : 'Open inspector drawer'}
        </Button>
        <Dialog
          open={open}
          variant={variant}
          title={variant === 'modal' ? 'Archive component draft' : 'Component tokens'}
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={() => setOpen(false)}>
                Confirm
              </Button>
            </>
          }
        >
          <p style={{ margin: 0 }}>
            {variant === 'modal'
              ? 'Tab focus stays trapped inside this portal dialog and returns to the trigger button when closed.'
              : 'Review foreground contrast and border tokens before promoting this component to stable.'}
          </p>
        </Dialog>
      </div>
    ),
    controls: (
      <div className="wb-control-group">
        <span className="wb-control-label">Presentation</span>
        <SegmentedControl
          ariaLabel="Dialog variant"
          size="sm"
          value={variant}
          onChange={setVariant}
          options={[
            { value: 'modal', label: 'Modal' },
            { value: 'drawer', label: 'Drawer' },
          ]}
        />
      </div>
    ),
    code: `import { Dialog, Button } from 'mosaic-ui-react';

<Dialog
  open={open}
  variant="${variant}"
  title="${variant === 'modal' ? 'Archive component draft' : 'Component tokens'}"
  onClose={() => setOpen(false)}
>
  ...
</Dialog>`,
  };
}

function CommandPalettePlayground() {
  const [open, setOpen] = useState(false);
  const [lastCmd, setLastCmd] = useState('None');

  return {
    stage: (
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <Button onClick={() => setOpen(true)}>Open command palette</Button>
        <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
          Executed: <strong style={{ color: 'var(--text-primary)' }}>{lastCmd}</strong>
        </span>
        <CommandPalette
          open={open}
          onClose={() => setOpen(false)}
          commands={[
            { id: 'new-token', label: 'Create theme token', group: 'Tokens', shortcut: 'T', onSelect: () => setLastCmd('Create theme token') },
            { id: 'run-a11y', label: 'Run accessibility audit', group: 'Verification', shortcut: 'A', onSelect: () => setLastCmd('Run accessibility audit') },
            { id: 'export-css', label: 'Export CSS variables', group: 'Verification', shortcut: 'E', onSelect: () => setLastCmd('Export CSS variables') },
          ]}
        />
      </div>
    ),
    controls: (
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
        Press Ctrl+K / Cmd+K anywhere in the workbench to open global navigation.
      </span>
    ),
    code: `import { CommandPalette } from 'mosaic-ui-react';

<CommandPalette
  open={open}
  onClose={() => setOpen(false)}
  commands={commands}
/>`,
  };
}

function OverlayPlayground() {
  const [notify, setNotify] = useState(true);

  return {
    stage: (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        <Tooltip content="Opens keyboard shortcut reference">
          <Button variant="secondary">Hover or focus for tooltip</Button>
        </Tooltip>

        <Popover
          trigger={(props) => (
            <Button variant="primary" leftIcon={<Settings size={15} />} {...props}>
              Preview options
            </Button>
          )}
        >
          {(close) => (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontWeight: 600 }}>Inspector settings</div>
              <Switch label="Show focus outlines" checked={notify} onChange={setNotify} />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button size="sm" variant="secondary" onClick={close}>
                  Done
                </Button>
              </div>
            </div>
          )}
        </Popover>

        <HoverCard
          trigger={
            <Button variant="ghost" size="sm">
              Hover for profile card
            </Button>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 700 }}>mosaic-ui-react v0.3</div>
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              Zero-runtime CSS token primitives with Portal layering and IME safety.
            </div>
          </div>
        </HoverCard>
      </div>
    ),
    controls: <Switch label="Popover switch state" checked={notify} onChange={setNotify} />,
    code: `import { Tooltip, Popover, Button } from 'mosaic-ui-react';

<Tooltip content="Opens keyboard shortcut reference">
  <Button variant="secondary">Hover or focus</Button>
</Tooltip>`,
  };
}

function FeedbackPlayground() {
  const [tone, setTone] = useState<'info' | 'success' | 'warning' | 'error'>('info');
  const [showAlert, setShowAlert] = useState(true);
  const { pushToast } = useToast();

  const messages = {
    info: {
      title: 'Token update queued',
      description: 'Contrast checks will re-run on the next preview build.',
    },
    success: {
      title: 'Release bundle verified',
      description: 'ESM library bundle and TypeScript declarations built cleanly.',
    },
    warning: {
      title: 'Focus ring contrast is near threshold',
      description: 'Test against both light and dark preview surfaces before shipping.',
    },
    error: {
      title: 'Failed to sync workspace draft',
      description: 'Local browser storage quota was exceeded.',
    },
  };

  return {
    stage: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%' }}>
        <Banner
          tone={tone}
          message={`Banner status: ${messages[tone].title}`}
        />
        {showAlert ? (
          <Alert
            tone={tone}
            title={messages[tone].title}
            description={messages[tone].description}
            onDismiss={() => setShowAlert(false)}
          />
        ) : (
          <Button variant="secondary" onClick={() => setShowAlert(true)}>
            Restore inline alert
          </Button>
        )}
        <div>
          <Button
            variant="primary"
            onClick={() =>
              pushToast({
                tone,
                title: messages[tone].title,
                description: messages[tone].description,
                action: {
                  label: 'Undo',
                  onClick: () => setShowAlert(true),
                },
              })
            }
          >
            Trigger toast with action
          </Button>
        </div>
      </div>
    ),
    controls: (
      <div className="wb-control-group">
        <span className="wb-control-label">Semantic tone</span>
        <SegmentedControl
          ariaLabel="Feedback tone"
          size="sm"
          value={tone}
          onChange={(next) => {
            setTone(next);
            setShowAlert(true);
          }}
          options={[
            { value: 'info', label: 'Info' },
            { value: 'success', label: 'Success' },
            { value: 'warning', label: 'Warning' },
            { value: 'error', label: 'Error' },
          ]}
        />
      </div>
    ),
    code: `import { Alert, useToast } from 'mosaic-ui-react';

<Alert
  tone="${tone}"
  title="${messages[tone].title}"
  description="${messages[tone].description}"
/>`,
  };
}

interface PackageRow {
  id: string;
  name: string;
  sizeKb: number;
  coverage: number;
  status: 'Ready' | 'Review' | 'Blocked';
}

const SAMPLE_ROWS: PackageRow[] = [
  { id: 'btn', name: 'Button', sizeKb: 2.4, coverage: 98, status: 'Ready' },
  { id: 'sel', name: 'Select', sizeKb: 4.8, coverage: 94, status: 'Ready' },
  { id: 'tbl', name: 'DataTable', sizeKb: 6.1, coverage: 89, status: 'Review' },
  { id: 'dlg', name: 'Dialog', sizeKb: 3.7, coverage: 82, status: 'Blocked' },
];

function DataTablePlayground() {
  const [compact, setCompact] = useState(false);
  const [selectable, setSelectable] = useState(true);
  const [loading, setLoading] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set(['btn']));

  const columns: TableColumn<PackageRow>[] = [
    {
      key: 'name',
      header: 'Component',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => <span style={{ fontWeight: 600 }}>{r.name}</span>,
    },
    {
      key: 'size',
      header: 'Bundle (kB)',
      numeric: true,
      sortable: true,
      sortValue: (r) => r.sizeKb,
      render: (r) => r.sizeKb.toFixed(1),
    },
    {
      key: 'coverage',
      header: 'Test coverage',
      numeric: true,
      sortable: true,
      sortValue: (r) => r.coverage,
      render: (r) => `${r.coverage}%`,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => {
        const tone = r.status === 'Ready' ? 'success' : r.status === 'Review' ? 'warning' : 'error';
        return <span className={`ui-status-cell ui-status-cell--${tone}`}>{r.status}</span>;
      },
    },
  ];

  const toggleRow = (key: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleAll = (checked: boolean) => {
    setSelected(checked ? new Set(SAMPLE_ROWS.map((r) => r.id)) : new Set());
  };

  return {
    stage: (
      <div style={{ width: '100%' }}>
        <DataTable
          rows={empty ? [] : SAMPLE_ROWS}
          columns={columns}
          getRowKey={(r) => r.id}
          compact={compact}
          loading={loading}
          selectable={selectable}
          selectedKeys={selected}
          onToggleRow={toggleRow}
          onToggleAll={toggleAll}
        />
      </div>
    ),
    controls: (
      <>
        <Switch label="Compact row density" checked={compact} onChange={setCompact} />
        <Switch label="Row selection" checked={selectable} onChange={setSelectable} />
        <Switch label="Loading state" checked={loading} onChange={setLoading} />
        <Switch label="Empty state" checked={empty} onChange={setEmpty} />
      </>
    ),
    code: `import { DataTable } from 'mosaic-ui-react';

<DataTable
  rows={rows}
  columns={columns}
  getRowKey={(row) => row.id}${compact ? '\n  compact' : ''}${loading ? '\n  loading' : ''}${selectable ? '\n  selectable' : ''}
/>`,
  };
}

function PaginationPlayground() {
  const [page, setPage] = useState(5);
  const [totalPages, setTotalPages] = useState(14);

  return {
    stage: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <Breadcrumbs
          items={[
            { label: 'Mosaic UI', onClick: () => setPage(1) },
            { label: 'Navigation', onClick: () => setPage(1) },
            { label: `Page ${page}` },
          ]}
        />
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </div>
    ),
    controls: (
      <div className="wb-control-group">
        <span className="wb-control-label">Total pages</span>
        <SegmentedControl
          ariaLabel="Total pages"
          size="sm"
          value={String(totalPages)}
          onChange={(v) => {
            const nextTotal = Number(v);
            setTotalPages(nextTotal);
            if (page > nextTotal) setPage(nextTotal);
          }}
          options={[
            { value: '5', label: '5 pages' },
            { value: '14', label: '14 pages' },
            { value: '40', label: '40 pages' },
          ]}
        />
      </div>
    ),
    code: `import { Pagination, Breadcrumbs } from 'mosaic-ui-react';

<Breadcrumbs items={[{ label: 'Mosaic UI' }, { label: 'Page ${page}' }]} />
<Pagination page={${page}} totalPages={${totalPages}} onPageChange={setPage} />`,
  };
}

function AvatarAndTagPlayground() {
  const [tags, setTags] = useState(['Accessible', 'Tree-shakeable', 'Zero CSS-in-JS']);

  return {
    stage: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <AvatarGroup>
            <Avatar name="Minh Pham" size="md" />
            <Avatar name="Linh Tran" size="md" />
            <Avatar name="Alex Rivera" size="md" />
            <Avatar name="Klara Novak" size="md" />
          </AvatarGroup>
          <Avatar name="Broken Image Fallback" src="https://invalid.local/avatar.png" size="lg" />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {tags.map((t) => (
            <Tag
              key={t}
              label={t}
              onRemove={() => setTags((prev) => prev.filter((item) => item !== t))}
            />
          ))}
          {tags.length < 3 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setTags(['Accessible', 'Tree-shakeable', 'Zero CSS-in-JS'])}
            >
              Reset tags
            </Button>
          )}
        </div>
      </div>
    ),
    controls: (
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
        Avatars automatically fall back to initials if an image URL fails to load.
      </span>
    ),
    code: `import { Avatar, AvatarGroup, Tag } from 'mosaic-ui-react';

<AvatarGroup>
  <Avatar name="Minh Pham" />
  <Avatar name="Linh Tran" />
</AvatarGroup>
<Tag label="Accessible" onRemove={handleRemove} />`,
  };
}

function DisclosurePlayground() {
  const [multiple, setMultiple] = useState(false);
  const [progress, setProgress] = useState(72);
  const [loading, setLoading] = useState(false);

  return {
    stage: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, width: '100%' }}>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Spinner size="sm" />
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                Loading metrics...
              </span>
            </div>
            <Skeleton width="45%" height={18} />
            <Skeleton width="100%" height={12} />
            <Skeleton width="82%" height={12} />
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div style={{ flex: 1 }}>
              <Progress label="Accessibility verification" value={progress} />
            </div>
            <ProgressRing value={progress} label="Accessibility ring" />
          </div>
        )}

        <Accordion
          multiple={multiple}
          defaultOpenIds={['keyboard']}
          items={[
            {
              id: 'keyboard',
              title: 'Keyboard navigation and focus order',
              content:
                'Every interactive element is reachable via Tab, supports Arrow/Home/End navigation, and returns focus cleanly on Escape.',
            },
            {
              id: 'contrast',
              title: 'Portal theme inheritance',
              content:
                'Floating layers mount into document.body via Portal and automatically mirror data-surface, data-accent, and data-radius.',
            },
            {
              id: 'motion',
              title: 'Reduced motion compliance',
              content:
                'Animations collapse to minimal duration when prefers-reduced-motion is active.',
            },
          ]}
        />
      </div>
    ),
    controls: (
      <>
        <Switch label="Allow multiple open panels" checked={multiple} onChange={setMultiple} />
        <Switch label="Show spinner and skeleton" checked={loading} onChange={setLoading} />
        <div className="wb-control-group">
          <span className="wb-control-label">Progress value</span>
          <SegmentedControl
            ariaLabel="Progress percentage"
            size="sm"
            value={String(progress)}
            onChange={(v) => setProgress(Number(v))}
            options={[
              { value: '25', label: '25%' },
              { value: '72', label: '72%' },
              { value: '100', label: '100%' },
            ]}
          />
        </div>
      </>
    ),
    code: `import { Accordion, Progress, Spinner, Skeleton } from 'mosaic-ui-react';

<Progress label="Accessibility verification" value={${progress}} />
<Accordion${multiple ? ' multiple' : ''} defaultOpenIds={['keyboard']} items={items} />`,
  };
}

function DatePickerPlayground() {
  const [mode, setMode] = useState<'single' | 'range'>('range');
  const [single, setSingle] = useState<Date | null>(() => new Date());
  const [range, setRange] = useState<DateRange>(() => ({
    start: new Date(),
    end: new Date(Date.now() + 4 * 86400000),
  }));

  return {
    stage: (
      <div style={{ width: '100%', maxWidth: 360 }}>
        <DatePicker
          label={mode === 'single' ? 'Release date' : 'Rollout window'}
          mode={mode}
          value={single}
          onChange={setSingle}
          rangeValue={range}
          onRangeChange={setRange}
        />
      </div>
    ),
    controls: (
      <div className="wb-control-group">
        <span className="wb-control-label">Selection mode</span>
        <SegmentedControl
          ariaLabel="Date picker mode"
          size="sm"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'single', label: 'Single' },
            { value: 'range', label: 'Range' },
          ]}
        />
      </div>
    ),
    code: `import { DatePicker } from 'mosaic-ui-react';

<DatePicker
  label="${mode === 'single' ? 'Release date' : 'Rollout window'}"
  mode="${mode}"
  ${mode === 'single' ? 'value={date}\n  onChange={setDate}' : 'rangeValue={range}\n  onRangeChange={setRange}'}
/>`,
  };
}

function ComboboxPlayground() {
  const [options, setOptions] = useState([
    { value: 'a11y', label: 'Accessibility' },
    { value: 'tokens', label: 'Design Tokens' },
    { value: 'portal', label: 'Portal Positioning' },
    { value: 'forms', label: 'Form Controls' },
  ]);
  const [selected, setSelected] = useState<string[]>(['a11y', 'tokens']);

  return {
    stage: (
      <div style={{ width: '100%', maxWidth: 440 }}>
        <Combobox
          label="Component tags"
          options={options}
          value={selected}
          onChange={setSelected}
          onCreateOption={(label) => {
            const val = label.toLowerCase().replace(/\s+/g, '-');
            setOptions((prev) => [...prev, { value: val, label }]);
            setSelected((prev) => [...prev, val]);
          }}
        />
      </div>
    ),
    controls: (
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
        Type a new tag name and press Enter to create it inline, or press Backspace to remove the last tag.
      </span>
    ),
    code: `import { Combobox } from 'mosaic-ui-react';

<Combobox
  label="Component tags"
  options={options}
  value={selected}
  onChange={setSelected}
  onCreateOption={handleCreate}
/>`,
  };
}

function FileDropzonePlayground() {
  const [files, setFiles] = useState<UploadedFileItem[]>([]);

  return {
    stage: (
      <div style={{ width: '100%', maxWidth: 480 }}>
        <FileDropzone
          label="Release assets"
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
    ),
    controls: (
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
        Validates file size limits and displays tabular-nums file sizes with progress bars.
      </span>
    ),
    code: `import { FileDropzone } from 'mosaic-ui-react';

<FileDropzone
  label="Release assets"
  files={files}
  onFilesAdded={handleAdd}
  onRemoveFile={handleRemove}
/>`,
  };
}

function PinInputPlayground() {
  const [pin, setPin] = useState('482');
  const [masked, setMasked] = useState(false);

  return {
    stage: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <PinInput
          label="Verification code"
          value={pin}
          onChange={setPin}
          masked={masked}
        />
        <span className="tabular-nums" style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
          Current value: {pin || '(empty)'}
        </span>
      </div>
    ),
    controls: <Switch label="Mask characters" checked={masked} onChange={setMasked} />,
    code: `import { PinInput } from 'mosaic-ui-react';

<PinInput label="Verification code" value={pin} onChange={setPin}${masked ? ' masked' : ''} />`,
  };
}

function StepperPlayground() {
  const [step, setStep] = useState(1);

  return {
    stage: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
        <Stepper
          activeIndex={step}
          onStepClick={setStep}
          steps={[
            { id: 'tokens', title: 'Tokens', description: 'Define surfaces' },
            { id: 'build', title: 'Primitives', description: 'Verify keyboard' },
            { id: 'ship', title: 'Publish', description: 'Generate types' },
          ]}
        />
        <div style={{ display: 'flex', gap: 10 }}>
          <Button size="sm" variant="secondary" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
            Previous
          </Button>
          <Button size="sm" disabled={step === 2} onClick={() => setStep((s) => s + 1)}>
            Next step
          </Button>
        </div>
      </div>
    ),
    controls: (
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
        Click completed steps or use the controls to advance through the flow.
      </span>
    ),
    code: `import { Stepper } from 'mosaic-ui-react';

<Stepper activeIndex={${step}} onStepClick={setStep} steps={steps} />`,
  };
}

function TreeSplitPlayground() {
  const [selected, setSelected] = useState('button');

  return {
    stage: (
      <ResizableSplit
        height={240}
        defaultRatio={42}
        left={
          <TreeView
            defaultExpandedIds={['ui']}
            selectedId={selected}
            onSelect={setSelected}
            nodes={[
              {
                id: 'ui',
                label: 'components/ui',
                meta: '3',
                children: [
                  { id: 'button', label: 'Button.tsx', meta: '2.4 kB' },
                  { id: 'dialog', label: 'Dialog.tsx', meta: '1.9 kB' },
                  { id: 'select', label: 'Select.tsx', meta: '5.1 kB' },
                ],
              },
              { id: 'index', label: 'index.ts', meta: '1.1 kB' },
            ]}
          />
        }
        right={
          <div style={{ padding: 16 }}>
            <CodeBlock
              filename={`src/${selected}`}
              code={`// Active selection: ${selected}\nexport * from './${selected}';`}
            />
          </div>
        }
      />
    ),
    controls: (
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
        Drag the vertical divider or focus it and use ArrowLeft / ArrowRight.
      </span>
    ),
    code: `import { ResizableSplit, TreeView } from 'mosaic-ui-react';

<ResizableSplit
  left={<TreeView nodes={nodes} selectedId={selected} onSelect={setSelected} />}
  right={<CodeBlock code={source} />}
/>`,
  };
}

function ContextAndConfirmPlayground() {
  const [status, setStatus] = useState('Right-click the box or trigger confirm()');
  const confirm = useConfirm();

  return {
    stage: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%' }}>
        <ContextMenu
          items={[
            { id: 'copy', label: 'Copy token value', shortcut: 'C', onSelect: () => setStatus('Copied token value') },
            { id: 'dup', label: 'Duplicate layer', shortcut: 'D', onSelect: () => setStatus('Duplicated layer') },
            { id: 'del', label: 'Delete layer', tone: 'danger', separatorBefore: true, onSelect: () => setStatus('Deleted layer') },
          ]}
        >
          <div
            style={{
              padding: 24,
              border: '1px dashed var(--border-strong)',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-surface)',
              textAlign: 'center',
              color: 'var(--text-muted)',
            }}
          >
            Right-click anywhere inside this canvas to open ContextMenu
          </div>
        </ContextMenu>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <Button
            variant="destructive"
            onClick={async () => {
              const ok = await confirm({
                title: 'Delete production token?',
                description: 'This demonstrates the imperative await confirm(...) API.',
                confirmLabel: 'Delete token',
                tone: 'destructive',
              });
              setStatus(ok ? 'Confirmed via Promise' : 'Cancelled via Promise');
            }}
          >
            Test await confirm()
          </Button>
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>{status}</span>
        </div>
      </div>
    ),
    controls: (
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
        useConfirm() eliminates modal boolean boilerplate across forms and tables.
      </span>
    ),
    code: `const confirm = useConfirm();
const ok = await confirm({
  title: 'Delete production token?',
  tone: 'destructive',
});`,
  };
}

function DataVizPlayground() {
  return {
    stage: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          <StatCard
            label="Weekly active builders"
            value="4,820"
            delta="+18.4%"
            trend="up"
            sparkline={[28, 32, 35, 34, 41, 45, 48]}
          />
          <StatCard
            label="Bundle size (gzip)"
            value="11.4 kB"
            delta="-0.8 kB"
            trend="up"
            sparkline={[14.2, 13.8, 13.1, 12.6, 12.0, 11.4]}
          />
        </div>
        <BarList
          items={[
            { id: 'btn', label: 'Button & Group', value: 98, formattedValue: '98%' },
            { id: 'tbl', label: 'DataTable', value: 92, formattedValue: '92%' },
            { id: 'dlg', label: 'Dialog & Portal', value: 95, formattedValue: '95%' },
          ]}
        />
        <DescriptionList
          items={[
            { label: 'Bundle target', value: 'ESM + CSS tokens' },
            { label: 'Automated tests', value: 'Vitest + Testing Library' },
          ]}
        />
        <Timeline
          entries={[
            { id: 'a', title: 'Published mosaic-ui-react@0.3.0', timestamp: 'Just now', tone: 'success', description: 'Added DatePicker, Combobox, Dropzone, and SplitPane.' },
            { id: 'b', title: 'Verified WCAG AA contrast', timestamp: '14m ago', tone: 'accent' },
          ]}
        />
      </div>
    ),
    controls: (
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
        StatCard renders crisp inline SVG area sparklines using active accent tokens.
      </span>
    ),
    code: `import { StatCard, Timeline } from 'mosaic-ui-react';

<StatCard label="Weekly active builders" value="4,820" delta="+18.4%" trend="up" sparkline={[28, 35, 48]} />`,
  };
}

function ExtraInputsPlayground() {
  const [search, setSearch] = useState('');
  const [title, setTitle] = useState('Design System v0.3');
  const [color, setColor] = useState('#1d4ed8');
  const [tags, setTags] = useState(['react', 'typescript']);
  const [time, setTime] = useState('14:30');

  return {
    stage: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, width: '100%', maxWidth: 460 }}>
        <SearchInput value={search} onChange={setSearch} shortcutHint="Ctrl K" />
        <EditableText value={title} onSave={setTitle} />
        <TimePicker label="Scheduled deploy time" value={time} onChange={setTime} />
        <ColorPicker label="Brand accent" value={color} onChange={setColor} />
        <TagInput label="Keywords" value={tags} onChange={setTags} />
      </div>
    ),
    controls: (
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
        Includes SearchInput, EditableText (click to rename), TimePicker, ColorPicker, and TagInput.
      </span>
    ),
    code: `import { SearchInput, EditableText, TimePicker, ColorPicker, TagInput } from 'mosaic-ui-react';

<EditableText value={title} onSave={setTitle} />
<TimePicker label="Scheduled deploy time" value="${time}" onChange={setTime} />
<ColorPicker label="Brand accent" value="${color}" onChange={setColor} />`,
  };
}

function LayoutTypographyPlayground() {
  return {
    stage: (
      <Stack gap={16}>
        <Stack direction="horizontal" justify="space-between" wrap>
          <Heading level={2}>Workspace specification</Heading>
          <Stack direction="horizontal" gap={8}>
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </Stack>
        </Stack>
        <Text tone="muted">Consistent vertical rhythm with Stack, Grid, Divider, Kbd, Blockquote, and EmptyState.</Text>
        <Divider label="Summary" />
        <Grid columns={2} gap={12}>
          <Blockquote cite="Design System Principle">
            Zero-runtime CSS tokens keep bundle sizes predictable across themes.
          </Blockquote>
          <EmptyState
            title="No archived tokens"
            description="Retired tokens appear here after deprecation."
          />
        </Grid>
      </Stack>
    ),
    controls: (
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
        Structural primitives eliminate one-off inline spacing styles.
      </span>
    ),
    code: `import { Stack, Grid, Divider, EmptyState, Heading, Kbd, Blockquote } from 'mosaic-ui-react';

<Stack gap={16}>
  <Heading level={2}>Workspace specification</Heading>
  <Divider label="Summary" />
  <EmptyState title="No archived tokens" />
</Stack>`,
  };
}

function ProductivityPlayground() {
  const [rules, setRules] = useState<FilterRule[]>([
    { id: '1', field: 'status', operator: 'is', value: 'Approved' },
  ]);
  const [prompt, setPrompt] = useState('');
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [toolStatus, setToolStatus] = useState<'queued' | 'completed' | 'failed'>('queued');

  return {
    stage: (
      <Stack gap={18}>
        <FilterBuilder
          fields={['status', 'group', 'coverage']}
          rules={rules}
          onChange={setRules}
        />
        <ToolCallCard
          toolName="run_a11y_audit"
          status={toolStatus}
          durationMs={toolStatus === 'completed' ? 412 : undefined}
          argsJson={`{ "target": "Button, DatePicker, DataTable" }`}
          outputText={toolStatus === 'completed' ? '0 WCAG AA violations found' : undefined}
          requiresApproval
          onApprove={() => setToolStatus('completed')}
          onReject={() => setToolStatus('failed')}
        />
        <StreamingMessage
          role="assistant"
          reasoning="Checked WAI-ARIA combobox activedescendant and CSV BOM escaping."
          content="All P0 accessibility and security gates passed across the updated primitives."
          citations={[{ label: 'DatePicker.tsx' }, { label: 'DataTable.tsx' }]}
        />
        <DiffViewer
          filename="src/styles/tokens.css"
          viewMode="split"
          lines={[
            { type: 'context', lineNumber: 18, content: '  --border-hairline: #dce1ea;' },
            { type: 'remove', lineNumber: 19, content: '  --accent: #2563eb;' },
            { type: 'add', lineNumber: 19, content: '  --accent: #1d4ed8;' },
          ]}
        />
        <PromptComposer
          value={prompt}
          onChange={setPrompt}
          onSubmit={(val) => {
            setSubmitted(val);
            setPrompt('');
          }}
        />
        {submitted && (
          <Text tone="accent" size="sm">
            Sent: {submitted}
          </Text>
        )}
      </Stack>
    ),
    controls: (
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
        Includes FilterBuilder, ToolCallCard (Approve/Reject), StreamingMessage, Split DiffViewer, and PromptComposer.
      </span>
    ),
    code: `import { FilterBuilder, ToolCallCard, StreamingMessage, DiffViewer, PromptComposer } from 'mosaic-ui-react';

<ToolCallCard toolName="run_a11y_audit" status="queued" requiresApproval onApprove={approve} />
<StreamingMessage role="assistant" reasoning="..." content="..." />`,
  };
}

export const COMPONENT_CATALOG: readonly ComponentSpec[] = [
  {
    id: 'button',
    name: 'Button & Group',
    group: 'Actions',
    summary: 'Triggers actions with Button, required-label IconButton, and connected ButtonGroup.',
    criteria: [
      'Distinct visual hierarchy across primary, secondary, ghost, and destructive variants',
      'IconButton enforces aria-label at the TypeScript level',
      'Focus ring remains clearly visible across all theme accents',
    ],
    propsDoc: [
      { prop: 'variant', type: "'primary' | 'secondary' | 'ghost' | 'destructive'", defaultVal: "'primary'", description: 'Visual emphasis level for the action.' },
      { prop: 'size', type: "'sm' | 'md' | 'lg'", defaultVal: "'md'", description: 'Control height and horizontal padding.' },
      { prop: 'loading', type: 'boolean', defaultVal: 'false', description: 'Disables interaction and renders an inline spinner.' },
      { prop: 'ref', type: 'Ref<HTMLButtonElement>', defaultVal: 'undefined', description: 'Forwards DOM reference to the underlying button.' },
    ],
    renderPlayground: ButtonPlayground,
  },
  {
    id: 'segmented-tabs',
    name: 'Segmented & Tabs',
    group: 'Actions',
    summary: 'Switches views and mode selections using connected controls and keyboard arrow navigation.',
    criteria: [
      'Arrow keys move selection cleanly without scrolling the page',
      'Active tab underline and segmented indicator remain legible at all widths',
      'Tab panels link properly with aria-controls and aria-labelledby',
    ],
    propsDoc: [
      { prop: 'options / items', type: 'SegmentedOption[] | TabItem[]', defaultVal: 'required', description: 'Choices or panels rendered by the control.' },
      { prop: 'value / activeId', type: 'T', defaultVal: 'required', description: 'Currently selected option or tab key.' },
      { prop: 'fullWidth', type: 'boolean', defaultVal: 'false', description: 'Stretches segmented items evenly across the container.' },
    ],
    renderPlayground: SegmentedAndTabsPlayground,
  },
  {
    id: 'dropdown-menu',
    name: 'DropdownMenu',
    group: 'Actions',
    summary: 'Portal-mounted action menu with keyboard focus management, shortcuts, and separators.',
    criteria: [
      'Renders via Portal so overflow:hidden parents never clip the menu',
      'ArrowUp/Down/Home/End navigate items and Escape restores trigger focus',
      'Destructive items stand out semantically without harsh neon tints',
    ],
    propsDoc: [
      { prop: 'items', type: 'MenuItem[]', defaultVal: 'required', description: 'Menu entries with optional icon, shortcut, tone, and separator.' },
      { prop: 'align', type: "'start' | 'end'", defaultVal: "'start'", description: 'Horizontal alignment relative to the trigger button.' },
    ],
    renderPlayground: DropdownMenuPlayground,
  },
  {
    id: 'text-field',
    name: 'Text, Area & Number',
    group: 'Inputs',
    summary: 'Captures text, multi-line notes, and bounded numeric values with accessible validation.',
    criteria: [
      'Label, hint, and error text connect via id and aria-describedby',
      'NumberField steppers clamp at min/max and disable boundary buttons',
      'Character counters use tabular-nums to avoid jitter while typing',
    ],
    propsDoc: [
      { prop: 'label', type: 'string', defaultVal: 'required', description: 'Accessible label positioned above the field.' },
      { prop: 'clearable', type: 'boolean', defaultVal: 'false', description: 'Shows a clear action button on TextField.' },
      { prop: 'min / max / step', type: 'number', defaultVal: '0 / Inf / 1', description: 'Numeric bounds and increment step for NumberField.' },
    ],
    renderPlayground: TextFieldPlayground,
  },
  {
    id: 'select',
    name: 'Select',
    group: 'Inputs',
    summary: 'Portal-mounted single-choice listbox with grouped options, inline search, and keyboard nav.',
    criteria: [
      'Portal positioning prevents clipping inside overflow:hidden containers',
      'Supports both controlled value and uncontrolled defaultValue',
      'ArrowUp, ArrowDown, Enter, and Escape operate the listbox cleanly',
    ],
    propsDoc: [
      { prop: 'options', type: 'SelectOption[]', defaultVal: 'required', description: 'Options with optional group header and disabled flag.' },
      { prop: 'value / defaultValue', type: 'T', defaultVal: "''", description: 'Controlled or initial uncontrolled selection.' },
      { prop: 'searchable', type: 'boolean', defaultVal: 'false', description: 'Adds an inline filter input inside the listbox.' },
    ],
    renderPlayground: SelectPlayground,
  },
  {
    id: 'selection-controls',
    name: 'Selection Controls',
    group: 'Inputs',
    summary: 'Provides switch toggles, tri-state checkboxes, and radio options for structured choices.',
    criteria: [
      'Indeterminate checkbox state syncs accurately with child checkboxes',
      'Switch uses role="switch" and communicates state clearly without color alone',
      'Radio options remain comfortable to click across the entire label area',
    ],
    propsDoc: [
      { prop: 'checked', type: 'boolean', defaultVal: 'required', description: 'Controlled boolean state for Checkbox and Switch.' },
      { prop: 'indeterminate', type: 'boolean', defaultVal: 'false', description: 'Renders mixed state on parent checkboxes.' },
      { prop: 'options', type: 'RadioOption[]', defaultVal: 'required', description: 'Choices rendered inside RadioGroup.' },
    ],
    renderPlayground: SelectionControlsPlayground,
  },
  {
    id: 'slider',
    name: 'Slider',
    group: 'Inputs',
    summary: 'Adjusts bounded numeric ranges using pointer drag or keyboard arrow/Page/Home/End keys.',
    criteria: [
      'Thumb implements role="slider" with aria-valuemin/max/now',
      'Pointer capture keeps dragging smooth outside the track bounds',
      'Supports controlled and uncontrolled usage via useControllableState',
    ],
    propsDoc: [
      { prop: 'value / defaultValue', type: 'number', defaultVal: '50', description: 'Controlled or initial slider value.' },
      { prop: 'min / max / step', type: 'number', defaultVal: '0 / 100 / 1', description: 'Bounds and snap increment.' },
      { prop: 'unit', type: 'string', defaultVal: "''", description: 'Optional unit suffix next to the value readout.' },
    ],
    renderPlayground: SliderPlayground,
  },
  {
    id: 'dialog',
    name: 'Dialog & Drawer',
    group: 'Overlays',
    summary: 'Portal-mounted modal and drawer with active focus trap, scroll lock, and Escape restore.',
    criteria: [
      'Tab and Shift+Tab cycle strictly inside the open modal or drawer',
      'Body scroll is locked while open and restored on close',
      'Escape or backdrop click closes and restores focus to the trigger',
    ],
    propsDoc: [
      { prop: 'open', type: 'boolean', defaultVal: 'required', description: 'Controls dialog visibility.' },
      { prop: 'variant', type: "'modal' | 'drawer'", defaultVal: "'modal'", description: 'Centered dialog or right-aligned drawer sheet.' },
      { prop: 'footer', type: 'ReactNode', defaultVal: 'undefined', description: 'Action bar rendered at the bottom of the dialog.' },
    ],
    renderPlayground: DialogPlayground,
  },
  {
    id: 'command-palette',
    name: 'CommandPalette',
    group: 'Overlays',
    summary: 'Grouped command launcher with live query filtering, focus trap, and keyboard execution.',
    criteria: [
      'Input receives focus immediately when opened',
      'ArrowUp/Down and Enter execute highlighted commands without mouse use',
      'Inherits active surface, accent, and radius tokens inside Portal',
    ],
    propsDoc: [
      { prop: 'open', type: 'boolean', defaultVal: 'required', description: 'Controls modal visibility.' },
      { prop: 'commands', type: 'CommandEntry[]', defaultVal: 'required', description: 'Grouped list of executable commands.' },
    ],
    renderPlayground: CommandPalettePlayground,
  },
  {
    id: 'overlay',
    name: 'Tooltip & Popover',
    group: 'Overlays',
    summary: 'Portal-positioned hover tooltips and interactive popovers that auto-flip near viewport edges.',
    criteria: [
      'Tooltip supports hover delay and immediate keyboard focus reveal',
      'Popover closes on Escape or outside click without trapping scroll',
      'Collision-aware placement prevents viewport clipping',
    ],
    propsDoc: [
      { prop: 'content', type: 'string', defaultVal: 'required', description: 'Plain text message displayed inside Tooltip.' },
      { prop: 'delayMs', type: 'number', defaultVal: '180', description: 'Hover delay before showing Tooltip.' },
      { prop: 'trigger', type: '(props) => ReactNode', defaultVal: 'required', description: 'Render prop binding click and ARIA attributes.' },
    ],
    renderPlayground: OverlayPlayground,
  },
  {
    id: 'feedback',
    name: 'Alert & Toast',
    group: 'Feedback',
    summary: 'Inline status banners and hover-pausing toast queue with optional undo action buttons.',
    criteria: [
      'Icons and border tint distinguish tones without relying solely on color',
      'Toasts pause auto-dismiss while hovered and support inline action buttons',
      'Error alerts use role="alert" while status updates use polite live regions',
    ],
    propsDoc: [
      { prop: 'tone', type: "'info' | 'success' | 'warning' | 'error'", defaultVal: "'info'", description: 'Semantic severity level.' },
      { prop: 'action', type: 'ToastAction', defaultVal: 'undefined', description: 'Optional interactive button inside a toast notification.' },
    ],
    renderPlayground: FeedbackPlayground,
  },
  {
    id: 'data-table',
    name: 'DataTable',
    group: 'Data',
    summary: 'Sortable data table with row selection, loading skeletons, empty state, and density toggle.',
    criteria: [
      'Numeric columns align right with tabular-nums formatting',
      'Loading and empty states preserve table header alignment',
      'Horizontal scroll wrapper prevents page overflow on mobile widths',
    ],
    propsDoc: [
      { prop: 'columns', type: 'TableColumn<T>[]', defaultVal: 'required', description: 'Column definitions with optional sort and numeric alignment.' },
      { prop: 'loading', type: 'boolean', defaultVal: 'false', description: 'Replaces body rows with accessible skeleton loaders.' },
      { prop: 'emptyText', type: 'string', defaultVal: "'No records...'", description: 'Message rendered when rows array is empty.' },
    ],
    renderPlayground: DataTablePlayground,
  },
  {
    id: 'pagination',
    name: 'Pagination & Breadcrumbs',
    group: 'Data',
    summary: 'Navigates multi-page datasets with smart ellipsis ranges and semantic breadcrumb trails.',
    criteria: [
      'Current page button uses aria-current="page" and tabular-nums',
      'Large page counts condense cleanly with ellipsis instead of overflowing',
      'Breadcrumbs mark the active trail item with aria-current="page"',
    ],
    propsDoc: [
      { prop: 'page / totalPages', type: 'number', defaultVal: 'required', description: 'Active 1-indexed page and total page count.' },
      { prop: 'siblingCount', type: 'number', defaultVal: '1', description: 'Number of adjacent page buttons around the active page.' },
    ],
    renderPlayground: PaginationPlayground,
  },
  {
    id: 'avatar-tag',
    name: 'Avatar & Tag',
    group: 'Data',
    summary: 'Displays user initials with automatic image fallback, overlapping groups, and removable tags.',
    criteria: [
      'Broken or missing image URLs seamlessly fall back to two-letter initials',
      'Removable tags expose descriptive aria-label on the dismiss button',
    ],
    propsDoc: [
      { prop: 'name', type: 'string', defaultVal: 'required', description: 'Full name used for alt text and initials fallback.' },
      { prop: 'onRemove', type: '() => void', defaultVal: 'undefined', description: 'Renders a remove button when provided on Tag.' },
    ],
    renderPlayground: AvatarAndTagPlayground,
  },
  {
    id: 'disclosure',
    name: 'Accordion & Progress',
    group: 'Data',
    summary: 'Smooth grid-row disclosure panels alongside progress bars, spinners, and skeletons.',
    criteria: [
      'Accordion headers support ArrowUp/ArrowDown/Home/End keyboard navigation',
      'Grid-row transition animates smoothly without hardcoded max-height limits',
      'Progress and Spinner expose semantic ARIA roles',
    ],
    propsDoc: [
      { prop: 'multiple', type: 'boolean', defaultVal: 'false', description: 'Allows more than one accordion item open at once.' },
      { prop: 'value', type: 'number', defaultVal: 'required', description: 'Current progress value between 0 and max.' },
    ],
    renderPlayground: DisclosurePlayground,
  },
  {
    id: 'date-picker',
    name: 'DatePicker & Calendar',
    group: 'Inputs',
    summary: 'Zero-dependency accessible calendar supporting single date and hover-preview date ranges.',
    criteria: [
      'Renders via Portal and clears cleanly with keyboard or mouse',
      'Range mode highlights intermediate days cleanly during hover preview',
      'Day numbers align crisply using tabular-nums',
    ],
    propsDoc: [
      { prop: 'mode', type: "'single' | 'range'", defaultVal: "'single'", description: 'Switches between single date and start/end range picking.' },
      { prop: 'minDate / maxDate', type: 'Date', defaultVal: 'undefined', description: 'Bounds selectable dates.' },
    ],
    renderPlayground: DatePickerPlayground,
  },
  {
    id: 'combobox',
    name: 'Combobox (Multi-tag)',
    group: 'Inputs',
    summary: 'Multi-select searchable tag input supporting inline option creation and Backspace removal.',
    criteria: [
      'Backspace removes the trailing tag when the search input is empty',
      'onCreateOption lets users add missing tags directly from the keyboard',
    ],
    propsDoc: [
      { prop: 'value / defaultValue', type: 'string[]', defaultVal: '[]', description: 'Selected option values.' },
      { prop: 'onCreateOption', type: '(label: string) => void', defaultVal: 'undefined', description: 'Enables inline creation when query has no exact match.' },
    ],
    renderPlayground: ComboboxPlayground,
  },
  {
    id: 'file-dropzone',
    name: 'FileDropzone',
    group: 'Inputs',
    summary: 'Drag-and-drop file uploader with size validation, keyboard activation, and progress rows.',
    criteria: [
      'Drag-over highlights border and surface clearly',
      'Oversized files report a clear inline error without adding invalid items',
    ],
    propsDoc: [
      { prop: 'maxSizeBytes', type: 'number', defaultVal: '10 MB', description: 'Maximum permitted size per file.' },
      { prop: 'files', type: 'UploadedFileItem[]', defaultVal: 'required', description: 'List of tracked files with progress.' },
    ],
    renderPlayground: FileDropzonePlayground,
  },
  {
    id: 'pin-input',
    name: 'PinInput (OTP)',
    group: 'Inputs',
    summary: 'Verification code input with auto-advance, full-code paste distribution, and Backspace step-back.',
    criteria: [
      'Pasting a 6-character code populates all cells in one action',
      'ArrowLeft/ArrowRight and Backspace move focus naturally between cells',
    ],
    propsDoc: [
      { prop: 'length', type: 'number', defaultVal: '6', description: 'Number of character cells.' },
      { prop: 'masked', type: 'boolean', defaultVal: 'false', description: 'Hides entered characters using password inputs.' },
    ],
    renderPlayground: PinInputPlayground,
  },
  {
    id: 'stepper',
    name: 'Stepper',
    group: 'Actions',
    summary: 'Multi-step workflow indicator with completed checkmarks and clickable previous steps.',
    criteria: [
      'Active step marks aria-current="step" and completed steps show check icons',
      'Labels wrap gracefully on compact screens without clipping',
    ],
    propsDoc: [
      { prop: 'steps', type: 'StepItem[]', defaultVal: 'required', description: 'Ordered list of workflow steps.' },
      { prop: 'activeIndex', type: 'number', defaultVal: 'required', description: 'Zero-based active step index.' },
    ],
    renderPlayground: StepperPlayground,
  },
  {
    id: 'tree-split',
    name: 'TreeView & SplitPane',
    group: 'Data',
    summary: 'Keyboard-navigable hierarchical tree paired with pointer and arrow-key resizable panes.',
    criteria: [
      'TreeView supports ArrowUp/Down/Left/Right expand/collapse navigation',
      'Split handle implements role="separator" with keyboard resize support',
    ],
    propsDoc: [
      { prop: 'nodes', type: 'TreeNode[]', defaultVal: 'required', description: 'Nested hierarchy rendered by TreeView.' },
      { prop: 'defaultRatio', type: 'number', defaultVal: '34', description: 'Initial left pane width percentage.' },
    ],
    renderPlayground: TreeSplitPlayground,
  },
  {
    id: 'context-confirm',
    name: 'ContextMenu & Confirm',
    group: 'Overlays',
    summary: 'Right-click cursor Portal menu paired with promise-based await confirm(...) dialogs.',
    criteria: [
      'ContextMenu clamps coordinates inside viewport edges',
      'useConfirm resolves boolean Promises cleanly without state boilerplate',
    ],
    propsDoc: [
      { prop: 'items', type: 'MenuItem[]', defaultVal: 'required', description: 'Context menu entries.' },
      { prop: 'confirm(options)', type: 'Promise<boolean>', defaultVal: 'hook', description: 'Imperative confirmation hook from ConfirmProvider.' },
    ],
    renderPlayground: ContextAndConfirmPlayground,
  },
  {
    id: 'data-viz',
    name: 'StatCard & Timeline',
    group: 'Data',
    summary: 'KPI metric cards with SVG area sparklines and vertical event timelines.',
    criteria: [
      'Numeric readouts and deltas use tabular-nums alignment',
      'Sparkline SVG inherits active theme accent automatically',
    ],
    propsDoc: [
      { prop: 'sparkline', type: 'number[]', defaultVal: 'undefined', description: 'Numeric series rendered as an SVG area sparkline.' },
      { prop: 'entries', type: 'TimelineEntry[]', defaultVal: 'required', description: 'Chronological events rendered by Timeline.' },
    ],
    renderPlayground: DataVizPlayground,
  },
  {
    id: 'extra-inputs',
    name: 'Time, Color & Tags',
    group: 'Inputs',
    summary: 'TimePicker, ColorPicker, SearchInput, EditableText, and freeform TagInput controls.',
    criteria: [
      'EditableText commits on Enter and reverts cleanly on Escape',
      'TimePicker renders in Portal and closes via Escape without closing parent modals',
    ],
    propsDoc: [
      { prop: 'minuteStep', type: 'number', defaultVal: '15', description: 'Minute interval in TimePicker.' },
      { prop: 'swatches', type: 'string[]', defaultVal: '6 presets', description: 'Quick hex swatches in ColorPicker.' },
    ],
    renderPlayground: ExtraInputsPlayground,
  },
  {
    id: 'layout-typography',
    name: 'Layout & Typography',
    group: 'Data',
    summary: 'Stack, Grid, Divider, EmptyState, Heading, Text, Kbd, and Blockquote foundations.',
    criteria: [
      'Stack and Grid preserve responsive wrapping on mobile screens',
      'EmptyState provides clear guidance when a dataset is empty',
    ],
    propsDoc: [
      { prop: 'direction / gap', type: "'vertical' | 'horizontal'", defaultVal: "'vertical' / 12", description: 'Flex axis and spacing in Stack.' },
      { prop: 'minItemWidth', type: 'number', defaultVal: '220', description: 'Responsive auto-fit column width in Grid.' },
    ],
    renderPlayground: LayoutTypographyPlayground,
  },
  {
    id: 'productivity-ai',
    name: 'Filter, Diff & Prompt',
    group: 'Data',
    summary: 'Structured FilterBuilder pills, DiffViewer code lines, and IME-safe PromptComposer.',
    criteria: [
      'FilterBuilder supports adding and removing structured rules via keyboard',
      'PromptComposer sends on Enter and inserts newline on Shift+Enter',
    ],
    propsDoc: [
      { prop: 'fields / rules', type: 'string[] / FilterRule[]', defaultVal: 'required', description: 'Queryable fields and active filter rules.' },
      { prop: 'lines', type: 'DiffLine[]', defaultVal: 'required', description: 'Unified diff lines with add/remove/context states.' },
    ],
    renderPlayground: ProductivityPlayground,
  },
];
