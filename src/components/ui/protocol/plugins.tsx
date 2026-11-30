'use client';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Accordion } from '../Disclosure';
import { DataTable, type TableColumn } from '../DataTable';
import { Tabs } from '../Tabs';
import { BarList, CodeBlock, Timeline, type BarListItem, type TimelineEntry } from '../DataVisualization';
import { Field, Fieldset, FormErrorSummary, type FormErrorItem } from '../Form';
import { NumberField, TextField, Textarea } from '../TextField';
import { Select, type SelectOption } from '../Select';
import { Checkbox, Switch } from '../SelectionControls';
import { DiffViewer, type DiffLine } from '../Productivity';
import {
  StreamingMessage,
  ToolCallCard,
  type CitationItem,
  type ToolCallStatus,
} from '../AgentUI';
import type { ProtocolPlugin, ProtocolRenderCtx } from './core';
import { evaluateProtocolCondition, getProtocolStatePath, isProtocolBindRef } from './expressions';
import { useProtocolTreeState } from './stateContext';
import { useMosaicLocale, type MosaicMessages } from '../core/i18n';
import {
  isSafeRegexPattern,
  type MosaicActionEvent,
  type MosaicUiNode,
} from './schema';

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
  bindPath?: string;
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

function renderCellFormatted(raw: unknown, format?: string): ReactNode {
  const str = raw === null || raw === undefined ? '' : String(raw);
  if (format === 'code') return <code className="ui-kbd">{str}</code>;
  if (format === 'status') {
    const lower = str.toLowerCase();
    const tone = /(pass|ok|ready|success|healthy|active|completed)/.test(lower)
      ? 'success'
      : /(fail|error|down|critical|blocked)/.test(lower)
        ? 'error'
        : 'warning';
    return <span className={`ui-status-cell ui-status-cell--${tone}`}>{str}</span>;
  }
  return str;
}

function ProtocolTabs({
  ariaLabel,
  items,
  defaultActiveId,
  ctx,
}: {
  ariaLabel: string;
  items: readonly ProtocolTabItemSpec[];
  defaultActiveId?: string;
  ctx: ProtocolRenderCtx;
}) {
  const [activeId, setActiveId] = useState<string>(defaultActiveId ?? items[0]?.id ?? '');
  useEffect(() => {
    if (typeof defaultActiveId === 'string') setActiveId(defaultActiveId);
  }, [defaultActiveId]);
  const mapped = items.map((item, idx) => ({
    id: String(item.id ?? `tab-${idx}`),
    label: String(item.label ?? `Tab ${idx + 1}`),
    disabled: Boolean(item.disabled),
    content: item.child
      ? ctx.renderNode(item.child, `tab-child-${item.id ?? idx}`)
      : (item.content ?? ''),
  }));
  return (
    <Tabs
      ariaLabel={ariaLabel}
      items={mapped}
      activeId={activeId}
      onChange={(nextId) => {
        setActiveId(nextId);
        ctx.onAction?.({
          action: 'tab_change',
          component: 'Tabs',
          payload: { activeId: nextId },
        });
      }}
    />
  );
}

