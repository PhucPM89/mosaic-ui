'use client';
import {
  Component,
  createContext,
  useContext,
  useMemo,
  useState,
  type ErrorInfo,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Button, CopyButton, type ButtonProps } from '../Button';
import { Alert, Banner, type FeedbackTone } from '../Feedback';
import { Accordion, Progress, Skeleton } from '../Disclosure';
import { Tag } from '../Avatar';
import { DataTable, type TableColumn } from '../DataTable';
import { Tabs } from '../Tabs';
import { Field, Fieldset, FormErrorSummary, type FormErrorItem } from '../Form';
import { NumberField, TextField, Textarea } from '../TextField';
import { Select, type SelectOption } from '../Select';
import { Checkbox, Switch } from '../SelectionControls';
import {
  CodeBlock,
  StatCard,
  Timeline,
  type TimelineEntry,
} from '../DataVisualization';
import { Divider, EmptyState, Grid, Stack } from '../Layout';
import { Blockquote, Heading, Kbd, Text } from '../Typography';
import { DiffViewer, type DiffLine } from '../Productivity';
import {
  StreamingMessage,
  ToolCallCard,
  type CitationItem,
  type ToolCallStatus,
} from '../AgentUI';
import {
  parseStreamingUiJson,
  validateUiProtocol,
  type MosaicActionEvent,
  type MosaicUiNode,
} from './schema';

export interface MosaicRendererProps {
  node?: MosaicUiNode | null;
  partialJson?: string;
  streaming?: boolean;
  onAction?: (event: MosaicActionEvent) => void;
  maxDepth?: number;
  maxNodes?: number;
}

interface ProtocolTabItemSpec {
  id: string;
  label: string;
  disabled?: boolean;
  content?: string;
  child?: MosaicUiNode;
}

interface ProtocolDataColumnSpec {
  key: string;
  header: string;
  numeric?: boolean;
  sortable?: boolean;
  format?: 'text' | 'number' | 'code' | 'status';
}

interface ProtocolFieldRule {
  name: string;
  label: string;
  fieldId: string;
  kind: 'text' | 'number' | 'boolean';
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  defaultValue: unknown;
}

interface ProtocolFormContextValue {
  values: Record<string, unknown>;
  errors: Record<string, string>;
  setFieldValue: (name: string, value: unknown) => void;
}

const ProtocolFormContext = createContext<ProtocolFormContextValue | null>(null);

function collectFormSpecs(root: MosaicUiNode): ProtocolFieldRule[] {
  const rules: ProtocolFieldRule[] = [];
  const walk = (n: MosaicUiNode, inheritedLabel?: string, inheritedRequired?: boolean, keyPrefix = 'f') => {
    const p = n.props ?? {};
    if (n.type === 'Field') {
      const nextLabel = typeof p.label === 'string' ? p.label : inheritedLabel;
      const nextReq = Boolean(p.required) || inheritedRequired;
      n.children?.forEach((c, i) => walk(c, nextLabel, nextReq, `${keyPrefix}-${i}`));
      return;
    }
    const name = typeof p.name === 'string' ? p.name.trim() : '';
    const isInput =
      n.type === 'TextField' ||
      n.type === 'Textarea' ||
      n.type === 'NumberField' ||
      n.type === 'Select' ||
      n.type === 'Checkbox' ||
      n.type === 'Switch';

    if (isInput && name) {
      const isBool = n.type === 'Checkbox' || n.type === 'Switch';
      const isNum = n.type === 'NumberField';
      rules.push({
        name,
        label: typeof p.label === 'string' ? p.label : (inheritedLabel ?? name),
        fieldId: typeof p.id === 'string' ? p.id : `mosaic-field-${name}`,
        kind: isBool ? 'boolean' : isNum ? 'number' : 'text',
        required: Boolean(p.required) || inheritedRequired,
        minLength: typeof p.minLength === 'number' ? p.minLength : undefined,
        maxLength: typeof p.maxLength === 'number' ? p.maxLength : undefined,
        min: typeof p.min === 'number' ? p.min : undefined,
        max: typeof p.max === 'number' ? p.max : undefined,
        pattern: typeof p.pattern === 'string' && p.pattern.length <= 256 ? p.pattern : undefined,
        defaultValue: isBool
          ? Boolean(p.checked ?? p.defaultChecked ?? false)
          : isNum
            ? (typeof p.value === 'number'
                ? p.value
                : typeof p.defaultValue === 'number'
                  ? p.defaultValue
                  : 0)
            : String(p.value ?? p.defaultValue ?? ''),
      });
    }
    n.children?.forEach((c, i) => walk(c, undefined, undefined, `${keyPrefix}-${i}`));
  };
  root.children?.forEach((c, i) => walk(c, undefined, undefined, `f-${i}`));
  return rules;
}

