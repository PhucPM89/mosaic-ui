import type { PROTOCOL_COMPONENTS } from './schema';

export type ProtocolPropRule =
  | { type: 'string'; enum?: readonly string[] }
  | { type: 'number'; minimum?: number; maximum?: number }
  | { type: 'boolean' }
  | { type: 'array'; itemType?: 'object' | 'string' | 'number' }
  | { type: 'string | number' };

export const PROTOCOL_PROP_CONSTRAINTS: Record<
  (typeof PROTOCOL_COMPONENTS)[number],
  Record<string, ProtocolPropRule>
> = {
  Stack: {
    direction: { type: 'string', enum: ['vertical', 'horizontal'] },
    gap: { type: 'string | number' },
    wrap: { type: 'boolean' },
  },
  Grid: {
    columns: { type: 'string | number' },
    minItemWidth: { type: 'number', minimum: 0 },
    gap: { type: 'string | number' },
  },
  Divider: {
    orientation: { type: 'string', enum: ['horizontal', 'vertical'] },
    label: { type: 'string' },
  },
  EmptyState: {
    title: { type: 'string' },
    description: { type: 'string' },
  },
  Heading: {
    level: { type: 'number', minimum: 1, maximum: 3 },
  },
  Text: {
    tone: { type: 'string', enum: ['primary', 'muted', 'accent', 'danger'] },
    size: { type: 'string', enum: ['sm', 'body', 'heading'] },
    tabular: { type: 'boolean' },
  },
  Kbd: {},
  Blockquote: {
    cite: { type: 'string' },
  },
  Button: {
    variant: {
      type: 'string',
      enum: ['primary', 'secondary', 'soft', 'outline', 'ghost', 'destructive', 'link'],
    },
    size: { type: 'string', enum: ['sm', 'md', 'lg'] },
    type: { type: 'string', enum: ['button', 'submit', 'reset'] },
    disabled: { type: 'boolean' },
    loading: { type: 'boolean' },
    label: { type: 'string' },
  },
  CopyButton: {
    value: { type: 'string' },
    label: { type: 'string' },
    size: { type: 'string', enum: ['sm', 'md', 'lg'] },
  },
  Alert: {
    tone: { type: 'string', enum: ['info', 'success', 'warning', 'error'] },
    title: { type: 'string' },
    description: { type: 'string' },
  },
  Banner: {
    tone: { type: 'string', enum: ['info', 'success', 'warning', 'error'] },
    message: { type: 'string' },
  },
  Progress: {
    label: { type: 'string' },
    value: { type: 'number', minimum: 0, maximum: 100 },
  },
  Skeleton: {
    height: { type: 'number', minimum: 0 },
  },
  Tag: {
    label: { type: 'string' },
  },
  StatCard: {
    label: { type: 'string' },
    value: { type: 'string | number' },
    delta: { type: 'string' },
    trend: { type: 'string', enum: ['up', 'down', 'neutral'] },
    sparkline: { type: 'array', itemType: 'number' },
  },
  CodeBlock: {
    code: { type: 'string' },
    filename: { type: 'string' },
  },
  Timeline: {
    entries: { type: 'array', itemType: 'object' },
  },
  BarList: {
    items: { type: 'array', itemType: 'object' },
  },
  DataTable: {
    rowKey: { type: 'string' },
    columns: { type: 'array', itemType: 'object' },
    rows: { type: 'array', itemType: 'object' },
    searchable: { type: 'boolean' },
    compact: { type: 'boolean' },
    stickyFirstColumn: { type: 'boolean' },
    pageSize: { type: 'number', minimum: 1 },
    virtualized: { type: 'boolean' },
  },
  Tabs: {
    ariaLabel: { type: 'string' },
    activeId: { type: 'string' },
    items: { type: 'array', itemType: 'object' },
  },
  Accordion: {
    multiple: { type: 'boolean' },
    defaultOpenIds: { type: 'array', itemType: 'string' },
    items: { type: 'array', itemType: 'object' },
  },
  Form: {
    ariaLabel: { type: 'string' },
    gap: { type: 'number', minimum: 0 },
    errorTitle: { type: 'string' },
  },
  Field: {
    label: { type: 'string' },
    htmlFor: { type: 'string' },
    description: { type: 'string' },
    error: { type: 'string' },
    required: { type: 'boolean' },
    disabled: { type: 'boolean' },
  },
  Fieldset: {
    legend: { type: 'string' },
    description: { type: 'string' },
  },
  FormErrorSummary: {
    title: { type: 'string' },
    errors: { type: 'array', itemType: 'object' },
  },
  TextField: {
    id: { type: 'string' },
    name: { type: 'string' },
    bind: { type: 'string' },
    label: { type: 'string' },
    placeholder: { type: 'string' },
    helperText: { type: 'string' },
    error: { type: 'string' },
    required: { type: 'boolean' },
    disabled: { type: 'boolean' },
    type: { type: 'string', enum: ['text', 'email', 'password', 'url', 'search', 'tel'] },
    clearable: { type: 'boolean' },
    minLength: { type: 'number', minimum: 0 },
    maxLength: { type: 'number', minimum: 0 },
    pattern: { type: 'string' },
    value: { type: 'string' },
    defaultValue: { type: 'string' },
  },
  Textarea: {
    id: { type: 'string' },
    name: { type: 'string' },
    bind: { type: 'string' },
    label: { type: 'string' },
    placeholder: { type: 'string' },
    helperText: { type: 'string' },
    error: { type: 'string' },
    required: { type: 'boolean' },
    disabled: { type: 'boolean' },
    rows: { type: 'number', minimum: 1 },
    minLength: { type: 'number', minimum: 0 },
    maxLength: { type: 'number', minimum: 0 },
    autoResize: { type: 'boolean' },
    value: { type: 'string' },
    defaultValue: { type: 'string' },
  },
  NumberField: {
    id: { type: 'string' },
    name: { type: 'string' },
    bind: { type: 'string' },
    label: { type: 'string' },
    helperText: { type: 'string' },
    error: { type: 'string' },
    required: { type: 'boolean' },
    disabled: { type: 'boolean' },
    min: { type: 'number' },
    max: { type: 'number' },
    step: { type: 'number', minimum: 0 },
    value: { type: 'number' },
    defaultValue: { type: 'number' },
  },
  Select: {
    id: { type: 'string' },
    name: { type: 'string' },
    bind: { type: 'string' },
    label: { type: 'string' },
    ariaLabel: { type: 'string' },
    placeholder: { type: 'string' },
    searchable: { type: 'boolean' },
    disabled: { type: 'boolean' },
    required: { type: 'boolean' },
    error: { type: 'string' },
    options: { type: 'array', itemType: 'object' },
    value: { type: 'string' },
    defaultValue: { type: 'string' },
  },
  Checkbox: {
    id: { type: 'string' },
    name: { type: 'string' },
    bind: { type: 'string' },
    label: { type: 'string' },
    description: { type: 'string' },
    disabled: { type: 'boolean' },
    required: { type: 'boolean' },
    checked: { type: 'boolean' },
    defaultChecked: { type: 'boolean' },
  },
  Switch: {
    id: { type: 'string' },
    name: { type: 'string' },
    bind: { type: 'string' },
    label: { type: 'string' },
    description: { type: 'string' },
    disabled: { type: 'boolean' },
    required: { type: 'boolean' },
    checked: { type: 'boolean' },
    defaultChecked: { type: 'boolean' },
  },
  StreamingMessage: {
    role: { type: 'string', enum: ['user', 'assistant'] },
    content: { type: 'string' },
    streaming: { type: 'boolean' },
    reasoning: { type: 'string' },
    citations: { type: 'array', itemType: 'object' },
    markdown: { type: 'boolean' },
  },
  ToolCallCard: {
    toolName: { type: 'string' },
    status: {
      type: 'string',
      enum: ['queued', 'running', 'completed', 'failed', 'success', 'error'],
    },
    durationMs: { type: 'number', minimum: 0 },
    argsJson: { type: 'string' },
    outputText: { type: 'string' },
    requiresApproval: { type: 'boolean' },
  },
  DiffViewer: {
    filename: { type: 'string' },
    viewMode: { type: 'string', enum: ['unified', 'split'] },
    lines: { type: 'array', itemType: 'object' },
  },
};
