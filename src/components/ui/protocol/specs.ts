import type { PROTOCOL_COMPONENTS } from './schema';

export type { ProtocolPropRule } from './constraints';

export interface ProtocolComponentSpec {
  type: (typeof PROTOCOL_COMPONENTS)[number];
  plugin: 'core' | 'data' | 'form' | 'agent';
  acceptsText: boolean;
  acceptsChildren: boolean;
  props: Record<string, string>;
  actionHint?: string;
}

export const PROTOCOL_COMPONENT_SPECS: readonly ProtocolComponentSpec[] = [
  { type: 'Stack', plugin: 'core', acceptsText: false, acceptsChildren: true, props: { direction: '"vertical" | "horizontal"', gap: 'number (px)', wrap: 'boolean' } },
  { type: 'Grid', plugin: 'core', acceptsText: false, acceptsChildren: true, props: { columns: 'number | string', minItemWidth: 'number', gap: 'number' } },
  { type: 'Divider', plugin: 'core', acceptsText: false, acceptsChildren: false, props: { orientation: '"horizontal" | "vertical"', label: 'string' } },
  { type: 'EmptyState', plugin: 'core', acceptsText: true, acceptsChildren: false, props: { title: 'string (or node.text)', description: 'string' } },
  { type: 'Heading', plugin: 'core', acceptsText: true, acceptsChildren: true, props: { level: '1 | 2 | 3' } },
  { type: 'Text', plugin: 'core', acceptsText: true, acceptsChildren: true, props: { tone: '"primary" | "muted" | "accent" | "danger"', size: '"sm" | "body" | "heading"', tabular: 'boolean' } },
  { type: 'Kbd', plugin: 'core', acceptsText: true, acceptsChildren: true, props: {} },
  { type: 'Blockquote', plugin: 'core', acceptsText: true, acceptsChildren: true, props: { cite: 'string' } },
  { type: 'Button', plugin: 'core', acceptsText: true, acceptsChildren: false, props: { variant: '"primary"|"secondary"|"soft"|"outline"|"ghost"|"destructive"|"link"', size: '"sm"|"md"|"lg"', type: '"button"|"submit"|"reset"', disabled: 'boolean', loading: 'boolean', label: 'string (fallback when node.text omitted)' }, actionHint: 'Emits node.action.name (default "click") unless type="submit"|"reset" inside Form.' },
  { type: 'CopyButton', plugin: 'core', acceptsText: true, acceptsChildren: false, props: { value: 'string (or node.text)', label: 'string', size: '"sm"|"md"|"lg"' } },
  { type: 'Alert', plugin: 'core', acceptsText: true, acceptsChildren: false, props: { tone: '"info"|"success"|"warning"|"error"', title: 'string (or node.text)', description: 'string' } },
  { type: 'Banner', plugin: 'core', acceptsText: true, acceptsChildren: false, props: { tone: '"info"|"success"|"warning"|"error"', message: 'string (or node.text)' } },
  { type: 'Progress', plugin: 'core', acceptsText: false, acceptsChildren: false, props: { label: 'string', value: 'number (0..100)' } },
  { type: 'Skeleton', plugin: 'core', acceptsText: false, acceptsChildren: false, props: { height: 'number' } },
  { type: 'Tag', plugin: 'core', acceptsText: true, acceptsChildren: false, props: { label: 'string (or node.text)' }, actionHint: 'If node.action set, shows remove trigger emitting node.action.name.' },
  { type: 'StatCard', plugin: 'core', acceptsText: false, acceptsChildren: false, props: { label: 'string', value: 'string', delta: 'string', trend: '"up"|"down"|"neutral"', sparkline: 'number[]' } },
  { type: 'CodeBlock', plugin: 'data', acceptsText: true, acceptsChildren: false, props: { code: 'string (or node.text)', filename: 'string' } },
  { type: 'Timeline', plugin: 'data', acceptsText: false, acceptsChildren: false, props: { entries: '{ id, title, time, detail?, tone? }[]' } },
  { type: 'BarList', plugin: 'data', acceptsText: false, acceptsChildren: false, props: { items: '{ id, label, value: number, formattedValue? }[]' } },
  { type: 'DataTable', plugin: 'data', acceptsText: false, acceptsChildren: false, props: { rowKey: 'string', columns: '{ key, header, numeric?, sortable?, format?: "text"|"number"|"code"|"status" }[]', rows: 'Record<string, unknown>[]', searchable: 'boolean', compact: 'boolean', stickyFirstColumn: 'boolean', pageSize: 'number', virtualized: 'boolean' } },
  { type: 'Tabs', plugin: 'data', acceptsText: false, acceptsChildren: false, props: { ariaLabel: 'string', activeId: 'string', items: '{ id, label, disabled?, content?, child?: MosaicUiNode }[]' }, actionHint: 'Emits action="tab_change" with payload.activeId.' },
  { type: 'Accordion', plugin: 'data', acceptsText: false, acceptsChildren: false, props: { multiple: 'boolean', defaultOpenIds: 'string[]', items: '{ id, title, content?, child?: MosaicUiNode }[]' } },
  { type: 'Form', plugin: 'form', acceptsText: false, acceptsChildren: true, props: { ariaLabel: 'string', gap: 'number', errorTitle: 'string' }, actionHint: 'Validates descendant named inputs and emits node.action.name (default "form_submit") with payload.values on valid submit.' },
  { type: 'Field', plugin: 'form', acceptsText: false, acceptsChildren: true, props: { label: 'string', htmlFor: 'string', description: 'string', error: 'string', required: 'boolean', disabled: 'boolean' } },
  { type: 'Fieldset', plugin: 'form', acceptsText: true, acceptsChildren: true, props: { legend: 'string (or node.text)', description: 'string' } },
  { type: 'FormErrorSummary', plugin: 'form', acceptsText: false, acceptsChildren: false, props: { title: 'string', errors: '{ fieldId?, label?, message }[]' } },
  { type: 'TextField', plugin: 'form', acceptsText: false, acceptsChildren: false, props: { id: 'string', name: 'string', label: 'string', placeholder: 'string', helperText: 'string', error: 'string', required: 'boolean', disabled: 'boolean', type: '"text"|"email"|"password"|"url"|"search"|"tel"', clearable: 'boolean', minLength: 'number', maxLength: 'number', pattern: 'string (ReDoS-checked)', value: 'string', defaultValue: 'string' } },
  { type: 'Textarea', plugin: 'form', acceptsText: false, acceptsChildren: false, props: { id: 'string', name: 'string', label: 'string', placeholder: 'string', helperText: 'string', error: 'string', required: 'boolean', disabled: 'boolean', rows: 'number', minLength: 'number', maxLength: 'number', autoResize: 'boolean', value: 'string', defaultValue: 'string' } },
  { type: 'NumberField', plugin: 'form', acceptsText: false, acceptsChildren: false, props: { id: 'string', name: 'string', label: 'string', helperText: 'string', error: 'string', required: 'boolean', disabled: 'boolean', min: 'number', max: 'number', step: 'number', value: 'number', defaultValue: 'number' } },
  { type: 'Select', plugin: 'form', acceptsText: false, acceptsChildren: false, props: { id: 'string', name: 'string', label: 'string', ariaLabel: 'string', placeholder: 'string', searchable: 'boolean', disabled: 'boolean', required: 'boolean', error: 'string', options: '{ value, label, group?, disabled? }[]', value: 'string', defaultValue: 'string' } },
  { type: 'Checkbox', plugin: 'form', acceptsText: true, acceptsChildren: false, props: { name: 'string', label: 'string (or node.text)', description: 'string', disabled: 'boolean', required: 'boolean', checked: 'boolean', defaultChecked: 'boolean' } },
  { type: 'Switch', plugin: 'form', acceptsText: true, acceptsChildren: false, props: { name: 'string', label: 'string (or node.text)', description: 'string', disabled: 'boolean', required: 'boolean', checked: 'boolean', defaultChecked: 'boolean' } },
  { type: 'StreamingMessage', plugin: 'agent', acceptsText: true, acceptsChildren: false, props: { role: '"user"|"assistant"', content: 'string (or node.text)', streaming: 'boolean', reasoning: 'string', citations: '{ label, href? }[]', markdown: 'boolean' } },
  { type: 'ToolCallCard', plugin: 'agent', acceptsText: false, acceptsChildren: false, props: { toolName: 'string', status: '"queued"|"running"|"completed"|"failed"|"success"|"error"', durationMs: 'number', argsJson: 'string', outputText: 'string', requiresApproval: 'boolean' }, actionHint: 'Emits approve/reject decisions when requiresApproval=true.' },
  { type: 'DiffViewer', plugin: 'agent', acceptsText: false, acceptsChildren: false, props: { filename: 'string', viewMode: '"unified"|"split"', lines: '{ type: "context"|"add"|"del", lineNumber: number, content: string }[]' } },
];