function validateFormValues(
  specs: readonly ProtocolFieldRule[],
  values: Record<string, unknown>,
): { errors: Record<string, string>; summary: FormErrorItem[] } {
  const errors: Record<string, string> = {};
  const summary: FormErrorItem[] = [];

  for (const spec of specs) {
    const val = values[spec.name];
    let msg: string | null = null;

    if (spec.required) {
      if (spec.kind === 'boolean' && !val) {
        msg = `${spec.label} must be enabled.`;
      } else if (spec.kind === 'text' && String(val ?? '').trim().length === 0) {
        msg = `${spec.label} is required.`;
      } else if (spec.kind === 'number' && (val === undefined || val === null || Number.isNaN(Number(val)))) {
        msg = `${spec.label} is required.`;
      }
    }

    if (!msg && spec.kind === 'text') {
      const textVal = String(val ?? '');
      if (typeof spec.minLength === 'number' && textVal.length < spec.minLength) {
        msg = `${spec.label} must be at least ${spec.minLength} characters.`;
      } else if (typeof spec.maxLength === 'number' && textVal.length > spec.maxLength) {
        msg = `${spec.label} must be at most ${spec.maxLength} characters.`;
      } else if (spec.pattern && textVal.length > 0) {
        try {
          if (!new RegExp(spec.pattern).test(textVal)) {
            msg = `${spec.label} format is invalid.`;
          }
        } catch {
          // Ignore malformed regex from untrusted JSON safely
        }
      }
    }

    if (!msg && spec.kind === 'number' && typeof val === 'number') {
      if (typeof spec.min === 'number' && val < spec.min) {
        msg = `${spec.label} must be at least ${spec.min}.`;
      } else if (typeof spec.max === 'number' && val > spec.max) {
        msg = `${spec.label} must be at most ${spec.max}.`;
      }
    }

    if (msg) {
      errors[spec.name] = msg;
      summary.push({ fieldId: spec.fieldId, label: spec.label, message: msg });
    }
  }
  return { errors, summary };
}

