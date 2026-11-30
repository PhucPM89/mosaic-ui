export type KnobControl = 'select' | 'boolean' | 'text' | 'number' | 'json';

export interface PropKnobMeta {
  name: string;
  control: KnobControl;
  options?: string[];
  defaultValue: unknown;
}

export interface ExportedComponentMeta {
  name: string;
  knobs: PropKnobMeta[];
  acceptsChildren: boolean;
  controlledPairs?: Array<{ valueProp: string; handlerProp: string }>;
}

export interface SmartFixtureSpec {
  defaultProps: Record<string, unknown>;
  defaultChildren?: string;
  controlledPairs?: Array<{ valueProp: string; handlerProp: string }>;
  iconProps?: string[];
  nodeProps?: Record<string, string>;
}

/**
 * Pure JSON-serializable sample fixtures for complex / required props across mosaic-ui-react
 * and generic consumer component conventions (`options`, `items`, `rows`, `columns`, `nodes`, etc.).
 */
export const COMPONENT_FIXTURE_PRESETS: Record<string, SmartFixtureSpec> = {
  Button: { defaultChildren: 'Publish release', defaultProps: { variant: 'primary', size: 'md' } },
  IconButton: { defaultProps: { 'aria-label': 'Settings', variant: 'secondary', size: 'md' }, iconProps: ['icon'] },
  ToggleButton: {
    defaultChildren: 'Pinned',
    defaultProps: { pressed: true, size: 'md' },
    controlledPairs: [{ valueProp: 'pressed', handlerProp: 'onPressedChange' }],
  },
  ToggleGroup: {
    defaultProps: {
      ariaLabel: 'Formatting',
      options: [
        { value: 'bold', label: 'Bold' },
        { value: 'italic', label: 'Italic' },
        { value: 'code', label: 'Code' },
      ],
      value: ['bold'],
      size: 'md',
    },
    controlledPairs: [{ valueProp: 'value', handlerProp: 'onChange' }],
  },
  SplitButton: {
    defaultProps: {
      label: 'Deploy',
      variant: 'primary',
      size: 'md',
      menuItems: [
        { id: 'staging', label: 'Deploy to staging' },
        { id: 'prod', label: 'Deploy to production' },
      ],
    },
  },
  CopyButton: { defaultProps: { value: 'npx mosaic-ui add Button', size: 'sm' } },
  HoldToConfirmButton: { defaultProps: { label: 'Hold to purge cache', holdDurationMs: 800 } },
  FileTriggerButton: { defaultProps: { label: 'Choose file', accept: '.png,.svg' } },
  ButtonGroup: { defaultChildren: 'Group slot', defaultProps: {} },
  SegmentedControl: {
    defaultProps: {
      ariaLabel: 'Interval',
      options: [
        { value: 'day', label: 'Daily' },
        { value: 'week', label: 'Weekly' },
        { value: 'month', label: 'Monthly' },
      ],
      value: 'week',
      size: 'md',
    },
    controlledPairs: [{ valueProp: 'value', handlerProp: 'onChange' }],
  },
  Tabs: {
    defaultProps: {
      ariaLabel: 'Workspace tabs',
      activeId: 'overview',
      items: [
        { id: 'overview', label: 'Overview', content: 'Overview tab panel content.' },
        { id: 'tokens', label: 'Tokens', content: 'Semantic CSS tokens panel.' },
      ],
    },
    controlledPairs: [{ valueProp: 'activeId', handlerProp: 'onChange' }],
  },
  DropdownMenu: {
    defaultProps: {
      triggerLabel: 'Actions',
      items: [
        { id: 'edit', label: 'Edit component' },
        { id: 'duplicate', label: 'Duplicate' },
      ],
    },
  },
  ContextMenu: {
    defaultChildren: 'Right-click this area',
    defaultProps: {
      items: [
        { id: 'inspect', label: 'Inspect tokens' },
        { id: 'copy', label: 'Copy JSX' },
      ],
    },
  },
  TextField: {
    defaultProps: { label: 'Project name', placeholder: 'mosaic-ui', defaultValue: 'mosaic-ui', clearable: true },
  },
  Textarea: {
    defaultProps: { label: 'Release notes', placeholder: 'Describe changes...', rows: 3 },
  },
  NumberField: {
    defaultProps: { label: 'Concurrency', defaultValue: 4, min: 1, max: 16, step: 1 },
  },
  Select: {
    defaultProps: {
      label: 'Region',
      options: [
        { value: 'sg', label: 'Singapore' },
        { value: 'jp', label: 'Tokyo' },
        { value: 'us', label: 'Virginia' },
      ],
      defaultValue: 'sg',
    },
  },
  Combobox: {
    defaultProps: {
      label: 'Tags',
      options: [
        { value: 'a11y', label: 'Accessibility' },
        { value: 'tokens', label: 'Design Tokens' },
        { value: 'rsc', label: 'React Server Components' },
      ],
      defaultValue: ['a11y'],
    },
  },
  Checkbox: {
    defaultProps: { label: 'Enforce WCAG AA contrast', checked: true },
    controlledPairs: [{ valueProp: 'checked', handlerProp: 'onChange' }],
  },
  Switch: {
    defaultProps: { label: 'Perceptual OKLCH derivation', checked: true },
    controlledPairs: [{ valueProp: 'checked', handlerProp: 'onChange' }],
  },
  RadioGroup: {
    defaultProps: {
      name: 'release-channel',
      ariaLabel: 'Release channel',
      value: 'stable',
      options: [
        { value: 'stable', label: 'Stable' },
        { value: 'canary', label: 'Canary' },
      ],
    },
    controlledPairs: [{ valueProp: 'value', handlerProp: 'onChange' }],
  },
  Slider: {
    defaultProps: { label: 'Rollout percentage', defaultValue: 50, min: 0, max: 100, unit: '%' },
  },
  Dialog: {
    defaultChildren: 'Dialog body content rendered inside a focus-trapped Portal.',
    defaultProps: { open: false, title: 'Confirm release', variant: 'modal' },
    controlledPairs: [{ valueProp: 'open', handlerProp: 'onClose' }],
  },
  CommandPalette: {
    defaultProps: {
      open: false,
      commands: [
        { id: 'btn', label: 'Inspect Button', group: 'Components' },
        { id: 'tok', label: 'Open Token Studio', group: 'Tools' },
      ],
    },
    controlledPairs: [{ valueProp: 'open', handlerProp: 'onClose' }],
  },
  Tooltip: { defaultChildren: 'Hover for tooltip', defaultProps: { content: 'Accessible keyboard + hover tooltip' } },
  Popover: { defaultProps: {} },
  HoverCard: { defaultChildren: 'HoverCard content', defaultProps: {}, nodeProps: { trigger: 'Hover author' } },
  Alert: { defaultProps: { tone: 'info', title: 'Tokens synchronized', description: 'Zero hardcoded hex literals detected.' } },
  Banner: { defaultProps: { tone: 'success', message: 'All 49 unit and browser WCAG checks passed.' } },
  DataTable: {
    defaultProps: {
      rows: [
        { id: '1', name: 'Edge Gateway', status: 'Healthy', latency: 18 },
        { id: '2', name: 'Billing Ledger', status: 'Degraded', latency: 49 },
      ],
      searchable: true,
      columnToggle: true,
    },
  },
  Pagination: {
    defaultProps: { page: 2, totalPages: 8 },
    controlledPairs: [{ valueProp: 'page', handlerProp: 'onPageChange' }],
  },
  Breadcrumbs: {
    defaultProps: {
      items: [
        { label: 'Workspace', href: '#' },
        { label: 'Components', href: '#' },
        { label: 'Button' },
      ],
    },
  },
  Avatar: { defaultProps: { name: 'Minh Pham', size: 'md', status: 'online' } },
  AvatarGroup: {
    defaultProps: {
      items: [
        { name: 'Minh Pham' },
        { name: 'Lan Nguyen' },
        { name: 'Alex Chen' },
      ],
      max: 3,
    },
  },
  Tag: { defaultProps: { label: 'v2.1.0', tone: 'accent' } },
  Accordion: {
    defaultProps: {
      items: [
        { id: 'a1', title: 'Zero-runtime CSS layers', content: 'Styles live in @layer mosaic.components.' },
        { id: 'a2', title: 'Dual distribution', content: 'Install via NPM or copy via mosaic-ui CLI.' },
      ],
    },
  },
  Progress: { defaultProps: { label: 'Bundle budget', value: 64 } },
  ProgressRing: { defaultProps: { label: 'Score', value: 92 } },
  Spinner: { defaultProps: { label: 'Loading preview', size: 'md' } },
  Skeleton: { defaultProps: { width: 220, height: 18 } },
  Calendar: { defaultProps: { mode: 'single' } },
  DatePicker: { defaultProps: { label: 'Launch date' } },
  TimePicker: { defaultProps: { label: 'Deploy window', defaultValue: '09:30', format: '24h' } },
  FileDropzone: {
    defaultProps: { label: 'Upload assets', accept: '.png,.svg', files: [] },
  },
  PinInput: { defaultProps: { label: 'Verification code', length: 6 } },
  Field: {
    defaultChildren: 'Field control',
    defaultProps: { label: 'Workspace slug', description: 'Lowercase letters and hyphens', required: true },
  },
  Fieldset: {
    defaultChildren: 'Grouped form fields',
    defaultProps: { legend: 'Deployment settings', description: 'Configure target regions' },
  },
  FormErrorSummary: {
    defaultProps: {
      errors: [
        { fieldId: 'email', label: 'Email', message: 'Enter a valid work email address' },
        { fieldId: 'region', label: 'Region', message: 'Choose a primary deployment region' },
      ],
    },
  },
  Stepper: {
    defaultProps: {
      activeIndex: 1,
      steps: [
        { id: 's1', title: 'Audit', description: 'Run WCAG & token checks' },
        { id: 's2', title: 'Build', description: 'Generate ESM & CSS layers' },
        { id: 's3', title: 'Publish', description: 'Push release tag' },
      ],
    },
  },
  TreeView: {
    defaultProps: {
      ariaLabel: 'Repository explorer',
      nodes: [
        {
          id: 'src',
          label: 'src',
          children: [
            { id: 'btn', label: 'Button.tsx' },
            { id: 'tok', label: 'tokens.css' },
          ],
        },
      ],
    },
  },
  ResizableSplit: {
    defaultProps: { initialLeftPercent: 45 },
    nodeProps: { left: 'Left pane', right: 'Right pane' },
  },
  StatCard: {
    defaultProps: { label: 'P95 Latency', value: '24 ms', delta: '-4 ms', positive: true, sparkline: [32, 29, 27, 25, 24] },
  },
  Timeline: {
    defaultProps: {
      entries: [
        { id: 't1', title: 'v2.1.0 verified', timestamp: '2m ago', tone: 'success', description: 'All 79 component mounts passed.' },
        { id: 't2', title: 'Tokens updated', timestamp: '14m ago', tone: 'accent' },
      ],
    },
  },
  CodeBlock: { defaultProps: { filename: 'App.tsx', code: "import { Button } from 'mosaic-ui-react';\n\nexport const Demo = () => <Button>Ship</Button>;" } },
  DescriptionList: {
    defaultProps: {
      items: [
        { label: 'License', value: 'Apache-2.0' },
        { label: 'React Peer', value: '18 / 19' },
      ],
    },
  },
  BarList: {
    defaultProps: {
      items: [
        { id: 'b1', label: 'mosaic-ui.js (gzip)', value: 20 },
        { id: 'b2', label: 'styles.css (gzip)', value: 8 },
      ],
    },
  },
  SearchInput: { defaultProps: { label: 'Search primitives', placeholder: 'Type keyword...', shortcutHint: 'Ctrl K' } },
  EditableText: { defaultProps: { ariaLabel: 'Workspace title', defaultValue: 'Mosaic Design System' } },
  ColorPicker: { defaultProps: { label: 'Brand accent', defaultValue: '#1d4ed8' } },
  TagInput: { defaultProps: { label: 'Keywords', defaultValue: ['react', 'a11y'] } },
  Stack: { defaultChildren: 'Stacked content', defaultProps: { gap: 12 } },
  Grid: { defaultChildren: 'Grid cell', defaultProps: { columns: 2, gap: 12 } },
  Divider: { defaultProps: { label: 'Section' } },
  EmptyState: { defaultProps: { title: 'No open incidents', description: 'All services are operating normally.' } },
  ScrollArea: { defaultChildren: 'Scrollable region content', defaultProps: { maxHeight: 160 } },
  Heading: { defaultChildren: 'Architectural Heading', defaultProps: { level: 2 } },
  Text: { defaultChildren: 'Token-driven body typography.', defaultProps: { tone: 'primary' } },
  Kbd: { defaultChildren: 'Ctrl+Shift+M', defaultProps: {} },
  Blockquote: { defaultChildren: 'Zero hardcoded colors in UI stylesheets.', defaultProps: { cite: 'AGENTS.md' } },
  FilterBuilder: {
    defaultProps: {
      fields: ['status', 'region', 'latency'],
      rules: [{ id: 'r1', field: 'status', operator: 'is', value: 'Healthy' }],
    },
    controlledPairs: [{ valueProp: 'rules', handlerProp: 'onChange' }],
  },
  DiffViewer: {
    defaultProps: {
      filename: 'tokens.css',
      viewMode: 'split',
      lines: [
        { type: 'remove', lineNumber: 91, content: '--accent: #3b82f6;' },
        { type: 'add', lineNumber: 91, content: '--accent: #2563eb;' },
      ],
    },
  },
  PromptComposer: {
    defaultProps: { value: 'Audit Button.tsx for WCAG AA compliance' },
    controlledPairs: [{ valueProp: 'value', handlerProp: 'onChange' }],
  },
  StreamingMessage: {
    defaultProps: {
      role: 'assistant',
      reasoning: 'Checked @layer isolation and contrast tokens.',
      content: '## Audit passed\n- Verified `tokens.css` contrast\n```tsx\n<Button variant="primary">Deploy</Button>\n```',
      citations: [{ label: 'tokens.css' }],
    },
  },
  ToolCallCard: {
    defaultProps: {
      toolName: 'verify_arch',
      status: 'queued',
      requiresApproval: true,
      argsJson: '{"strict": true}',
    },
  },
  Slot: { defaultChildren: 'Slotted child', defaultProps: {} },
  Portal: { defaultChildren: 'Portaled content', defaultProps: {} },
  TooltipProvider: { defaultChildren: 'TooltipProvider root', defaultProps: {} },
  ToastProvider: { defaultChildren: 'ToastProvider root', defaultProps: {} },
  ConfirmProvider: { defaultChildren: 'ConfirmProvider root', defaultProps: {} },
  MosaicI18nProvider: { defaultChildren: 'MosaicI18nProvider root', defaultProps: { locale: 'vi' } },
};

