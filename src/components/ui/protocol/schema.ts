import { PROTOCOL_PROP_CONSTRAINTS, type ProtocolPropRule } from './constraints';
import {
  isProtocolBindRef,
  isValidProtocolCondition,
  type ProtocolCondition,
} from './expressions';

export interface MosaicActionSpec {
  name: string;
  payload?: Record<string, unknown>;
  setState?: Record<string, unknown>;
}

export interface MosaicActionEvent {
  action: string;
  component: string;
  nodeId?: string;
  payload?: Record<string, unknown>;
}

export interface MosaicUiNode {
  type: string;
  id?: string;
  bind?: string;
  state?: Record<string, unknown>;
  visibleWhen?: ProtocolCondition;
  disabledWhen?: ProtocolCondition;
  props?: Record<string, unknown>;
  text?: string | { $bind: string };
  children?: MosaicUiNode[];
  action?: MosaicActionSpec;
}

export interface ProtocolIssue {
  path: string;
  rule: string;
  severity: 'error' | 'warning';
  message: string;
}

export interface ProtocolValidationResult {
  valid: boolean;
  sanitizedNode: MosaicUiNode | null;
  issues: ProtocolIssue[];
  nodeCount: number;
}

export interface StreamingJsonResult {
  node: MosaicUiNode | null;
  complete: boolean;
  repaired: boolean;
  error?: string;
}

export const PROTOCOL_COMPONENTS = [
  'Stack',
  'Grid',
  'Divider',
  'EmptyState',
  'Heading',
  'Text',
  'Kbd',
  'Blockquote',
  'Button',
  'CopyButton',
  'Alert',
  'Banner',
  'Progress',
  'Skeleton',
  'Tag',
  'StatCard',
  'CodeBlock',
  'Timeline',
  'BarList',
  'StreamingMessage',
  'ToolCallCard',
  'DiffViewer',
  'DataTable',
  'Tabs',
  'Accordion',
  'Form',
  'Field',
  'Fieldset',
  'FormErrorSummary',
  'TextField',
  'Textarea',
  'NumberField',
  'Select',
  'Checkbox',
  'Switch',
] as const;

const ALLOWED_SET = new Set<string>(PROTOCOL_COMPONENTS);
const POISON_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const BLOCKED_PROP_KEYS = new Set(['dangerouslySetInnerHTML', 'innerHTML', 'outerHTML']);

export function isSafeProtocolHref(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const clean = raw.trim();
  return /^(https?:\/\/|mailto:|\/(?!\/)|#)/i.test(clean);
}

/**
 * Guards against catastrophic backtracking (ReDoS) from untrusted JSON `pattern` rules
 * by rejecting nested quantifiers, backreferences, lookbehinds, and oversized regexes.
 */
export function isSafeRegexPattern(pattern: unknown): boolean {
  if (typeof pattern !== 'string' || pattern.length === 0 || pattern.length > 256) {
    return false;
  }
  if (/\\[1-9]/.test(pattern) || /\(\?</.test(pattern)) {
    return false;
  }
  // Reject nested quantifiers, alternation under quantifier `(a|aa)+`, and nested `{m,n}` quantifiers
  if (
    /\([^)]*[+*?]\)[+*?{]/.test(pattern) ||
    /\([^)]*\|[^)]*\)[+*?{]/.test(pattern) ||
    /\([^)]*\{[^}]*\}[^)]*\)[+*?{]/.test(pattern) ||
    /[+*]\s*[+*{]/.test(pattern) ||
    /\{[^}]*\}\s*[+*{]/.test(pattern)
  ) {
    return false;
  }
  try {
    new RegExp(pattern);
    return true;
  } catch {
    return false;
  }
}

/**
 * Deterministically parses partial/incomplete JSON emitted mid-stream by LLMs
 * by balancing unclosed strings, objects, and arrays without throwing SyntaxError.
 */