function ProtocolForm({
  node,
  nodeKey,
  onAction,
}: {
  node: MosaicUiNode;
  nodeKey: string;
  onAction?: (event: MosaicActionEvent) => void;
}) {
  const specs = useMemo(() => collectFormSpecs(node), [node]);
  const initialValues = useMemo(() => {
    const out: Record<string, unknown> = {};
    for (const s of specs) out[s.name] = s.defaultValue;
    return out;
  }, [specs]);

  const [values, setValues] = useState<Record<string, unknown>>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<FormErrorItem[]>([]);
  const p = node.props ?? {};

  const setFieldValue = (name: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => {
      if (!(name in prev)) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = validateFormValues(specs, values);
    setErrors(res.errors);
    setSummary(res.summary);
    if (res.summary.length > 0) return;
    onAction?.({
      action: node.action?.name ?? 'form_submit',
      component: 'Form',
      nodeId: node.id,
      payload: {
        ...(node.action?.payload ?? {}),
        values: { ...values },
      },
    });
  };

  const handleReset = () => {
    setValues(initialValues);
    setErrors({});
    setSummary([]);
  };

  return (
    <ProtocolFormContext.Provider value={{ values, errors, setFieldValue }}>
      <form
        noValidate
        aria-label={typeof p.ariaLabel === 'string' ? p.ariaLabel : 'Protocol form'}
        className="ui-stack"
        style={{ gap: typeof p.gap === 'number' ? p.gap : 12 }}
        onSubmit={handleSubmit}
        onReset={handleReset}
      >
        {summary.length > 0 && (
          <FormErrorSummary
            title={typeof p.errorTitle === 'string' ? p.errorTitle : undefined}
            errors={summary}
          />
        )}
        {node.children?.map((c, idx) =>
          renderValidatedNode(c, c.id ?? `${nodeKey}-${idx}`, onAction),
        )}
      </form>
    </ProtocolFormContext.Provider>
  );
}

function useProtocolControlBinding<T>(
  name: string | undefined,
  fallbackDefault: T,
  onAction?: (event: MosaicActionEvent) => void,
  node?: MosaicUiNode,
): [T, (next: T) => void, string | undefined] {
  const formCtx = useContext(ProtocolFormContext);
  const [localVal, setLocalVal] = useState<T>(fallbackDefault);

  const bound = Boolean(formCtx && name);
  const value =
    bound && name && Object.prototype.hasOwnProperty.call(formCtx!.values, name)
      ? (formCtx!.values[name] as T)
      : localVal;
  const error = bound && name ? formCtx!.errors[name] : undefined;

  const setValue = (next: T) => {
    if (bound && name) {
      formCtx!.setFieldValue(name, next);
    } else {
      setLocalVal(next);
    }
    if (node?.action?.name && onAction) {
      onAction({
        action: node.action.name,
        component: node.type,
        nodeId: node.id,
        payload: { ...(node.action.payload ?? {}), name, value: next },
      });
    }
  };

  return [value, setValue, error];
}

function ProtocolBoundControl({
  node,
  onAction,
}: {
  node: MosaicUiNode;
  onAction?: (event: MosaicActionEvent) => void;
}) {
  const p = node.props ?? {};
  const name = typeof p.name === 'string' ? p.name.trim() : undefined;
  const defaultId = name ? `mosaic-field-${name}` : undefined;
  const controlId = typeof p.id === 'string' ? p.id : defaultId;
  const isBool = node.type === 'Checkbox' || node.type === 'Switch';
  const isNum = node.type === 'NumberField';

  const initialVal = isBool
    ? Boolean(p.checked ?? p.defaultChecked ?? false)
    : isNum
      ? (typeof p.value === 'number' ? p.value : typeof p.defaultValue === 'number' ? p.defaultValue : 0)
      : String(p.value ?? p.defaultValue ?? '');

  const [value, setValue, boundError] = useProtocolControlBinding<unknown>(
    name,
    initialVal,
    onAction,
    node,
  );
  const error = boundError ?? (typeof p.error === 'string' ? p.error : undefined);

  switch (node.type) {
    case 'TextField':
      return (
        <TextField
          id={controlId}
          name={name}
          label={typeof p.label === 'string' ? p.label : undefined}
          placeholder={typeof p.placeholder === 'string' ? p.placeholder : undefined}
          helperText={typeof p.helperText === 'string' ? p.helperText : undefined}
          error={error}
          required={Boolean(p.required)}
          disabled={Boolean(p.disabled)}
          type={
            p.type === 'email' || p.type === 'password' || p.type === 'url' || p.type === 'search' || p.type === 'tel'
              ? p.type
              : 'text'
          }
          clearable={Boolean(p.clearable)}
          maxLength={typeof p.maxLength === 'number' ? p.maxLength : undefined}
          value={String(value ?? '')}
          onChange={(e) => setValue(e.target.value)}
          onClear={() => setValue('')}
        />
      );
    case 'Textarea':
      return (
        <Textarea
          id={controlId}
          name={name}
          label={typeof p.label === 'string' ? p.label : undefined}
          placeholder={typeof p.placeholder === 'string' ? p.placeholder : undefined}
          helperText={typeof p.helperText === 'string' ? p.helperText : undefined}
          error={error}
          required={Boolean(p.required)}
          disabled={Boolean(p.disabled)}
          rows={typeof p.rows === 'number' ? p.rows : 3}
          maxLength={typeof p.maxLength === 'number' ? p.maxLength : undefined}
          autoResize={Boolean(p.autoResize)}
          value={String(value ?? '')}
          onChange={(e) => setValue(e.target.value)}
        />
      );
    case 'NumberField':
      return (
        <NumberField
          id={controlId}
          name={name}
          label={typeof p.label === 'string' ? p.label : undefined}
          helperText={typeof p.helperText === 'string' ? p.helperText : undefined}
          error={error}
          required={Boolean(p.required)}
          disabled={Boolean(p.disabled)}
          min={typeof p.min === 'number' ? p.min : undefined}
          max={typeof p.max === 'number' ? p.max : undefined}
          step={typeof p.step === 'number' ? p.step : 1}
          value={typeof value === 'number' ? value : Number(value ?? 0)}
          onChange={(nextNum) => setValue(nextNum)}
        />
      );
    case 'Select': {
      const options = Array.isArray(p.options)
        ? (p.options as Array<Record<string, unknown>>)
            .filter((o) => o && typeof o.value === 'string')
            .map((o) => ({
              value: String(o.value),
              label: String(o.label ?? o.value),
              group: typeof o.group === 'string' ? o.group : undefined,
              disabled: Boolean(o.disabled),
            })) as SelectOption<string>[]
        : [];
      return (
        <Select
          name={name}
          label={typeof p.label === 'string' ? p.label : undefined}
          ariaLabel={typeof p.ariaLabel === 'string' ? p.ariaLabel : undefined}
          placeholder={typeof p.placeholder === 'string' ? p.placeholder : undefined}
          searchable={Boolean(p.searchable)}
          disabled={Boolean(p.disabled)}
          error={error}
          options={options}
          value={String(value ?? '')}
          onChange={(nextOpt) => setValue(nextOpt)}
        />
      );
    }
    case 'Checkbox':
      return (
        <Checkbox
          name={name}
          label={String(p.label ?? node.text ?? 'Option')}
          description={typeof p.description === 'string' ? p.description : undefined}
          disabled={Boolean(p.disabled)}
          checked={Boolean(value)}
          onChange={(nextChecked) => setValue(nextChecked)}
        />
      );
    case 'Switch':
      return (
        <Switch
          name={name}
          label={String(p.label ?? node.text ?? 'Toggle')}
          description={typeof p.description === 'string' ? p.description : undefined}
          disabled={Boolean(p.disabled)}
          checked={Boolean(value)}
          onChange={(nextChecked) => setValue(nextChecked)}
        />
      );
    default:
      return null;
  }
}

function ProtocolTabs({
  ariaLabel,
  items,
  defaultActiveId,
  onAction,
}: {
  ariaLabel: string;
  items: readonly ProtocolTabItemSpec[];
  defaultActiveId?: string;
  onAction?: (event: MosaicActionEvent) => void;
}) {
  const [activeId, setActiveId] = useState<string>(defaultActiveId ?? items[0]?.id ?? '');
  const mapped = items.map((item, idx) => ({
    id: String(item.id ?? `tab-${idx}`),
    label: String(item.label ?? `Tab ${idx + 1}`),
    disabled: Boolean(item.disabled),
    content: item.child
      ? renderValidatedNode(item.child, `tab-child-${item.id ?? idx}`, onAction)
      : (item.content ?? ''),
  }));
  return (
    <Tabs
      ariaLabel={ariaLabel}
      items={mapped}
      activeId={activeId}
      onChange={(nextId) => {
        setActiveId(nextId);
        onAction?.({
          action: 'tab_change',
          component: 'Tabs',
          payload: { activeId: nextId },
        });
      }}
    />
  );
}

class ProtocolErrorBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(_err: Error, _info: ErrorInfo) {
    // Error captured into accessible Alert fallback
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <Alert
            tone="error"
            title="Protocol render recovered"
            description={this.state.message}
          />
        )
      );
    }
    return this.props.children;
  }
}

