import { normalizeBridgeMessage } from './adapters';
import { applyProtocolPatch, cloneCleanJson, type ProtocolPatchOp } from './patch';
import type { MosaicUiNode } from './schema';
import { createProtocolStore, type ProtocolStateStore } from './store';

export interface SseParseResult {
  events: unknown[];
  remainder: string;
}

/**
 * Parses incremental Server-Sent Events (`data: {...}\n\n`) or newline-delimited JSON (NDJSON)
 * chunks from AG-UI, A2UI, or LLM streaming endpoints without losing split UTF-8 frames.
 */
export function parseProtocolStreamChunk(chunk: string, carry = ''): SseParseResult {
  const combined = carry + chunk;
  const lines = combined.split(/\r?\n/);
  const remainder = lines.pop() ?? '';
  const events: unknown[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith(':') || trimmed.startsWith('event:') || trimmed.startsWith('id:')) {
      continue;
    }
    const payload = trimmed.startsWith('data:') ? trimmed.slice(5).trim() : trimmed;
    if (!payload || payload === '[DONE]') continue;
    try {
      events.push(JSON.parse(payload));
    } catch {
      // Ignore malformed / partial non-JSON lines safely
    }
  }
  return { events, remainder };
}

export interface ProtocolSessionSnapshot {
  node: MosaicUiNode | null;
  partialJson?: string;
  streaming: boolean;
  state: Record<string, unknown>;
}

export interface ProtocolSession {
  store: ProtocolStateStore;
  getSnapshot: () => ProtocolSessionSnapshot;
  ingestEvent: (rawEvent: unknown) => ProtocolSessionSnapshot;
  ingestChunk: (chunk: string) => ProtocolSessionSnapshot;
  flush: () => ProtocolSessionSnapshot;
  subscribe: (listener: (snapshot: ProtocolSessionSnapshot) => void) => () => void;
}

export interface ProtocolSessionOptions {
  onError?: (detail: { code: string; message: string }) => void;
}

function isStatePatchPath(path: string): boolean {
  return path === '/state' || path.startsWith('/state/');
}

function stripStatePatchPrefix(path: string): string {
  if (path === '/state') return '/';
  return path.startsWith('/state/') ? path.slice(6) : path;
}

/**
 * Pure zero-React stateful protocol session that ingests AG-UI SSE (`STATE_SNAPSHOT`, `STATE_DELTA`),
 * A2UI NDJSON (`updateComponents`, `updateDataModel`), SEP-1865, and `mosaic:*` events into a
 * referentially stable snapshot (safe for `useSyncExternalStore`) + `ProtocolStateStore`.
 */