export function parseStreamingUiJson(rawText: string): StreamingJsonResult {
  let trimmed = rawText.trim();
  if (!trimmed) {
    return { node: null, complete: false, repaired: false };
  }
  // Strip optional LLM markdown code fence (```json ... ``` or unclosed ```json ...)
  if (trimmed.startsWith('```')) {
    trimmed = trimmed.replace(/^```[a-zA-Z0-9_-]*\r?\n?/, '').replace(/\r?\n?```\s*$/, '').trim();
    if (!trimmed) {
      return { node: null, complete: false, repaired: false };
    }
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { node: parsed as MosaicUiNode, complete: true, repaired: false };
    }
    return {
      node: null,
      complete: true,
      repaired: false,
      error: 'Root protocol payload must be a JSON object.',
    };
  } catch {
    // Attempt balanced bracket/quote repair for streaming prefixes
  }

  const stack: string[] = [];
  let inString = false;
  let escaped = false;

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      stack.push('}');
    } else if (ch === '[') {
      stack.push(']');
    } else if ((ch === '}' || ch === ']') && stack[stack.length - 1] === ch) {
      stack.pop();
    }
  }

  let candidate = trimmed;
  if (inString) {
    if (escaped) candidate = candidate.slice(0, -1);
    candidate += '"';
  }

  // Recover dangling partial primitives (`tru`, `fa`, `nu`, `12.`, `-`), dangling keys, or trailing commas
  candidate = candidate
    .replace(/:\s*(?:t|tr|tru|f|fa|fal|fals|n|nu|nul)\s*$/, ': null')
    .replace(/:\s*(-?\d+)\.\s*$/, ': $1')
    .replace(/:\s*-\s*$/, ': 0')
    .replace(/,\s*"[^"]*"\s*:\s*$/, '')
    .replace(/,\s*"[^"]*"\s*$/, '')
    .replace(/:\s*$/, ': null')
    .replace(/,\s*$/, '');

  for (let i = stack.length - 1; i >= 0; i--) {
    candidate = candidate.replace(/,\s*$/, '') + stack[i];
  }

  try {
    const parsed = JSON.parse(candidate) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { node: parsed as MosaicUiNode, complete: false, repaired: true };
    }
    return { node: null, complete: false, repaired: false };
  } catch (err) {
    return {
      node: null,
      complete: false,
      repaired: false,
      error: err instanceof Error ? err.message : 'Unable to parse streaming UI JSON.',
    };
  }
}

function stripPoisonDeep(raw: unknown, depth = 0): unknown {
  if (depth > 16) return undefined;
  if (Array.isArray(raw)) return raw.map((item) => stripPoisonDeep(item, depth + 1));
  if (raw && typeof raw === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (POISON_KEYS.has(k) || typeof v === 'function') continue;
      out[k] = stripPoisonDeep(v, depth + 1);
    }
    return out;
  }
  return raw;
}

function validatePropRule(
  rule: ProtocolPropRule,
  value: unknown,
  allowBindRef = true,
): string | null {
  if (value === undefined) return null;
  if (allowBindRef && isProtocolBindRef(value)) {
    const segs = value.$bind.split('/');
    if (segs.some((s) => POISON_KEYS.has(s))) {
      return 'blocked prototype key in $bind reference';
    }
    return null;
  }
  if (rule.type === 'string') {
    if (typeof value !== 'string') return `expected string, got ${typeof value}`;
    if (rule.enum && !rule.enum.includes(value)) {
      return `expected one of [${rule.enum.join(', ')}], got "${value}"`;
    }
    return null;
  }
  if (rule.type === 'number') {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return `expected finite number, got ${typeof value}`;
    }
    if (rule.minimum !== undefined && value < rule.minimum) {
      return `expected number >= ${rule.minimum}, got ${value}`;
    }
    if (rule.maximum !== undefined && value > rule.maximum) {
      return `expected number <= ${rule.maximum}, got ${value}`;
    }
    return null;
  }
  if (rule.type === 'boolean') {
    if (typeof value !== 'boolean') return `expected boolean, got ${typeof value}`;
    return null;
  }
  if (rule.type === 'string | number') {
    if (typeof value !== 'string' && (typeof value !== 'number' || !Number.isFinite(value))) {
      return `expected string or finite number, got ${typeof value}`;
    }
    return null;
  }
  if (rule.type === 'array') {
    if (!Array.isArray(value)) return `expected array, got ${typeof value}`;
    if (rule.itemType === 'object') {
      const bad = value.find((item) => !item || typeof item !== 'object' || Array.isArray(item));
      if (bad !== undefined) return 'expected every array item to be an object';
    } else if (rule.itemType === 'string') {
      const bad = value.find((item) => typeof item !== 'string');
      if (bad !== undefined) return 'expected every array item to be a string';
    } else if (rule.itemType === 'number') {
      const bad = value.find((item) => typeof item !== 'number' || !Number.isFinite(item));
      if (bad !== undefined) return 'expected every array item to be a finite number';
    }
    return null;
  }
  return null;
}

