import type { MosaicUiNode } from './schema';

export type Rfc6902OpName = 'replace' | 'add' | 'remove' | 'move' | 'copy' | 'test';

export interface ProtocolPatchOp {
  op: Rfc6902OpName;
  path: string;
  from?: string;
  value?: unknown;
}

const POISON_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype']);
const VALID_OPS = new Set<string>(['replace', 'add', 'remove', 'move', 'copy', 'test']);

export function deepJsonEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepJsonEqual(a[i], b[i])) return false;
    }
    return true;
  }
  if (typeof a === 'object') {
    if (Array.isArray(b)) return false;
    const aObj = a as Record<string, unknown>;
    const bObj = b as Record<string, unknown>;
    const aKeys = Object.keys(aObj);
    const bKeys = Object.keys(bObj);
    if (aKeys.length !== bKeys.length) return false;
    for (const k of aKeys) {
      if (!Object.prototype.hasOwnProperty.call(bObj, k)) return false;
      if (!deepJsonEqual(aObj[k], bObj[k])) return false;
    }
    return true;
  }
  return false;
}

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

export function cloneCleanJson<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => cloneCleanJson(item)) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!POISON_SEGMENTS.has(k)) {
        out[k] = cloneCleanJson(v);
      }
    }
    return out as T;
  }
  return value;
}

function readJsonPointer(target: unknown, segments: readonly string[], rawPath: string): unknown {
  let cur: unknown = target;
  for (const seg of segments) {
    if (POISON_SEGMENTS.has(seg)) {
      throw new Error(`Blocked prototype pollution segment "${seg}" in path "${rawPath}".`);
    }
    if (Array.isArray(cur)) {
      const idx = Number.parseInt(seg, 10);
      if (!Number.isInteger(idx) || String(idx) !== seg || idx < 0 || idx >= cur.length) {
        throw new Error(`Path "${rawPath}" does not exist (invalid array index "${seg}").`);
      }
      cur = cur[idx];
    } else if (cur && typeof cur === 'object') {
      if (!Object.prototype.hasOwnProperty.call(cur, seg)) {
        throw new Error(`Path "${rawPath}" does not exist (missing key "${seg}").`);
      }
      cur = (cur as Record<string, unknown>)[seg];
    } else {
      throw new Error(`Path "${rawPath}" cannot traverse non-container value.`);
    }
  }
  return cur;
}

function isProperPrefix(prefix: readonly string[], candidate: readonly string[]): boolean {
  if (prefix.length >= candidate.length) return false;
  for (let i = 0; i < prefix.length; i++) {
    if (prefix[i] !== candidate[i]) return false;
  }
  return true;
}

function applyJsonPointerOp(
  target: unknown,
  segments: readonly string[],
  op: 'add' | 'replace' | 'remove',
  value: unknown,
  strictRemove = false,
): unknown {
  if (segments.length === 0) {
    if (op === 'remove') throw new Error('Cannot remove root protocol document.');
    return cloneCleanJson(value);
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
      nextArr.push(cloneCleanJson(value));
      return nextArr;
    }
    const idx = Number.parseInt(head, 10);
    if (!Number.isInteger(idx) || String(idx) !== head || idx < 0) {
      throw new Error(`Invalid array index "${head}" in protocol patch path.`);
    }
    if (rest.length === 0) {
      if (op === 'add') {
        if (idx > nextArr.length) throw new Error(`Array index ${idx} out of bounds.`);
        nextArr.splice(idx, 0, cloneCleanJson(value));
      } else if (op === 'replace') {
        if (idx >= nextArr.length) throw new Error(`Array index ${idx} out of bounds.`);
        nextArr[idx] = cloneCleanJson(value);
      } else {
        if (idx >= nextArr.length) throw new Error(`Array index ${idx} out of bounds.`);
        nextArr.splice(idx, 1);
      }
      return nextArr;
    }
    if (idx >= nextArr.length) throw new Error(`Array index ${idx} out of bounds.`);
    nextArr[idx] = applyJsonPointerOp(nextArr[idx], rest, op, value, strictRemove);
    return nextArr;
  }

  const baseObj: Record<string, unknown> =
    target && typeof target === 'object' ? { ...(target as Record<string, unknown>) } : {};

  if (rest.length === 0) {
    if (op === 'remove') {
      if (strictRemove && !Object.prototype.hasOwnProperty.call(baseObj, head)) {
        throw new Error(`Cannot remove missing key "${head}".`);
      }
      delete baseObj[head];
      return baseObj;
    }
    if (op === 'replace') {
      if (strictRemove && !Object.prototype.hasOwnProperty.call(baseObj, head)) {
        throw new Error(`Cannot replace missing key "${head}".`);
      }
      if (!(head in baseObj) && !(target && typeof target === 'object')) {
        throw new Error(`Cannot replace missing key "${head}" on non-object target.`);
      }
    }
    baseObj[head] = cloneCleanJson(value);
    return baseObj;
  }

  const childTarget = Object.prototype.hasOwnProperty.call(baseObj, head) ? baseObj[head] : {};
  baseObj[head] = applyJsonPointerOp(childTarget, rest, op, value, strictRemove);
  return baseObj;
}

