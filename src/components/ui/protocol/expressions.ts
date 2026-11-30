export interface ProtocolExprLeaf {
  op: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'truthy' | 'not';
  path: string;
  value?: unknown;
}

export interface ProtocolExprGroup {
  op: 'and' | 'or';
  rules: readonly ProtocolCondition[];
}

export type ProtocolCondition = ProtocolExprLeaf | ProtocolExprGroup;

const POISON_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype']);
const LEAF_OPS = new Set(['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'truthy', 'not']);

function toStateSegments(rawPath: string): string[] {
  const trimmed = rawPath.trim();
  const normalized = trimmed.startsWith('/state/')
    ? trimmed.slice(7)
    : trimmed === '/state'
      ? ''
      : trimmed.startsWith('/')
        ? trimmed.slice(1)
        : trimmed;
  if (!normalized) return [];
  return normalized
    .split('/')
    .map((s) => s.replace(/~1/g, '/').replace(/~0/g, '~'))
    .filter((s) => s.length > 0 && !POISON_SEGMENTS.has(s));
}

export function getProtocolStatePath(
  state: Record<string, unknown> | undefined,
  rawPath: string,
): unknown {
  if (!state || typeof rawPath !== 'string') return undefined;
  const segs = toStateSegments(rawPath);
  let cur: unknown = state;
  for (const seg of segs) {
    if (!cur || typeof cur !== 'object') return undefined;
    if (Array.isArray(cur)) {
      const idx = Number.parseInt(seg, 10);
      if (!Number.isInteger(idx) || idx < 0 || idx >= cur.length) return undefined;
      cur = cur[idx];
    } else {
      if (!Object.prototype.hasOwnProperty.call(cur, seg)) return undefined;
      cur = (cur as Record<string, unknown>)[seg];
    }
  }
  return cur;
}

export function setProtocolStatePath(
  state: Record<string, unknown>,
  rawPath: string,
  nextValue: unknown,
): Record<string, unknown> {
  const segs = toStateSegments(rawPath);
  if (segs.length === 0) return state;

  const updateAt = (cur: unknown, idx: number): unknown => {
    const key = segs[idx];
    if (POISON_SEGMENTS.has(key)) return cur;
    if (Array.isArray(cur) && /^\d+$/.test(key)) {
      const arrIdx = Number.parseInt(key, 10);
      if (arrIdx >= 0 && arrIdx <= cur.length) {
        const copy = cur.slice();
        copy[arrIdx] =
          idx === segs.length - 1 ? nextValue : updateAt(copy[arrIdx], idx + 1);
        return copy;
      }
    }
    const base: Record<string, unknown> =
      cur && typeof cur === 'object' && !Array.isArray(cur)
        ? { ...(cur as Record<string, unknown>) }
        : {};
    if (idx === segs.length - 1) {
      base[key] = nextValue;
      return base;
    }
    const existing = Object.prototype.hasOwnProperty.call(base, key) ? base[key] : undefined;
    base[key] = updateAt(existing, idx + 1);
    return base;
  };

  return updateAt(state, 0) as Record<string, unknown>;
}

export function isProtocolBindRef(v: unknown): v is { $bind: string } {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const keys = Object.keys(v);
  return keys.length === 1 && keys[0] === '$bind' && typeof (v as { $bind?: unknown }).$bind === 'string';
}

export function isValidProtocolCondition(expr: unknown, depth = 0): expr is ProtocolCondition {
  if (depth > 16 || !expr || typeof expr !== 'object' || Array.isArray(expr)) return false;
  const rec = expr as Record<string, unknown>;
  if (typeof rec.op !== 'string') return false;
  if (rec.op === 'and' || rec.op === 'or') {
    return (
      Array.isArray(rec.rules) &&
      rec.rules.every((child) => isValidProtocolCondition(child, depth + 1))
    );
  }
  if (LEAF_OPS.has(rec.op) && typeof rec.path === 'string' && rec.path.trim().length > 0) {
    return toStateSegments(rec.path).length > 0 || rec.path === '/state';
  }
  return false;
}

export function evaluateProtocolCondition(
  expr: ProtocolCondition | undefined,
  state: Record<string, unknown>,
  depth = 0,
): boolean {
  if (!expr || depth > 16) return true;
  if ('rules' in expr) {
    return expr.op === 'and'
      ? expr.rules.every((r) => evaluateProtocolCondition(r, state, depth + 1))
      : expr.rules.some((r) => evaluateProtocolCondition(r, state, depth + 1));
  }
  const actual = getProtocolStatePath(state, expr.path);
  const target = isProtocolBindRef(expr.value)
    ? getProtocolStatePath(state, expr.value.$bind)
    : expr.value;

  switch (expr.op) {
    case 'truthy':
      return Boolean(actual);
    case 'not':
      return !actual;
    case 'eq':
      return actual === target;
    case 'neq':
      return actual !== target;
    case 'gt':
      return typeof actual === 'number' && typeof target === 'number' && actual > target;
    case 'gte':
      return typeof actual === 'number' && typeof target === 'number' && actual >= target;
    case 'lt':
      return typeof actual === 'number' && typeof target === 'number' && actual < target;
    case 'lte':
      return typeof actual === 'number' && typeof target === 'number' && actual <= target;
    case 'in':
      return Array.isArray(target) && target.includes(actual);
    default:
      return false;
  }
}

export function resolveBoundProps(
  props: Record<string, unknown> | undefined,
  state: Record<string, unknown>,
  forceDisabled = false,
): Record<string, unknown> | undefined {
  if (!props && !forceDisabled) return props;
  const out: Record<string, unknown> = {};
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (isProtocolBindRef(v)) {
        out[k] = getProtocolStatePath(state, v.$bind);
      } else {
        out[k] = v;
      }
    }
  }
  if (forceDisabled) out.disabled = true;
  return out;
}

export function applyProtocolSetState(
  state: Record<string, unknown>,
  setStateMap: Record<string, unknown>,
): Record<string, unknown> {
  let next = state;
  for (const [rawPath, spec] of Object.entries(setStateMap)) {
    if (POISON_SEGMENTS.has(rawPath)) continue;
    let resolvedValue = spec;
    if (spec && typeof spec === 'object' && !Array.isArray(spec)) {
      const rec = spec as Record<string, unknown>;
      if (typeof rec.$toggle === 'string') {
        resolvedValue = !Boolean(getProtocolStatePath(next, rec.$toggle));
      } else if (isProtocolBindRef(rec)) {
        resolvedValue = getProtocolStatePath(next, rec.$bind);
      }
    }
    next = setProtocolStatePath(next, rawPath, resolvedValue);
  }
  return next;
}