function sanitizeProps(
  rawProps: Record<string, unknown> | undefined,
  typeName: string,
  path: string,
  issues: ProtocolIssue[],
  allowBindRef = true,
  budgets: { maxArrayLength: number; maxStringLength: number } = {
    maxArrayLength: 1000,
    maxStringLength: 65536,
  },
): Record<string, unknown> | undefined {
  if (!rawProps || typeof rawProps !== 'object' || Array.isArray(rawProps)) {
    return undefined;
  }
  const rules =
    PROTOCOL_PROP_CONSTRAINTS[typeName as keyof typeof PROTOCOL_PROP_CONSTRAINTS] ?? {};
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rawProps)) {
    if (v === undefined || v === null) continue;
    if (POISON_KEYS.has(k) || BLOCKED_PROP_KEYS.has(k) || /^on[A-Z]/.test(k)) {
      issues.push({
        path: `${path}.props.${k}`,
        rule: 'blocked-prop',
        severity: 'error',
        message: `Unsafe or non-serializable prop "${k}" stripped by UI protocol sanitizer.`,
      });
      continue;
    }
    if (typeof v === 'function') {
      issues.push({
        path: `${path}.props.${k}`,
        rule: 'non-serializable-prop',
        severity: 'error',
        message: `Function prop "${k}" is not permitted in JSON protocol.`,
      });
      continue;
    }
    if (typeof v === 'string' && v.length > budgets.maxStringLength) {
      issues.push({
        path: `${path}.props.${k}`,
        rule: 'payload-budget-exceeded',
        severity: 'error',
        message: `String prop "${k}" length (${v.length}) exceeds maxStringLength (${budgets.maxStringLength}).`,
      });
      continue;
    }
    if (Array.isArray(v) && v.length > budgets.maxArrayLength) {
      issues.push({
        path: `${path}.props.${k}`,
        rule: 'payload-budget-exceeded',
        severity: 'error',
        message: `Array prop "${k}" length (${v.length}) exceeds maxArrayLength (${budgets.maxArrayLength}).`,
      });
      continue;
    }
    if (k === 'pattern' && typeof v === 'string' && !isSafeRegexPattern(v)) {
      issues.push({
        path: `${path}.props.pattern`,
        rule: 'unsafe-pattern',
        severity: 'error',
        message: 'Potentially unsafe or invalid regex pattern rejected by protocol sanitizer.',
      });
      continue;
    }
    if ((k === 'href' || k === 'url') && typeof v === 'string' && !isSafeProtocolHref(v)) {
      issues.push({
        path: `${path}.props.${k}`,
        rule: 'unsafe-url',
        severity: 'error',
        message: `Unsafe URL "${v}" blocked in "${k}" prop.`,
      });
      continue;
    }
    const propRule = rules[k];
    if (propRule) {
      const propError = validatePropRule(propRule, v, allowBindRef);
      if (propError) {
        issues.push({
          path: `${path}.props.${k}`,
          rule: 'invalid-prop',
          severity: 'error',
          message: `Invalid prop "${k}" on ${typeName}: ${propError}.`,
        });
        continue;
      }
    }
    if (k === 'citations' && Array.isArray(v)) {
      clean[k] = v.map((item) => {
        if (item && typeof item === 'object' && 'href' in item && item.href && !isSafeProtocolHref(item.href)) {
          issues.push({
            path: `${path}.props.citations`,
            rule: 'unsafe-url',
            severity: 'error',
            message: `Unsafe citation URL "${String(item.href)}" blocked.`,
          });
          return { label: String((item as { label?: unknown }).label ?? 'Source') };
        }
        return item;
      });
      continue;
    }
    clean[k] = v;
  }
  return clean;
}

/**
 * Re-validates and sanitizes runtime-resolved `$bind` prop values against all security
 * and schema rules (`href`/`url`/`citations`/`pattern`/enums/types/poison keys) so dynamic
 * state cannot bypass static protocol validation.
 */
export function sanitizeResolvedProps(
  resolvedProps: Record<string, unknown> | undefined,
  typeName: string,
): Record<string, unknown> | undefined {
  if (!resolvedProps) return undefined;
  const runtimeIssues: ProtocolIssue[] = [];
  return sanitizeProps(resolvedProps, typeName, '$bound', runtimeIssues, false);
}

/**
 * Validates and sanitizes an untrusted LLM/Agent JSON UI tree against the allowlisted
 * Mosaic protocol catalog, blocking prototype pollution, XSS URLs, inline JS handlers,
 * and excessive depth/node budgets.
 */