function renderCellFormatted(raw: unknown, format?: string): ReactNode {
  const str = raw === null || raw === undefined ? '' : String(raw);
  if (format === 'code') return <code className="ui-kbd">{str}</code>;
  if (format === 'status') {
    const lower = str.toLowerCase();
    const tone =
      /(pass|ok|ready|success|healthy|active|completed)/.test(lower)
        ? 'success'
        : /(fail|error|down|critical|blocked)/.test(lower)
          ? 'error'
          : 'warning';
    return <span className={`ui-status-cell ui-status-cell--${tone}`}>{str}</span>;
  }
  return str;
}

function renderValidatedNode(
  node: MosaicUiNode,
  key: string,
  onAction?: (event: MosaicActionEvent) => void,
): ReactNode {
  const p = node.props ?? {};
  const emit = (actionName: string, extraPayload?: Record<string, unknown>) => {
    onAction?.({
      action: actionName,
      component: node.type,
      nodeId: node.id,
      payload: { ...(node.action?.payload ?? {}), ...(extraPayload ?? {}) },
    });
  };
  const renderedChildren = node.children?.map((c, idx) =>
    renderValidatedNode(c, c.id ?? `${key}-${idx}`, onAction),
  );
  const childOrText =
    renderedChildren && renderedChildren.length > 0 ? renderedChildren : node.text;

  switch (node.type) {
    case 'Stack':
      return (
        <Stack
          key={key}
          direction={p.direction === 'horizontal' ? 'horizontal' : 'vertical'}
          gap={typeof p.gap === 'number' ? p.gap : 12}
          wrap={Boolean(p.wrap)}
        >
          {childOrText}
        </Stack>
      );
    case 'Grid':
      return (
        <Grid
          key={key}
          columns={
            typeof p.columns === 'number' || typeof p.columns === 'string'
              ? p.columns
              : undefined
          }
          minItemWidth={typeof p.minItemWidth === 'number' ? p.minItemWidth : 220}
          gap={typeof p.gap === 'number' ? p.gap : 16}
        >
          {childOrText}
        </Grid>
      );
    case 'Divider':
      return (
        <Divider
          key={key}
          orientation={p.orientation === 'vertical' ? 'vertical' : 'horizontal'}
          label={typeof p.label === 'string' ? p.label : undefined}
        />
      );
    case 'EmptyState':
      return (
        <EmptyState
          key={key}
          title={String(p.title ?? node.text ?? 'Empty')}
          description={typeof p.description === 'string' ? p.description : undefined}
        />
      );
    case 'Heading': {
      const lvl = p.level === 1 || p.level === 2 || p.level === 3 ? p.level : 2;
      return (
        <Heading key={key} level={lvl}>
          {childOrText}
        </Heading>
      );
    }
    case 'Text':
      return (
        <Text
          key={key}
          tone={
            p.tone === 'muted' || p.tone === 'accent' || p.tone === 'danger'
              ? p.tone
              : 'primary'
          }
          size={p.size === 'sm' || p.size === 'heading' ? p.size : 'body'}
          tabular={Boolean(p.tabular)}
        >
          {childOrText}
        </Text>
      );
    case 'Kbd':
      return <Kbd key={key}>{childOrText}</Kbd>;
    case 'Blockquote':
      return (
        <Blockquote
          key={key}
          cite={typeof p.cite === 'string' ? p.cite : undefined}
        >
          {childOrText}
        </Blockquote>
      );
    case 'Button': {
      const btnType = p.type === 'submit' || p.type === 'reset' ? p.type : 'button';
      return (
        <Button
          key={key}
          type={btnType}
          variant={(p.variant as ButtonProps['variant']) ?? 'primary'}
          size={(p.size as ButtonProps['size']) ?? 'md'}
          disabled={Boolean(p.disabled)}
          loading={Boolean(p.loading)}
          onClick={btnType === 'button' ? () => emit(node.action?.name ?? 'click') : undefined}
        >
          {node.text ?? String(p.label ?? 'Action')}
        </Button>
      );
    }
    case 'CopyButton':
      return (
        <CopyButton
          key={key}
          value={String(p.value ?? node.text ?? '')}
          label={typeof p.label === 'string' ? p.label : undefined}
          size={(p.size as ButtonProps['size']) ?? 'sm'}
        />
      );
    case 'Alert':
      return (
        <Alert
          key={key}
          tone={(p.tone as FeedbackTone) ?? 'info'}
          title={String(p.title ?? node.text ?? 'Notice')}
          description={typeof p.description === 'string' ? p.description : undefined}
        />
      );
    case 'Banner':
      return (
        <Banner
          key={key}
          tone={(p.tone as FeedbackTone) ?? 'info'}
          message={String(p.message ?? node.text ?? '')}
        />
      );
    case 'Progress':
      return (
        <Progress
          key={key}
          label={String(p.label ?? 'Progress')}
          value={typeof p.value === 'number' ? p.value : 0}
        />
      );
    case 'Skeleton':
      return (
        <Skeleton
          key={key}
          height={typeof p.height === 'number' ? p.height : 24}
        />
      );
    case 'Tag':
      return (
        <Tag
          key={key}
          label={String(p.label ?? node.text ?? '')}
          onRemove={node.action ? () => emit(node.action!.name) : undefined}
        />
      );
    case 'StatCard':
      return (
        <StatCard
          key={key}
          label={String(p.label ?? '')}
          value={String(p.value ?? '0')}
          delta={typeof p.delta === 'string' ? p.delta : undefined}
          trend={
            p.trend === 'up' || p.trend === 'down' || p.trend === 'neutral'
              ? p.trend
              : 'neutral'
          }
          sparkline={
            Array.isArray(p.sparkline)
              ? (p.sparkline.filter((n) => typeof n === 'number') as number[])
              : undefined
          }
        />
      );
    case 'CodeBlock':
      return (
        <CodeBlock
          key={key}
          code={String(p.code ?? node.text ?? '')}
          filename={typeof p.filename === 'string' ? p.filename : undefined}
        />
      );
    case 'Timeline':
      return (
        <Timeline
          key={key}
          entries={
            Array.isArray(p.entries) ? (p.entries as TimelineEntry[]) : []
          }
        />
      );
    case 'StreamingMessage':
      return (
        <StreamingMessage
          key={key}
          role={p.role === 'user' ? 'user' : 'assistant'}
          content={String(p.content ?? node.text ?? '')}
          streaming={Boolean(p.streaming)}
          reasoning={typeof p.reasoning === 'string' ? p.reasoning : undefined}
          citations={
            Array.isArray(p.citations) ? (p.citations as CitationItem[]) : undefined
          }
          markdown={p.markdown !== false}
        />
      );
    case 'ToolCallCard':
      return (
        <ToolCallCard
          key={key}
          toolName={String(p.toolName ?? 'tool')}
          status={(p.status as ToolCallStatus) ?? 'queued'}
          durationMs={typeof p.durationMs === 'number' ? p.durationMs : undefined}
          argsJson={typeof p.argsJson === 'string' ? p.argsJson : undefined}
          outputText={typeof p.outputText === 'string' ? p.outputText : undefined}
          requiresApproval={Boolean(p.requiresApproval)}
          onApprove={
            onAction ? () => emit(node.action?.name ?? 'approve', { decision: 'approve' }) : undefined
          }
          onReject={
            onAction ? () => emit(node.action?.name ?? 'reject', { decision: 'reject' }) : undefined
          }
        />
      );
    case 'DiffViewer':
      return (
        <DiffViewer
          key={key}
          filename={String(p.filename ?? 'patch.ts')}
          viewMode={p.viewMode === 'split' ? 'split' : 'unified'}
          lines={Array.isArray(p.lines) ? (p.lines as DiffLine[]) : []}
          onAcceptHunk={
            onAction ? () => emit(node.action?.name ?? 'accept_hunk', { decision: 'accept' }) : undefined
          }
          onRejectHunk={
            onAction ? () => emit(node.action?.name ?? 'reject_hunk', { decision: 'reject' }) : undefined
          }
        />
      );
    case 'Tabs': {
      const items = Array.isArray(p.items) ? (p.items as ProtocolTabItemSpec[]) : [];
      if (items.length === 0) return null;
      return (
        <ProtocolTabs
          key={key}
          ariaLabel={String(p.ariaLabel ?? 'Protocol tabs')}
          items={items}
          defaultActiveId={typeof p.activeId === 'string' ? p.activeId : undefined}
          onAction={onAction}
        />
      );
    }
    case 'Accordion': {
      const items = Array.isArray(p.items)
        ? (p.items as Array<{ id: string; title: string; content?: string; child?: MosaicUiNode }>).map(
            (item, idx) => ({
              id: String(item.id ?? `acc-${idx}`),
              title: String(item.title ?? `Section ${idx + 1}`),
              content: item.child
                ? renderValidatedNode(item.child, `acc-child-${item.id ?? idx}`, onAction)
                : (item.content ?? ''),
            }),
          )
        : [];
      return (
        <Accordion
          key={key}
          items={items}
          multiple={Boolean(p.multiple)}
          defaultOpenIds={
            Array.isArray(p.defaultOpenIds) ? (p.defaultOpenIds as string[]) : undefined
          }
        />
      );
    }
    case 'DataTable': {
      const rows = Array.isArray(p.rows) ? (p.rows as Record<string, unknown>[]) : [];
      const rowKey = typeof p.rowKey === 'string' ? p.rowKey : 'id';
      const colSpecs = Array.isArray(p.columns) ? (p.columns as ProtocolDataColumnSpec[]) : [];
      const columns: TableColumn<Record<string, unknown>>[] = colSpecs.map((c) => ({
        key: String(c.key),
        header: String(c.header ?? c.key),
        numeric: Boolean(c.numeric) || c.format === 'number',
        sortable: Boolean(c.sortable),
        sortValue: (row) => {
          const v = row[c.key];
          return typeof v === 'number' || typeof v === 'string' ? v : String(v ?? '');
        },
        render: (row) => renderCellFormatted(row[c.key], c.format),
      }));
      return (
        <DataTable
          key={key}
          rows={rows}
          columns={columns}
          getRowKey={(r) => String(r[rowKey] ?? r.id ?? JSON.stringify(r))}
          searchable={Boolean(p.searchable)}
          compact={Boolean(p.compact)}
          stickyFirstColumn={Boolean(p.stickyFirstColumn)}
          pageSize={typeof p.pageSize === 'number' ? p.pageSize : undefined}
          virtualized={rows.length > 100 || Boolean(p.virtualized)}
        />
      );
    }
    case 'Form':
      return <ProtocolForm key={key} node={node} nodeKey={key} onAction={onAction} />;
    case 'Field': {
      const firstChildName =
        typeof node.children?.[0]?.props?.name === 'string'
          ? `mosaic-field-${String(node.children[0].props.name).trim()}`
          : undefined;
      return (
        <Field
          key={key}
          label={String(p.label ?? 'Field')}
          htmlFor={typeof p.htmlFor === 'string' ? p.htmlFor : firstChildName}
          description={typeof p.description === 'string' ? p.description : undefined}
          error={typeof p.error === 'string' ? p.error : undefined}
          required={Boolean(p.required)}
          disabled={Boolean(p.disabled)}
        >
          {childOrText}
        </Field>
      );
    }
    case 'Fieldset':
      return (
        <Fieldset
          key={key}
          legend={String(p.legend ?? node.text ?? 'Options')}
          description={typeof p.description === 'string' ? p.description : undefined}
        >
          {childOrText}
        </Fieldset>
      );
    case 'FormErrorSummary': {
      const errs = Array.isArray(p.errors) ? (p.errors as FormErrorItem[]) : [];
      return (
        <FormErrorSummary
          key={key}
          title={typeof p.title === 'string' ? p.title : undefined}
          errors={errs}
        />
      );
    }
    case 'TextField':
    case 'Textarea':
    case 'NumberField':
    case 'Select':
    case 'Checkbox':
    case 'Switch':
      return <ProtocolBoundControl key={key} node={node} onAction={onAction} />;
    default:
      return null;
  }
}