export function createProtocolSession(
  initialNode: MosaicUiNode | null = null,
  initialState?: Record<string, unknown>,
  options: ProtocolSessionOptions = {},
): ProtocolSession {
  const store = createProtocolStore(initialState ?? initialNode?.state ?? {});
  let node: MosaicUiNode | null = initialNode;
  let partialJson: string | undefined;
  let streaming = false;
  let carry = '';
  const listeners = new Set<(snap: ProtocolSessionSnapshot) => void>();

  const buildSnapshot = (): ProtocolSessionSnapshot => ({
    node,
    ...(partialJson !== undefined ? { partialJson } : {}),
    streaming,
    state: store.getState(),
  });

  let cachedSnapshot: ProtocolSessionSnapshot = buildSnapshot();
  const getSnapshot = (): ProtocolSessionSnapshot => cachedSnapshot;

  const emit = () => {
    cachedSnapshot = buildSnapshot();
    for (const listener of listeners) listener(cachedSnapshot);
    return cachedSnapshot;
  };

  store.subscribe(() => {
    emit();
  });

  const reportError = (code: string, err: unknown) => {
    options.onError?.({
      code,
      message: err instanceof Error ? err.message : String(err),
    });
  };

  const ingestEvent = (rawEvent: unknown): ProtocolSessionSnapshot => {
    const cmd = normalizeBridgeMessage(rawEvent);
    if (!cmd) return getSnapshot();
    if (cmd.kind === 'error') {
      options.onError?.({ code: cmd.code, message: cmd.message });
      return getSnapshot();
    }
    if (cmd.kind === 'state_snapshot') {
      store.replaceSnapshot(cmd.snapshot);
      return getSnapshot();
    }
    if (cmd.kind === 'state_delta') {
      try {
        store.applyDelta(cmd.ops);
      } catch (err) {
        reportError('invalid_state_delta', err);
      }
      return getSnapshot();
    }
    if (cmd.kind === 'render') {
      if (typeof cmd.partialJson === 'string') {
        partialJson = cmd.partialJson;
        node = null;
      } else if (cmd.node && typeof cmd.node === 'object') {
        node = cmd.node;
        partialJson = undefined;
        if (cmd.node.state) {
          store.replaceSnapshot(cloneCleanJson(cmd.node.state));
        } else if (cmd.preserveState === false) {
          store.replaceSnapshot({});
        }
      } else {
        node = null;
        partialJson = undefined;
      }
      if (typeof cmd.streaming === 'boolean') streaming = cmd.streaming;
      return emit();
    }
    if (cmd.kind === 'patch') {
      const stateOps: ProtocolPatchOp[] = [];
      const uiOps: ProtocolPatchOp[] = [];
      for (const op of cmd.ops) {
        if (isStatePatchPath(op.path)) {
          stateOps.push({
            ...op,
            path: stripStatePatchPrefix(op.path),
            ...(op.from && isStatePatchPath(op.from)
              ? { from: stripStatePatchPrefix(op.from) }
              : {}),
          });
        } else {
          uiOps.push(op);
        }
      }
      if (uiOps.length > 0 && node) {
        try {
          node = applyProtocolPatch(node, uiOps);
          partialJson = undefined;
        } catch (err) {
          reportError('invalid_patch', err);
        }
      }
      if (stateOps.length > 0) {
        try {
          store.applyDelta(stateOps);
        } catch (err) {
          reportError('invalid_patch', err);
        }
      }
      return emit();
    }
    return getSnapshot();
  };

  const ingestChunk = (chunk: string): ProtocolSessionSnapshot => {
    const { events, remainder } = parseProtocolStreamChunk(chunk, carry);
    carry = remainder;
    for (const evt of events) ingestEvent(evt);
    return getSnapshot();
  };

  const flush = (): ProtocolSessionSnapshot => {
    if (!carry.trim()) return getSnapshot();
    const { events } = parseProtocolStreamChunk('\n', carry);
    carry = '';
    for (const evt of events) ingestEvent(evt);
    return getSnapshot();
  };

  return {
    store,
    getSnapshot,
    ingestEvent,
    ingestChunk,
    flush,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/**
 * Consumes a Web `ReadableStream<Uint8Array | string>` (e.g. `fetch(url).body`) into a
 * `ProtocolSession` with UTF-8 streaming decode and cooperative `AbortSignal` cancellation.
 */
export async function connectProtocolStream(
  session: ProtocolSession,
  stream: ReadableStream<Uint8Array | string>,
  options: { signal?: AbortSignal } = {},
): Promise<ProtocolSessionSnapshot> {
  const reader = stream.getReader();
  const decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
  const onAbort = () => {
    void reader.cancel().catch(() => {});
  };
  if (options.signal?.aborted) {
    onAbort();
    return session.getSnapshot();
  }
  options.signal?.addEventListener('abort', onAbort, { once: true });
  try {
    while (true) {
      if (options.signal?.aborted) break;
      const { value, done } = await reader.read();
      if (done) break;
      if (typeof value === 'string') {
        session.ingestChunk(value);
      } else if (value && decoder) {
        session.ingestChunk(decoder.decode(value, { stream: true }));
      }
    }
    if (decoder) {
      const tail = decoder.decode();
      if (tail) session.ingestChunk(tail);
    }
    return session.flush();
  } finally {
    options.signal?.removeEventListener('abort', onAbort);
    reader.releaseLock();
  }
}