export function validateUiProtocol(
  input: MosaicUiNode | string,
  {
    maxDepth = 12,
    maxNodes = 250,
    maxArrayLength = 1000,
    maxStringLength = 65536,
    maxPayloadBytes = 524288,
    streaming = false,
  }: {
    maxDepth?: number;
    maxNodes?: number;
    maxArrayLength?: number;
    maxStringLength?: number;
    maxPayloadBytes?: number;
    streaming?: boolean;
  } = {},
): ProtocolValidationResult {
  const issues: ProtocolIssue[] = [];
  let rootObj: MosaicUiNode | null = null;

  if (typeof input === 'string') {
    if (input.length > maxPayloadBytes) {
      issues.push({
        path: '$',
        rule: 'payload-budget-exceeded',
        severity: 'error',
        message: `Raw JSON payload size (${input.length}) exceeds maxPayloadBytes (${maxPayloadBytes}).`,
      });
      return { valid: false, sanitizedNode: null, issues, nodeCount: 0 };
    }
    const parsed = parseStreamingUiJson(input);
    if (!parsed.node) {
      issues.push({
        path: '$',
        rule: 'invalid-json',
        severity: 'error',
        message: parsed.error ?? 'Failed to parse UI protocol JSON payload.',
      });
      return { valid: false, sanitizedNode: null, issues, nodeCount: 0 };
    }
    rootObj = parsed.node;
  } else if (input && typeof input === 'object' && !Array.isArray(input)) {
    rootObj = input;
  } else {
    issues.push({
      path: '$',
      rule: 'invalid-root',
      severity: 'error',
      message: 'UI protocol payload must be an object.',
    });
    return { valid: false, sanitizedNode: null, issues, nodeCount: 0 };
  }

  // Unwrap OpenAI Strict Mode `{ root: MosaicUiNode }` object envelope transparently
  if (
    rootObj &&
    typeof rootObj === 'object' &&
    !('type' in rootObj) &&
    'root' in (rootObj as unknown as Record<string, unknown>)
  ) {
    const wrappedRoot = (rootObj as unknown as Record<string, unknown>).root;
    if (wrappedRoot && typeof wrappedRoot === 'object' && !Array.isArray(wrappedRoot)) {
      rootObj = wrappedRoot as MosaicUiNode;
    }
  }

  let nodeCount = 0;

  const walk = (raw: unknown, path: string, depth: number, isTrailingChild = false): MosaicUiNode | null => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      if (streaming && isTrailingChild) {
        return { type: 'Skeleton', props: { height: 28 } };
      }
      issues.push({
        path,
        rule: 'invalid-node',
        severity: 'error',
        message: 'Node must be an object.',
      });
      return null;
    }
    if (depth > maxDepth) {
      issues.push({
        path,
        rule: 'max-depth-exceeded',
        severity: 'error',
        message: `Tree depth ${depth} exceeds maxDepth (${maxDepth}).`,
      });
      return null;
    }
    nodeCount += 1;
    if (nodeCount > maxNodes) {
      issues.push({
        path,
        rule: 'max-nodes-exceeded',
        severity: 'error',
        message: `Total node count exceeded maxNodes (${maxNodes}).`,
      });
      return null;
    }

    const rec = raw as Record<string, unknown>;
    const typeName = typeof rec.type === 'string' ? rec.type.trim() : '';
    if (!typeName || !ALLOWED_SET.has(typeName)) {
      if (streaming && depth > 1 && isTrailingChild) {
        issues.push({
          path: `${path}.type`,
          rule: 'streaming-partial-node',
          severity: 'warning',
          message: `Partial streaming child "${typeName}" substituted with Skeleton placeholder.`,
        });
        return { type: 'Skeleton', props: { height: 28 } };
      }
      issues.push({
        path: `${path}.type`,
        rule: 'unknown-component',
        severity: 'error',
        message: `Component "${typeName || '(missing)'}" is not in mosaic-ui-react/protocol allowlist.`,
      });
      return null;
    }

    const sanitizedProps = sanitizeProps(
      rec.props as Record<string, unknown> | undefined,
      typeName,
      path,
      issues,
      true,
      { maxArrayLength, maxStringLength },
    );

    let sanitizedText: string | { $bind: string } | undefined;
    if (typeof rec.text === 'string') {
      if (rec.text.length > maxStringLength) {
        issues.push({
          path: `${path}.text`,
          rule: 'payload-budget-exceeded',
          severity: 'error',
          message: `Node text length (${rec.text.length}) exceeds maxStringLength (${maxStringLength}).`,
        });
      } else {
        sanitizedText = rec.text;
      }
    } else if (isProtocolBindRef(rec.text)) {
      const segs = rec.text.$bind.split('/');
      if (segs.some((s) => POISON_KEYS.has(s))) {
        issues.push({
          path: `${path}.text`,
          rule: 'blocked-prop',
          severity: 'error',
          message: 'Blocked prototype key in text $bind reference.',
        });
      } else {
        sanitizedText = { $bind: rec.text.$bind };
      }
    }

    const actionRaw = rec.action as Record<string, unknown> | undefined;
    let action: MosaicActionSpec | undefined;
    if (actionRaw && typeof actionRaw === 'object' && typeof actionRaw.name === 'string') {
      let normalizedPayload: Record<string, unknown> | undefined;
      if (actionRaw.payload && typeof actionRaw.payload === 'object' && !Array.isArray(actionRaw.payload)) {
        normalizedPayload = stripPoisonDeep(actionRaw.payload) as Record<string, unknown>;
      } else if (Array.isArray(actionRaw.payloadEntries)) {
        const entriesObj: Record<string, unknown> = {};
        for (const item of actionRaw.payloadEntries) {
          if (item && typeof item === 'object' && typeof (item as { key?: unknown }).key === 'string') {
            const k = (item as { key: string }).key;
            if (!POISON_KEYS.has(k)) entriesObj[k] = stripPoisonDeep((item as { value?: unknown }).value);
          }
        }
        if (Object.keys(entriesObj).length > 0) normalizedPayload = entriesObj;
      }

      let normalizedSetState: Record<string, unknown> | undefined;
      if (actionRaw.setState && typeof actionRaw.setState === 'object' && !Array.isArray(actionRaw.setState)) {
        normalizedSetState = stripPoisonDeep(actionRaw.setState) as Record<string, unknown>;
      } else if (Array.isArray(actionRaw.setStateEntries)) {
        const setObj: Record<string, unknown> = {};
        for (const item of actionRaw.setStateEntries) {
          if (item && typeof item === 'object' && typeof (item as { path?: unknown }).path === 'string') {
            const pKey = (item as { path: string }).path;
            if (!POISON_KEYS.has(pKey)) setObj[pKey] = stripPoisonDeep((item as { value?: unknown }).value);
          }
        }
        if (Object.keys(setObj).length > 0) normalizedSetState = setObj;
      }

      action = {
        name: actionRaw.name,
        ...(normalizedPayload ? { payload: normalizedPayload } : {}),
        ...(normalizedSetState ? { setState: normalizedSetState } : {}),
      };
    }

    let visibleWhen: ProtocolCondition | undefined;
    if (rec.visibleWhen !== undefined && rec.visibleWhen !== null) {
      if (isValidProtocolCondition(rec.visibleWhen)) {
        visibleWhen = rec.visibleWhen;
      } else {
        issues.push({
          path: `${path}.visibleWhen`,
          rule: 'invalid-prop',
          severity: 'error',
          message: 'Invalid visibleWhen condition expression.',
        });
      }
    }

    let disabledWhen: ProtocolCondition | undefined;
    if (rec.disabledWhen !== undefined && rec.disabledWhen !== null) {
      if (isValidProtocolCondition(rec.disabledWhen)) {
        disabledWhen = rec.disabledWhen;
      } else {
        issues.push({
          path: `${path}.disabledWhen`,
          rule: 'invalid-prop',
          severity: 'error',
          message: 'Invalid disabledWhen condition expression.',
        });
      }
    }

    const sanitizedState =
      rec.state && typeof rec.state === 'object' && !Array.isArray(rec.state)
        ? (stripPoisonDeep(rec.state) as Record<string, unknown>)
        : undefined;

    let sanitizedChildren: MosaicUiNode[] | undefined;
    if (Array.isArray(rec.children)) {
      sanitizedChildren = [];
      for (let i = 0; i < rec.children.length; i++) {
        const isLast = i === rec.children.length - 1;
        const child = walk(rec.children[i], `${path}.children[${i}]`, depth + 1, isLast);
        if (child) sanitizedChildren.push(child);
      }
    }

    return {
      type: typeName,
      ...(typeof rec.id === 'string' ? { id: rec.id } : {}),
      ...(typeof rec.bind === 'string' ? { bind: rec.bind } : {}),
      ...(sanitizedState ? { state: sanitizedState } : {}),
      ...(visibleWhen ? { visibleWhen } : {}),
      ...(disabledWhen ? { disabledWhen } : {}),
      ...(sanitizedProps ? { props: sanitizedProps } : {}),
      ...(sanitizedText !== undefined ? { text: sanitizedText } : {}),
      ...(action ? { action } : {}),
      ...(sanitizedChildren ? { children: sanitizedChildren } : {}),
    };
  };

  const sanitizedNode = walk(rootObj, '$', 1, false);
  return {
    valid: issues.every((i) => i.severity !== 'error') && sanitizedNode !== null,
    sanitizedNode,
    issues,
    nodeCount,
  };
}
