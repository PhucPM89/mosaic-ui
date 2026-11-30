import { applyProtocolSetState, getProtocolStatePath, setProtocolStatePath } from './expressions';
import { applyStateJsonPatch, cloneCleanJson, type ProtocolPatchOp } from './patch';

export type ProtocolStoreListener = (state: Record<string, unknown>) => void;

export interface ProtocolStateStore {
  getState: () => Record<string, unknown>;
  getPath: (path: string) => unknown;
  setPath: (path: string, nextValue: unknown) => Record<string, unknown>;
  setMany: (setStateMap: Record<string, unknown>) => Record<string, unknown>;
  replaceSnapshot: (snapshot: Record<string, unknown>) => Record<string, unknown>;
  applyDelta: (ops: readonly ProtocolPatchOp[]) => Record<string, unknown>;
  subscribe: (listener: ProtocolStoreListener) => () => void;
}

/**
 * Pure zero-React reactive state store for `mosaic-ui-react/protocol/engine`.
 * Keeps interactive user state cleanly decoupled from UI AST patches while supporting
 * full-replacement AG-UI `STATE_SNAPSHOT` and atomic RFC-6902 `STATE_DELTA`.
 */
export function createProtocolStore(
  initialState: Record<string, unknown> = {},
): ProtocolStateStore {
  let state: Record<string, unknown> = cloneCleanJson(initialState);
  const listeners = new Set<ProtocolStoreListener>();

  const emit = () => {
    for (const listener of listeners) {
      listener(state);
    }
  };

  return {
    getState: () => state,
    getPath: (path: string) => getProtocolStatePath(state, path),
    setPath: (path: string, nextValue: unknown) => {
      state = setProtocolStatePath(state, path, cloneCleanJson(nextValue));
      emit();
      return state;
    },
    setMany: (setStateMap: Record<string, unknown>) => {
      state = applyProtocolSetState(state, setStateMap);
      emit();
      return state;
    },
    replaceSnapshot: (snapshot: Record<string, unknown>) => {
      state = cloneCleanJson(snapshot);
      emit();
      return state;
    },
    applyDelta: (ops: readonly ProtocolPatchOp[]) => {
      // Atomic: if any op (including `test`) fails, `state` stays untouched
      const next = applyStateJsonPatch(state, ops);
      state = next;
      emit();
      return state;
    },
    subscribe: (listener: ProtocolStoreListener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