/**
 * Sandboxed Generative UI Renderer consuming validated or mid-stream JSON protocol trees.
 */
export function MosaicRenderer({
  node,
  partialJson,
  streaming = false,
  onAction,
  maxDepth = 12,
  maxNodes = 250,
}: MosaicRendererProps) {
  const evaluation = useMemo(() => {
    if (partialJson !== undefined) {
      const parsed = parseStreamingUiJson(partialJson);
      if (!parsed.node) {
        return { parsed, validation: null };
      }
      return {
        parsed,
        validation: validateUiProtocol(parsed.node, { maxDepth, maxNodes, streaming }),
      };
    }
    if (!node) {
      return { parsed: { node: null, complete: false, repaired: false }, validation: null };
    }
    return {
      parsed: { node, complete: true, repaired: false },
      validation: validateUiProtocol(node, { maxDepth, maxNodes, streaming }),
    };
  }, [maxDepth, maxNodes, node, partialJson, streaming]);

  if (!evaluation.validation || !evaluation.validation.sanitizedNode) {
    if (streaming) {
      return <Skeleton height={72} />;
    }
    return (
      <Alert
        tone="warning"
        title="Unable to render UI protocol"
        description={
          evaluation.validation?.issues[0]?.message ??
          evaluation.parsed.error ??
          'Empty or invalid schema payload.'
        }
      />
    );
  }

  return (
    <ProtocolErrorBoundary>
      {renderValidatedNode(
        evaluation.validation.sanitizedNode,
        evaluation.validation.sanitizedNode.id ?? 'mosaic-root',
        onAction,
      )}
    </ProtocolErrorBoundary>
  );
}
