import type { MosaicUiNode } from './schema';

export interface ProtocolPatchOp {
  op: 'replace' | 'add' | 'remove';
  path: string;
  value?: unknown;
}

const POISON_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype']);

function decodePointerSegments(pointer: string): string[] {
  if (pointer === '' || pointer === '/') return [];
  if (!pointer.startsWith('/')) {
    throw new Error(`Invalid protocol patch path "${pointer}": expected leading "/" or "@id/".`);
  }
  const segments = pointer
    .slice(1)
    .split('/')
    .map((seg) => seg.replace(/~1/g, '/').replace(/~0/g, '~'));
  for (const seg of segments) {
    if (POISON_SEGMENTS.has(seg)) {
      throw new Error(`Blocked prototype pollution segment "${seg}" in protocol patch path.`);
    }
  }
  return segments;
}

function cloneJsonValue<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => cloneJsonValue(item)) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!POISON_SEGMENTS.has(k)) {
        out[k] = cloneJsonValue(v);
      }
    }
    return out as T;
  }
  return value;
}

function applyJsonPointerOp(
  target: unknown,
  segments: readonly string[],
  op: ProtocolPatchOp['op'],
  value: unknown,
): unknown {
  if (segments.length === 0) {
    if (op === 'remove') throw new Error('Cannot remove root protocol node.');
    return cloneJsonValue(value);
  }
  const [head, ...rest] = segments;
  if (POISON_SEGMENTS.has(head)) {
    throw new Error(`Blocked prototype pollution segment "${head}" in protocol patch path.`);
  }

  if (Array.isArray(target)) {
    const nextArr = [...target];
    if (head === '-') {
      if (op !== 'add' || rest.length > 0) {
        throw new Error('Pointer "-" is only valid as trailing segment for "add".');
      }
      nextArr.push(cloneJsonValue(value));
      return nextArr;
    }
    const idx = Number.parseInt(head, 10);
    if (!Number.isInteger(idx) || String(idx) !== head || idx < 0) {
      throw new Error(`Invalid array index "${head}" in protocol patch path.`);
    }
    if (rest.length === 0) {
      if (op === 'add') {
        if (idx > nextArr.length) throw new Error(`Array index ${idx} out of bounds.`);
        nextArr.splice(idx, 0, cloneJsonValue(value));
      } else if (op === 'replace') {
        if (idx >= nextArr.length) throw new Error(`Array index ${idx} out of bounds.`);
        nextArr[idx] = cloneJsonValue(value);
      } else {
        if (idx >= nextArr.length) throw new Error(`Array index ${idx} out of bounds.`);
        nextArr.splice(idx, 1);
      }
      return nextArr;
    }
    if (idx >= nextArr.length) throw new Error(`Array index ${idx} out of bounds.`);
    nextArr[idx] = applyJsonPointerOp(nextArr[idx], rest, op, value);
    return nextArr;
  }

  const baseObj: Record<string, unknown> =
    target && typeof target === 'object' ? { ...(target as Record<string, unknown>) } : {};

  if (rest.length === 0) {
    if (op === 'remove') {
      delete baseObj[head];
      return baseObj;
    }
    if (op === 'replace' && !(head in baseObj) && !(target && typeof target === 'object')) {
      throw new Error(`Cannot replace missing key "${head}" on non-object target.`);
    }
    baseObj[head] = cloneJsonValue(value);
    return baseObj;
  }

  const childTarget = Object.prototype.hasOwnProperty.call(baseObj, head) ? baseObj[head] : {};
  baseObj[head] = applyJsonPointerOp(childTarget, rest, op, value);
  return baseObj;
}

function patchNodeById(
  node: MosaicUiNode,
  targetId: string,
  relativeSegments: readonly string[],
  op: ProtocolPatchOp['op'],
  value: unknown,
): { node: MosaicUiNode | null; matched: boolean } {
  if (node.id === targetId) {
    if (relativeSegments.length === 0) {
      if (op === 'remove') return { node: null, matched: true };
      const replaced = cloneJsonValue(value);
      if (!replaced || typeof replaced !== 'object' || Array.isArray(replaced)) {
        throw new Error('Replacing a protocol node via @id requires a MosaicUiNode object.');
      }
      return { node: replaced as MosaicUiNode, matched: true };
    }
    const updated = applyJsonPointerOp(node, relativeSegments, op, value) as MosaicUiNode;
    return { node: updated, matched: true };
  }

  if (!Array.isArray(node.children) || node.children.length === 0) {
    return { node, matched: false };
  }

  let anyMatched = false;
  const nextChildren: MosaicUiNode[] = [];
  for (const child of node.children) {
    const res = patchNodeById(child, targetId, relativeSegments, op, value);
    if (res.matched) anyMatched = true;
    if (res.node !== null) nextChildren.push(res.node);
  }
  if (!anyMatched) return { node, matched: false };
  return {
    node: { ...node, children: nextChildren },
    matched: true,
  };
}

/**
 * Applies deterministic RFC-6902-style incremental updates (`replace`, `add`, `remove`)
 * using either JSON Pointer paths (`/children/0/props/status`) or node-ID pointers
 * (`@id/tool-1/props/status`) while blocking prototype pollution keys.
 */
export function applyProtocolPatch(
  root: MosaicUiNode,
  ops: readonly ProtocolPatchOp[],
): MosaicUiNode {
  let current = root;
  for (const step of ops) {
    if (!step || typeof step !== 'object' || typeof step.path !== 'string') {
      throw new Error('Each protocol patch operation must specify op and path.');
    }
    if (step.op !== 'replace' && step.op !== 'add' && step.op !== 'remove') {
      throw new Error(`Unsupported protocol patch op "${String((step as { op?: unknown }).op)}".`);
    }
    if (step.path.startsWith('@id/')) {
      const rest = step.path.slice(4);
      const slashIdx = rest.indexOf('/');
      const rawId = slashIdx === -1 ? rest : rest.slice(0, slashIdx);
      const targetId = rawId.replace(/~1/g, '/').replace(/~0/g, '~');
      if (!targetId || POISON_SEGMENTS.has(targetId)) {
        throw new Error(`Invalid @id target "${targetId}" in protocol patch path.`);
      }
      const subSegments = slashIdx === -1 ? [] : decodePointerSegments(rest.slice(slashIdx));
      const patched = patchNodeById(current, targetId, subSegments, step.op, step.value);
      if (!patched.matched || !patched.node) {
        throw new Error(`Protocol node id "${targetId}" was not found for patch "${step.path}".`);
      }
      current = patched.node;
    } else {
      const segments = decodePointerSegments(step.path);
      const updated = applyJsonPointerOp(current, segments, step.op, step.value);
      if (!updated || typeof updated !== 'object' || Array.isArray(updated)) {
        throw new Error('Protocol root must remain a valid MosaicUiNode object.');
      }
      current = updated as MosaicUiNode;
    }
  }
  return current;
}