function collectFormSpecs(
  root: MosaicUiNode,
  treeState: Record<string, unknown> = {},
): ProtocolFieldRule[] {
  const rules: ProtocolFieldRule[] = [];
  const walk = (n: MosaicUiNode, inheritedLabel?: string, inheritedRequired?: boolean, keyPrefix = 'f') => {
    if (n.visibleWhen && !evaluateProtocolCondition(n.visibleWhen, treeState)) {
      return;
    }
    const p = n.props ?? {};
    if (n.type === 'Field') {
      const rawLabel = isProtocolBindRef(p.label)
        ? getProtocolStatePath(treeState, p.label.$bind)
        : p.label;
      const rawReq = isProtocolBindRef(p.required)
        ? getProtocolStatePath(treeState, p.required.$bind)
        : p.required;
      const nextLabel = typeof rawLabel === 'string' ? rawLabel : inheritedLabel;
      const nextReq = Boolean(rawReq) || inheritedRequired;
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
      const bindPath =
        typeof n.bind === 'string'
          ? n.bind.trim()
          : typeof p.bind === 'string'
            ? p.bind.trim()
            : '';
      const boundVal = bindPath ? getProtocolStatePath(treeState, bindPath) : undefined;
      rules.push({
        name,
        label: typeof p.label === 'string' ? p.label : (inheritedLabel ?? name),
        fieldId: typeof p.id === 'string' ? p.id : `mosaic-field-${name}`,
        ...(bindPath ? { bindPath } : {}),
        kind: isBool ? 'boolean' : isNum ? 'number' : 'text',
        required: Boolean(p.required) || inheritedRequired,
        minLength: typeof p.minLength === 'number' ? p.minLength : undefined,
        maxLength: typeof p.maxLength === 'number' ? p.maxLength : undefined,
        min: typeof p.min === 'number' ? p.min : undefined,
        max: typeof p.max === 'number' ? p.max : undefined,
        pattern: typeof p.pattern === 'string' && isSafeRegexPattern(p.pattern) ? p.pattern : undefined,
        defaultValue: isBool
          ? Boolean(boundVal ?? p.checked ?? p.defaultChecked ?? false)
          : isNum
            ? (typeof boundVal === 'number'
                ? boundVal
                : typeof p.value === 'number'
                  ? p.value
                  : typeof p.defaultValue === 'number'
                    ? p.defaultValue
                    : 0)
            : String(boundVal ?? p.value ?? p.defaultValue ?? ''),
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
  messages: MosaicMessages,
): { errors: Record<string, string>; summary: FormErrorItem[] } {
  const errors: Record<string, string> = {};
  const summary: FormErrorItem[] = [];

  for (const spec of specs) {
    const val = values[spec.name];
    let msg: string | null = null;

    if (spec.required) {
      if (spec.kind === 'boolean' && !val) {
        msg = messages.validationMustEnable(spec.label);
      } else if (spec.kind === 'text' && String(val ?? '').trim().length === 0) {
        msg = messages.validationRequired(spec.label);
      } else if (spec.kind === 'number' && (val === undefined || val === null || Number.isNaN(Number(val)))) {
        msg = messages.validationRequired(spec.label);
      }
    }

    if (!msg && spec.kind === 'text') {
      const textVal = String(val ?? '');
      if (typeof spec.minLength === 'number' && textVal.length < spec.minLength) {
        msg = messages.validationMinLength(spec.label, spec.minLength);
      } else if (typeof spec.maxLength === 'number' && textVal.length > spec.maxLength) {
        msg = messages.validationMaxLength(spec.label, spec.maxLength);
      } else if (spec.pattern && textVal.length > 0 && isSafeRegexPattern(spec.pattern)) {
        try {
          if (!new RegExp(spec.pattern).test(textVal)) {
            msg = messages.validationInvalidFormat(spec.label);
          }
        } catch {
          // Ignore malformed regex from untrusted JSON safely
        }
      }
    }

    if (!msg && spec.kind === 'number' && typeof val === 'number') {
      if (typeof spec.min === 'number' && val < spec.min) {
        msg = messages.validationMin(spec.label, spec.min);
      } else if (typeof spec.max === 'number' && val > spec.max) {
        msg = messages.validationMax(spec.label, spec.max);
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
  ctx,
}: {
  node: MosaicUiNode;
  nodeKey: string;
  ctx: ProtocolRenderCtx;
}) {
  const { messages } = useMosaicLocale();
  const treeStateCtx = useProtocolTreeState();
  const treeState = treeStateCtx?.state ?? {};
  const specs = useMemo(() => collectFormSpecs(node, treeState), [node, treeState]);
  const initialValues = useMemo(() => {
    const out: Record<string, unknown> = {};
    for (const s of specs) out[s.name] = s.defaultValue;
    return out;
  }, [specs]);

  const [values, setValues] = useState<Record<string, unknown>>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<FormErrorItem[]>([]);
  const p = node.props ?? {};

  useEffect(() => {
    setValues((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const s of specs) {
        if (!Object.prototype.hasOwnProperty.call(next, s.name)) {
          next[s.name] = s.defaultValue;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    const visibleNames = new Set(specs.map((s) => s.name));
    setErrors((prev) => {
      const keys = Object.keys(prev);
      if (keys.every((k) => visibleNames.has(k))) return prev;
      const next: Record<string, string> = {};
      for (const k of keys) {
        if (visibleNames.has(k)) next[k] = prev[k];
      }
      return next;
    });
    const visibleIds = new Set(specs.map((s) => s.fieldId));
    setSummary((prev) =>
      prev.every((item) => !item.fieldId || visibleIds.has(item.fieldId))
        ? prev
        : prev.filter((item) => !item.fieldId || visibleIds.has(item.fieldId)),
    );
  }, [specs]);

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
    const activeSpecs = collectFormSpecs(node, treeState);
    const activeValues: Record<string, unknown> = {};
    for (const s of activeSpecs) {
      const boundVal = s.bindPath ? getProtocolStatePath(treeState, s.bindPath) : undefined;
      if (boundVal !== undefined) {
        activeValues[s.name] = boundVal;
      } else if (Object.prototype.hasOwnProperty.call(values, s.name)) {
        activeValues[s.name] = values[s.name];
      } else {
        activeValues[s.name] = s.defaultValue;
      }
    }
    const res = validateFormValues(activeSpecs, activeValues, messages);
    setErrors(res.errors);
    setSummary(res.summary);
    if (res.summary.length > 0) return;
    ctx.emit(node, node.action?.name ?? 'form_submit', { values: activeValues });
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
        {node.children?.map((c, idx) => ctx.renderNode(c, c.id ?? `${nodeKey}-${idx}`))}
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
  const treeStateCtx = useProtocolTreeState();
  const bindPath =
    typeof node?.bind === 'string'
      ? node.bind.trim()
      : typeof node?.props?.bind === 'string'
        ? node.props.bind.trim()
        : undefined;
  const [localVal, setLocalVal] = useState<T>(fallbackDefault);
  const prevFallbackRef = useRef<T>(fallbackDefault);

  useEffect(() => {
    if (!formCtx && !bindPath && !Object.is(prevFallbackRef.current, fallbackDefault)) {
      prevFallbackRef.current = fallbackDefault;
      setLocalVal(fallbackDefault);
    }
  }, [bindPath, fallbackDefault, formCtx]);

  const bound = Boolean(formCtx && name);
  const boundStateVal =
    bindPath && treeStateCtx ? getProtocolStatePath(treeStateCtx.state, bindPath) : undefined;
  const value =
    bindPath && treeStateCtx && boundStateVal !== undefined
      ? (boundStateVal as T)
      : bound && name && Object.prototype.hasOwnProperty.call(formCtx!.values, name)
        ? (formCtx!.values[name] as T)
        : localVal;
  const error = bound && name ? formCtx!.errors[name] : undefined;

  const setValue = (next: T) => {
    if (bindPath && treeStateCtx) {
      treeStateCtx.setStateValue(bindPath, next);
    }
    if (bound && name) {
      formCtx!.setFieldValue(name, next);
    } else if (!bindPath) {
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
          id={controlId}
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
          id={controlId}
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
          id={controlId}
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

export const dataProtocolPlugin: ProtocolPlugin = {
  CodeBlock: (node, key) => {
    const p = node.props ?? {};
    return (
      <CodeBlock
        key={key}
        code={String(p.code ?? node.text ?? '')}
        filename={typeof p.filename === 'string' ? p.filename : undefined}
      />
    );
  },
  Timeline: (node, key) => {
    const p = node.props ?? {};
    return (
      <Timeline
        key={key}
        entries={Array.isArray(p.entries) ? (p.entries as TimelineEntry[]) : []}
      />
    );
  },
  BarList: (node, key) => {
    const p = node.props ?? {};
    const items: BarListItem[] = Array.isArray(p.items)
      ? (p.items as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === 'object')
          .map((item, idx) => ({
            id: String(item.id ?? `bar-${idx}`),
            label: String(item.label ?? ''),
            value: typeof item.value === 'number' && Number.isFinite(item.value) ? item.value : 0,
            formattedValue: typeof item.formattedValue === 'string' ? item.formattedValue : undefined,
          }))
      : [];
    return <BarList key={key} items={items} />;
  },
  Tabs: (node, key, ctx) => {
    const p = node.props ?? {};
    const items = Array.isArray(p.items) ? (p.items as ProtocolTabItemSpec[]) : [];
    if (items.length === 0) return null;
    return (
      <ProtocolTabs
        key={key}
        ariaLabel={String(p.ariaLabel ?? 'Protocol tabs')}
        items={items}
        defaultActiveId={typeof p.activeId === 'string' ? p.activeId : undefined}
        ctx={ctx}
      />
    );
  },
  Accordion: (node, key, ctx) => {
    const p = node.props ?? {};
    const items = Array.isArray(p.items)
      ? (p.items as Array<{ id: string; title: string; content?: string; child?: MosaicUiNode }>).map(
          (item, idx) => ({
            id: String(item.id ?? `acc-${idx}`),
            title: String(item.title ?? `Section ${idx + 1}`),
            content: item.child
              ? ctx.renderNode(item.child, `acc-child-${item.id ?? idx}`)
              : (item.content ?? ''),
          }),
        )
      : [];
    return (
      <Accordion
        key={key}
        items={items}
        multiple={Boolean(p.multiple)}
        defaultOpenIds={Array.isArray(p.defaultOpenIds) ? (p.defaultOpenIds as string[]) : undefined}
      />
    );
  },
  DataTable: (node, key) => {
    const p = node.props ?? {};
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
  },
};

export const formProtocolPlugin: ProtocolPlugin = {
  Form: (node, key, ctx) => <ProtocolForm key={key} node={node} nodeKey={key} ctx={ctx} />,
  Field: (node, key, ctx) => {
    const p = node.props ?? {};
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
        {ctx.renderChildOrText(node, key)}
      </Field>
    );
  },
  Fieldset: (node, key, ctx) => {
    const p = node.props ?? {};
    return (
      <Fieldset
        key={key}
        legend={String(p.legend ?? node.text ?? 'Options')}
        description={typeof p.description === 'string' ? p.description : undefined}
      >
        {ctx.renderChildOrText(node, key)}
      </Fieldset>
    );
  },
  FormErrorSummary: (node, key) => {
    const p = node.props ?? {};
    const errs = Array.isArray(p.errors) ? (p.errors as FormErrorItem[]) : [];
    return (
      <FormErrorSummary
        key={key}
        title={typeof p.title === 'string' ? p.title : undefined}
        errors={errs}
      />
    );
  },
  TextField: (node, key, ctx) => <ProtocolBoundControl key={key} node={node} onAction={ctx.onAction} />,
  Textarea: (node, key, ctx) => <ProtocolBoundControl key={key} node={node} onAction={ctx.onAction} />,
  NumberField: (node, key, ctx) => <ProtocolBoundControl key={key} node={node} onAction={ctx.onAction} />,
  Select: (node, key, ctx) => <ProtocolBoundControl key={key} node={node} onAction={ctx.onAction} />,
  Checkbox: (node, key, ctx) => <ProtocolBoundControl key={key} node={node} onAction={ctx.onAction} />,
  Switch: (node, key, ctx) => <ProtocolBoundControl key={key} node={node} onAction={ctx.onAction} />,
};

export const agentProtocolPlugin: ProtocolPlugin = {
  StreamingMessage: (node, key) => {
    const p = node.props ?? {};
    return (
      <StreamingMessage
        key={key}
        role={p.role === 'user' ? 'user' : 'assistant'}
        content={String(p.content ?? node.text ?? '')}
        streaming={Boolean(p.streaming)}
        reasoning={typeof p.reasoning === 'string' ? p.reasoning : undefined}
        citations={Array.isArray(p.citations) ? (p.citations as CitationItem[]) : undefined}
        markdown={p.markdown !== false}
      />
    );
  },
  ToolCallCard: (node, key, ctx) => {
    const p = node.props ?? {};
    const statusRaw = typeof p.status === 'string' ? p.status : 'queued';
    const normalizedStatus: ToolCallStatus =
      statusRaw === 'running' ||
      statusRaw === 'completed' ||
      statusRaw === 'failed' ||
      statusRaw === 'success' ||
      statusRaw === 'error'
        ? statusRaw
        : 'queued';
    return (
      <ToolCallCard
        key={key}
        toolName={String(p.toolName ?? 'tool')}
        status={normalizedStatus}
        durationMs={typeof p.durationMs === 'number' ? p.durationMs : undefined}
        argsJson={typeof p.argsJson === 'string' ? p.argsJson : undefined}
        outputText={typeof p.outputText === 'string' ? p.outputText : undefined}
        requiresApproval={Boolean(p.requiresApproval)}
        onApprove={
          ctx.onAction ? () => ctx.emit(node, node.action?.name ?? 'approve', { decision: 'approve' }) : undefined
        }
        onReject={
          ctx.onAction ? () => ctx.emit(node, node.action?.name ?? 'reject', { decision: 'reject' }) : undefined
        }
      />
    );
  },
  DiffViewer: (node, key, ctx) => {
    const p = node.props ?? {};
    return (
      <DiffViewer
        key={key}
        filename={String(p.filename ?? 'patch.ts')}
        viewMode={p.viewMode === 'split' ? 'split' : 'unified'}
        lines={Array.isArray(p.lines) ? (p.lines as DiffLine[]) : []}
        onAcceptHunk={
          ctx.onAction ? () => ctx.emit(node, node.action?.name ?? 'accept_hunk', { decision: 'accept' }) : undefined
        }
        onRejectHunk={
          ctx.onAction ? () => ctx.emit(node, node.action?.name ?? 'reject_hunk', { decision: 'reject' }) : undefined
        }
      />
    );
  },
};