/**
 * Hydrates a safe, non-crashing React props object for ANY component (both built-in
 * mosaic-ui-react primitives AND arbitrary consumer components using common React prop names).
 */
export function buildSafeRuntimeProps(
  componentName: string,
  knobs: readonly PropKnobMeta[],
  knobValues: Record<string, unknown>,
  helpers: {
    createElement: (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]) => unknown;
    iconElement: unknown;
    onUpdateValue: (propName: string, nextVal: unknown) => void;
  },
): { props: Record<string, unknown>; children?: unknown } {
  const preset = COMPONENT_FIXTURE_PRESETS[componentName];
  const props: Record<string, unknown> = {
    ...(preset?.defaultProps ? structuredClone(preset.defaultProps) : {}),
  };

  for (const knob of knobs) {
    if (knob.name in knobValues) {
      props[knob.name] = knobValues[knob.name];
    } else if (!(knob.name in props)) {
      props[knob.name] = knob.defaultValue;
    }
  }

  // Synthesize function/node props that cannot live inside plain JSON
  if (componentName === 'DataTable') {
    props.getRowKey = (r: { id?: string }) => String(r?.id ?? '0');
    props.columns = [
      { key: 'name', header: 'Service', sortable: true, sortValue: (r: { name: string }) => r.name, render: (r: { name: string }) => r.name },
      { key: 'status', header: 'Status', render: (r: { status: string }) => r.status },
      { key: 'latency', header: 'Latency (ms)', numeric: true, render: (r: { latency: number }) => `${r.latency} ms` },
    ];
  }

  if (componentName === 'Popover') {
    props.trigger = (triggerProps: Record<string, unknown>) =>
      helpers.createElement('button', { type: 'button', className: 'ui-btn ui-btn--secondary ui-btn--sm', ...triggerProps }, 'Toggle popover');
    return {
      props,
      children: () => helpers.createElement('div', { style: { padding: 4 } }, 'Live Popover content'),
    };
  }

  if (componentName === 'DropdownMenu') {
    props.trigger = (triggerProps: Record<string, unknown>) =>
      helpers.createElement('button', { type: 'button', className: 'ui-btn ui-btn--secondary ui-btn--sm', ...triggerProps }, 'Actions');
  }

  if (componentName === 'Tooltip') {
    return {
      props,
      children: helpers.createElement(
        'button',
        { type: 'button', className: 'ui-btn ui-btn--secondary ui-btn--sm' },
        String(knobValues.__children ?? preset?.defaultChildren ?? 'Hover target'),
      ),
    };
  }

  if (componentName === 'Slot') {
    return {
      props,
      children: helpers.createElement('span', { className: 'ui-btn ui-btn--primary ui-btn--md' }, String(knobValues.__children ?? 'Slotted element')),
    };
  }

  if (preset?.iconProps) {
    for (const iconKey of preset.iconProps) {
      props[iconKey] = helpers.iconElement;
    }
  }

  if (preset?.nodeProps) {
    for (const [key, label] of Object.entries(preset.nodeProps)) {
      props[key] = helpers.createElement('div', { style: { padding: 12 } }, label);
    }
  }

  const COMPONENT_HANDLERS: Record<string, string[]> = {
    SplitButton: ['onPrimaryClick'],
    HoldToConfirmButton: ['onConfirm'],
    FileTriggerButton: ['onFilesSelected'],
    FileDropzone: ['onFilesAdded', 'onRemoveFile'],
    ToolCallCard: ['onApprove', 'onReject'],
    PromptComposer: ['onSubmit'],
    EditableText: ['onSave'],
  };

  for (const fnProp of COMPONENT_HANDLERS[componentName] ?? []) {
    if (typeof props[fnProp] !== 'function') {
      props[fnProp] = () => {};
    }
  }

  // Ensure menu items / commands have clickable onSelect callbacks
  for (const listKey of ['items', 'menuItems', 'commands']) {
    if (Array.isArray(props[listKey])) {
      props[listKey] = (props[listKey] as Array<Record<string, unknown>>).map((entry) =>
        entry && typeof entry === 'object' && !('onSelect' in entry)
          ? { ...entry, onSelect: () => {} }
          : entry,
      );
    }
  }

  // Bind controlled pairs to live knob state
  if (preset?.controlledPairs) {
    for (const { valueProp, handlerProp } of preset.controlledPairs) {
      if (handlerProp === 'onClose') {
        props[handlerProp] = () => helpers.onUpdateValue(valueProp, false);
      } else {
        props[handlerProp] = (nextVal: unknown) => helpers.onUpdateValue(valueProp, nextVal);
      }
    }
  } else if (typeof props.onChange !== 'function') {
    props.onChange = () => {};
  }

  const children =
    knobValues.__children !== undefined
      ? knobValues.__children
      : preset?.defaultChildren !== undefined
      ? preset.defaultChildren
      : undefined;

  return { props, children };
}