function applySinglePointerStep(
  doc: unknown,
  step: ProtocolPatchOp,
  strictRemove = false,
): unknown {
  if (step.op === 'test') {
    const segs = decodePointerSegments(step.path);
    const actual = readJsonPointer(doc, segs, step.path);
    if (!deepJsonEqual(actual, step.value)) {
      throw new Error(`RFC-6902 test op failed at "${step.path}".`);
    }
    return doc;
  }

  if (step.op === 'copy') {
    if (typeof step.from !== 'string') {
      throw new Error('RFC-6902 "copy" op requires a string "from" path.');
    }
    const fromSegs = decodePointerSegments(step.from);
    const toSegs = decodePointerSegments(step.path);
    const copied = cloneCleanJson(readJsonPointer(doc, fromSegs, step.from));
    return applyJsonPointerOp(doc, toSegs, 'add', copied, strictRemove);
  }

  if (step.op === 'move') {
    if (typeof step.from !== 'string') {
      throw new Error('RFC-6902 "move" op requires a string "from" path.');
    }
    const fromSegs = decodePointerSegments(step.from);
    const toSegs = decodePointerSegments(step.path);
    if (isProperPrefix(fromSegs, toSegs)) {
      throw new Error(`RFC-6902 "move" cannot move "${step.from}" into its own child "${step.path}".`);
    }
    const moved = cloneCleanJson(readJsonPointer(doc, fromSegs, step.from));
    if (fromSegs.length === toSegs.length && fromSegs.every((s, i) => s === toSegs[i])) {
      return doc;
    }
    const removed = applyJsonPointerOp(doc, fromSegs, 'remove', undefined, true);
    return applyJsonPointerOp(removed, toSegs, 'add', moved, strictRemove);
  }

  const segments = decodePointerSegments(step.path);
  return applyJsonPointerOp(doc, segments, step.op, step.value, strictRemove);
}

function findNodeById(node: MosaicUiNode, targetId: string): MosaicUiNode | null {
  if (node.id === targetId) return node;
  if (!Array.isArray(node.children)) return null;
  for (const child of node.children) {
    const found = findNodeById(child, targetId);
    if (found) return found;
  }
  return null;
}

function patchNodeById(
  node: MosaicUiNode,
  targetId: string,
  relativeSegments: readonly string[],
  op: 'add' | 'replace' | 'remove',
  value: unknown,
): { node: MosaicUiNode | null; matched: boolean } {
  if (node.id === targetId) {
    if (relativeSegments.length === 0) {
      if (op === 'remove') return { node: null, matched: true };
      const replaced = cloneCleanJson(value);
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

function parseAtIdPointer(pointer: string): { targetId: string; subSegments: string[] } {
  const rest = pointer.slice(4);
  const slashIdx = rest.indexOf('/');
  const rawId = slashIdx === -1 ? rest : rest.slice(0, slashIdx);
  const targetId = rawId.replace(/~1/g, '/').replace(/~0/g, '~');
  if (!targetId || POISON_SEGMENTS.has(targetId)) {
    throw new Error(`Invalid @id target "${targetId}" in protocol patch path.`);
  }
  const subSegments = slashIdx === -1 ? [] : decodePointerSegments(rest.slice(slashIdx));
  return { targetId, subSegments };
}

/**
 * Applies atomic RFC-6902 JSON Patch operations (`add`, `remove`, `replace`, `move`, `copy`, `test`)
 * against a pure JSON state dictionary. Throws without mutating the input if any op fails.
 */
export function applyStateJsonPatch(
  state: Record<string, unknown>,
  ops: readonly ProtocolPatchOp[],
): Record<string, unknown> {
  let current: unknown = cloneCleanJson(state);
  for (const step of ops) {
    if (!step || typeof step !== 'object' || typeof step.path !== 'string') {
      throw new Error('Each RFC-6902 state patch operation must specify op and path.');
    }
    if (!VALID_OPS.has(step.op)) {
      throw new Error(`Unsupported RFC-6902 op "${String((step as { op?: unknown }).op)}".`);
    }
    current = applySinglePointerStep(current, step, true);
    if (!current || typeof current !== 'object' || Array.isArray(current)) {
      throw new Error('State root must remain a JSON object after RFC-6902 patch.');
    }
  }
  return current as Record<string, unknown>;
}

/**
 * Applies atomic RFC-6902 incremental updates (`add`, `remove`, `replace`, `move`, `copy`, `test`)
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
    if (!VALID_OPS.has(step.op)) {
      throw new Error(`Unsupported protocol patch op "${String((step as { op?: unknown }).op)}".`);
    }
    if (step.path.startsWith('@id/')) {
      const { targetId, subSegments } = parseAtIdPointer(step.path);
      if (step.op === 'test') {
        const found = findNodeById(current, targetId);
        if (!found) throw new Error(`Protocol node id "${targetId}" was not found for test.`);
        const actual = readJsonPointer(found, subSegments, step.path);
        if (!deepJsonEqual(actual, step.value)) {
          throw new Error(`RFC-6902 test op failed at "${step.path}".`);
        }
        continue;
      }
      if (step.op === 'move' || step.op === 'copy') {
        if (typeof step.from !== 'string') {
          throw new Error(`RFC-6902 "${step.op}" op requires a string "from" path.`);
        }
        let sourceVal: unknown;
        if (step.from.startsWith('@id/')) {
          const parsedFrom = parseAtIdPointer(step.from);
          const foundFrom = findNodeById(current, parsedFrom.targetId);
          if (!foundFrom) throw new Error(`Protocol node id "${parsedFrom.targetId}" was not found.`);
          sourceVal = cloneCleanJson(readJsonPointer(foundFrom, parsedFrom.subSegments, step.from));
          if (step.op === 'move') {
            const removed = patchNodeById(current, parsedFrom.targetId, parsedFrom.subSegments, 'remove', undefined);
            if (!removed.matched || !removed.node) {
              throw new Error(`Cannot remove source node "${step.from}" during move.`);
            }
            current = removed.node;
          }
        } else {
          const fromSegs = decodePointerSegments(step.from);
          sourceVal = cloneCleanJson(readJsonPointer(current, fromSegs, step.from));
          if (step.op === 'move') {
            current = applyJsonPointerOp(current, fromSegs, 'remove', undefined, true) as MosaicUiNode;
          }
        }
        const added = patchNodeById(current, targetId, subSegments, 'add', sourceVal);
        if (!added.matched || !added.node) {
          throw new Error(`Protocol node id "${targetId}" was not found for patch "${step.path}".`);
        }
        current = added.node;
        continue;
      }
      const patched = patchNodeById(current, targetId, subSegments, step.op, step.value);
      if (!patched.matched || !patched.node) {
        throw new Error(`Protocol node id "${targetId}" was not found for patch "${step.path}".`);
      }
      current = patched.node;
    } else {
      const updated = applySinglePointerStep(current, step, false);
      if (!updated || typeof updated !== 'object' || Array.isArray(updated)) {
        throw new Error('Protocol root must remain a valid MosaicUiNode object.');
      }
      current = updated as MosaicUiNode;
    }
  }
  return current;
}
