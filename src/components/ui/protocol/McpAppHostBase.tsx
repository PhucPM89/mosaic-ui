'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  formatMcpAppsActionNotification,
  formatMcpAppsInitializeRequest,
  formatMcpAppsSizeChangedNotification,
  formatMcpAppsToolCallRequest,
  mapHostCssVariablesToMosaicStyle,
  normalizeBridgeMessage,
} from './adapters';
import type { MosaicRendererProps } from './core';
import {
  applyProtocolPatch,
  applyStateJsonPatch,
  cloneCleanJson,
  deepJsonEqual,
  type ProtocolPatchOp,
} from './patch';
import { parseStreamingUiJson, type MosaicActionEvent, type MosaicUiNode } from './schema';
import type { ProtocolSession, ProtocolSessionSnapshot } from './stream';

/**
 * React hook subscribing cleanly to a `createProtocolSession()` instance via `useSyncExternalStore`.
 */
export function useProtocolSession(session: ProtocolSession): ProtocolSessionSnapshot {
  return useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
}

export interface McpHostRpcContextValue {
  /** Invokes an MCP tool on the parent Host via JSON-RPC 2.0 `tools/call` and awaits the result. */
  callTool: (
    name: string,
    args?: Record<string, unknown>,
    timeoutMs?: number,
  ) => Promise<unknown>;
  /** Latest tool arguments delivered by `ui/notifications/tool-input` or `tool-input-partial`. */
  toolInput: Record<string, unknown> | null;
  /** True while tool arguments are still streaming via `tool-input-partial`. */
  isPartialToolInput: boolean;
  /** True after the Host sends `ui/resource-teardown`. */
  tornDown: boolean;
}

export const McpHostRpcContext = createContext<McpHostRpcContextValue | null>(null);

export function useMcpHost(): McpHostRpcContextValue | null {
  return useContext(McpHostRpcContext);
}

export interface McpAppHostProps {
  initialNode?: MosaicUiNode | null;
  initialPartialJson?: string;
  streaming?: boolean;
  /** Origin filter for postMessage MCP App bridge (`*` allows parent/webview host in dev). */
  targetOrigin?: string;
  /** Optional explicit allowlist of trusted parent message origins. */
  allowedOrigins?: readonly string[];
  /** Allows messages from arbitrary cross-origin windows (unsafe; dev only). Defaults to false. */
  allowAnyOrigin?: boolean;
  surface?: 'light' | 'dark';
  dir?: 'ltr' | 'rtl';
  /** Optional children rendered inside `McpHostRpcContext` alongside the protocol renderer. */
  children?: ReactNode;
  onAction?: (event: MosaicActionEvent) => void;
  onError?: (detail: { code: string; message: string }) => void;
  onToolInput?: (args: Record<string, unknown>, meta: { partial: boolean }) => void;
  onToolCancelled?: (reason?: string) => void;
  onTeardown?: () => void;
  className?: string;
  style?: CSSProperties;
}

interface VsCodeWebviewApi {
  postMessage: (message: unknown) => void;
}

interface PendingRpcEntry {
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
  timer: ReturnType<typeof setTimeout>;
}

function getVsCodeApi(): VsCodeWebviewApi | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & {
    __MOSAIC_VSCODE_API__?: VsCodeWebviewApi;
    acquireVsCodeApi?: () => VsCodeWebviewApi;
  };
  if (win.__MOSAIC_VSCODE_API__ && typeof win.__MOSAIC_VSCODE_API__.postMessage === 'function') {
    return win.__MOSAIC_VSCODE_API__;
  }
  const acquire = win.acquireVsCodeApi;
  if (typeof acquire === 'function') {
    try {
      const api = acquire();
      win.__MOSAIC_VSCODE_API__ = api;
      return api;
    } catch {
      return null;
    }
  }
  return null;
}

function isStateTargetPath(path: string): boolean {
  return path === '/state' || path.startsWith('/state/');
}

function stripStatePrefix(path: string): string {
  if (path === '/state') return '/';
  if (path.startsWith('/state/')) return path.slice(6);
  return path;
}

function extractInitialStateFromInputs(
  node: MosaicUiNode | null | undefined,
  partialJson: string | undefined,
): Record<string, unknown> {
  if (node?.state) return cloneCleanJson(node.state);
  if (partialJson) {
    const parsed = parseStreamingUiJson(partialJson);
    if (parsed.node?.state && typeof parsed.node.state === 'object' && !Array.isArray(parsed.node.state)) {
      return cloneCleanJson(parsed.node.state);
    }
  }
  return {};
}

/**
 * Factory creating a tree-shakeable MCP App host bound to either `MosaicRenderer` or `MosaicCoreRenderer`.
 * Speaks MCP Apps SEP-1865 (`ui/initialize` -> `ui/notifications/initialized`, `tool-input`/`tool-input-partial`,
 * `tool-cancelled`, `resource-teardown`, `size-changed`, `hostContext.styles.variables` CSS token bridge,
 * bidirectional `tools/call`), AG-UI (`STATE_SNAPSHOT`, atomic 6-op `STATE_DELTA`), A2UI (`updateComponents`,
 * `updateDataModel`), and native `mosaic:*` envelopes.
 */
export function createMcpAppHost(RendererComponent: ComponentType<MosaicRendererProps>) {
  return function CreatedMcpAppHost({
    initialNode = null,
    initialPartialJson,
    streaming: initialStreaming = false,
    targetOrigin = '*',
    allowedOrigins,
    allowAnyOrigin = false,
    surface: initialSurface = 'light',
    dir: initialDir = 'ltr',
    children,
    onAction,
    onError,
    onToolInput,
    onToolCancelled,
    onTeardown,
    className,
    style,
  }: McpAppHostProps) {
    const [node, setNode] = useState<MosaicUiNode | null>(initialNode);
    const [partialJson, setPartialJson] = useState<string | undefined>(initialPartialJson);
    const [streaming, setStreaming] = useState<boolean>(initialStreaming);
    const [surface, setSurface] = useState<'light' | 'dark'>(initialSurface);
    const [dir, setDir] = useState<'ltr' | 'rtl'>(initialDir);
    const [hostCssVars, setHostCssVars] = useState<Record<string, string>>({});
    const [toolInput, setToolInput] = useState<Record<string, unknown> | null>(null);
    const [isPartialToolInput, setIsPartialToolInput] = useState(false);
    const [tornDown, setTornDown] = useState(false);
    const [hostState, setHostState] = useState<Record<string, unknown>>(() =>
      extractInitialStateFromInputs(initialNode, initialPartialJson),
    );
    const mcpAppsActiveRef = useRef(false);
    const initReqIdRef = useRef<string>('mosaic-ui-init-1');
    const rpcCounterRef = useRef(1);
    const pendingRpcRef = useRef<Map<string | number, PendingRpcEntry>>(new Map());
    const streamSeedStateRef = useRef<Record<string, unknown> | undefined>(
      initialPartialJson ? extractInitialStateFromInputs(null, initialPartialJson) : undefined,
    );
    const hostContainerRef = useRef<HTMLDivElement | null>(null);
    const lastSizeRef = useRef<{ w: number; h: number }>({ w: -1, h: -1 });

    const prevInitialNodeRef = useRef<MosaicUiNode | null>(initialNode);

    useEffect(() => {
      // Structural comparison prevents inline `<McpAppHost initialNode={{ ... }} />` literals
      // from wiping out live SEP-1865 / AG-UI trees and hostState on unrelated parent re-renders.
      if (deepJsonEqual(prevInitialNodeRef.current, initialNode)) return;
      prevInitialNodeRef.current = initialNode;
      setNode(initialNode);
      if (initialNode !== null) {
        setHostState(initialNode?.state ? cloneCleanJson(initialNode.state) : {});
        streamSeedStateRef.current = undefined;
      }
    }, [initialNode]);

    // Sync state from streaming/partialJson payloads without clobbering user interactions
    const syncPartialJsonState = useCallback((rawPartial: string | undefined) => {
      if (!rawPartial) return;
      const parsed = parseStreamingUiJson(rawPartial);
      const parsedState =
        parsed.node?.state && typeof parsed.node.state === 'object' && !Array.isArray(parsed.node.state)
          ? cloneCleanJson(parsed.node.state)
          : undefined;
      if (!parsedState) return;
      if (!deepJsonEqual(streamSeedStateRef.current, parsedState)) {
        const prevSeed = streamSeedStateRef.current ?? {};
        streamSeedStateRef.current = parsedState;
        setHostState((prev) => {
          const next = { ...prev };
          for (const [k, v] of Object.entries(parsedState)) {
            if (
              !Object.prototype.hasOwnProperty.call(prev, k) ||
              deepJsonEqual(prev[k], prevSeed[k])
            ) {
              next[k] = v;
            }
          }
          return next;
        });
      }
    }, []);

    useEffect(() => {
      setPartialJson(initialPartialJson);
      syncPartialJsonState(initialPartialJson);
    }, [initialPartialJson, syncPartialJsonState]);

    useEffect(() => {
      setStreaming(initialStreaming);
    }, [initialStreaming]);

    useEffect(() => {
      setSurface(initialSurface);
    }, [initialSurface]);

    useEffect(() => {
      setDir(initialDir);
    }, [initialDir]);

    const tornDownRef = useRef(false);
    tornDownRef.current = tornDown;

    const postToHost = useCallback(
      (payload: Record<string, unknown>) => {
        const vscode = getVsCodeApi();
        if (vscode) vscode.postMessage(payload);
        if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
          window.parent.postMessage(payload, targetOrigin);
        }
      },
      [targetOrigin],
    );

    const rejectAllPendingRpcs = useCallback((reason: string) => {
      for (const entry of pendingRpcRef.current.values()) {
        clearTimeout(entry.timer);
        entry.reject(new Error(reason));
      }
      pendingRpcRef.current.clear();
    }, []);

    useEffect(() => {
      return () => rejectAllPendingRpcs('MCP App host unmounted.');
    }, [rejectAllPendingRpcs]);

    const callTool = useCallback(
      (name: string, args: Record<string, unknown> = {}, timeoutMs = 15000): Promise<unknown> => {
        if (tornDownRef.current) {
          return Promise.reject(new Error(`MCP App resource torn down; cannot call tool "${name}".`));
        }
        return new Promise((resolvePromise, rejectPromise) => {
          const id = `mosaic-rpc-${rpcCounterRef.current++}`;
          const timer = setTimeout(() => {
            pendingRpcRef.current.delete(id);
            rejectPromise(new Error(`MCP tool call "${name}" timed out after ${timeoutMs}ms.`));
          }, timeoutMs);
          pendingRpcRef.current.set(id, {
            resolve: resolvePromise,
            reject: rejectPromise,
            timer,
          });
          postToHost(formatMcpAppsToolCallRequest(id, name, args));
        });
      },
      [postToHost],
    );

    // Emit standard SEP-1865 View-initiated `ui/initialize` request + native `mosaic:ready`
    useEffect(() => {
      postToHost(formatMcpAppsInitializeRequest(initReqIdRef.current));
      postToHost({ type: 'mosaic:ready', protocolVersion: '9.0' });
    }, [postToHost]);

    // Observe rendered container size and notify SEP-1865 hosts via `ui/notifications/size-changed`
    useEffect(() => {
      const el = hostContainerRef.current;
      if (!el || typeof ResizeObserver === 'undefined') return;
      const emitSize = (width: number, height: number) => {
        const w = Math.max(0, Math.round(width));
        const h = Math.max(0, Math.round(height));
        if (w === lastSizeRef.current.w && h === lastSizeRef.current.h) return;
        lastSizeRef.current = { w, h };
        postToHost(formatMcpAppsSizeChangedNotification(w, h));
      };
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 || rect.height > 0) {
        emitSize(rect.width, rect.height);
      }
      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const { width, height } = entry.contentRect;
        emitSize(width, height);
      });
      ro.observe(el);
      return () => ro.disconnect();
    }, [postToHost]);

    useEffect(() => {
      const reportError = (code: string, message: string) => {
        const detail = { code, message };
        onError?.(detail);
        postToHost({ type: 'mosaic:error', detail });
      };

      if (tornDown) return;
      const onMessage = (event: MessageEvent) => {
        const origin = event.origin ?? '';
        if (allowedOrigins && allowedOrigins.length > 0) {
          if (!allowedOrigins.includes('*') && !allowedOrigins.includes(origin)) {
            return;
          }
        } else if (targetOrigin !== '*') {
          if (origin && origin !== targetOrigin) return;
        } else if (!allowAnyOrigin && origin !== '') {
          const isParentSource =
            typeof window !== 'undefined' && window.parent !== window && event.source === window.parent;
          const currentOrigin = typeof window !== 'undefined' ? window.location?.origin : '';
          let referrerOrigin = '';
          if (typeof document !== 'undefined' && document.referrer) {
            try {
              referrerOrigin = new URL(document.referrer).origin;
            } catch {
              referrerOrigin = '';
            }
          }
          const trusted =
            isParentSource ||
            (currentOrigin !== 'null' && origin === currentOrigin) ||
            (referrerOrigin !== '' && origin === referrerOrigin) ||
            origin.startsWith('vscode-webview://');
          if (!trusted) return;
        }

        // First check if this is a JSON-RPC 2.0 response to an outbound `callTool` request
        if (event.data && typeof event.data === 'object') {
          const rpcRec = event.data as Record<string, unknown>;
          if (
            rpcRec.jsonrpc === '2.0' &&
            !('method' in rpcRec) &&
            (typeof rpcRec.id === 'string' || typeof rpcRec.id === 'number') &&
            pendingRpcRef.current.has(rpcRec.id)
          ) {
            const pending = pendingRpcRef.current.get(rpcRec.id)!;
            pendingRpcRef.current.delete(rpcRec.id);
            clearTimeout(pending.timer);
            if ('error' in rpcRec && rpcRec.error) {
              const errMsg =
                typeof (rpcRec.error as { message?: unknown }).message === 'string'
                  ? String((rpcRec.error as { message: string }).message)
                  : 'MCP host RPC call failed.';
              pending.reject(new Error(errMsg));
            } else {
              pending.resolve(rpcRec.result);
            }
            return;
          }
        }

        const cmd = normalizeBridgeMessage(event.data, {
          expectedInitId: initReqIdRef.current,
        });
        if (!cmd) return;

        if (cmd.kind === 'error') {
          reportError(cmd.code, cmd.message);
          return;
        }

        if (cmd.kind === 'mcp_initialize_result') {
          mcpAppsActiveRef.current = true;
          if (cmd.surface) setSurface(cmd.surface);
          if (cmd.dir) setDir(cmd.dir);
          if (cmd.cssVariables) {
            setHostCssVars((prev) => ({ ...prev, ...cmd.cssVariables }));
          }
          postToHost(cmd.initializedNotification);
          return;
        }

        if (cmd.kind === 'mcp_initialize_ack') {
          mcpAppsActiveRef.current = true;
          if (cmd.surface) setSurface(cmd.surface);
          if (cmd.dir) setDir(cmd.dir);
          if (cmd.cssVariables) {
            setHostCssVars((prev) => ({ ...prev, ...cmd.cssVariables }));
          }
          postToHost(cmd.reply);
          return;
        }

        if (cmd.kind === 'tool_input') {
          setToolInput(cmd.arguments);
          setIsPartialToolInput(cmd.partial);
          setHostState((prev) => ({ ...prev, $toolInput: cmd.arguments }));
          onToolInput?.(cmd.arguments, { partial: cmd.partial });
          return;
        }

        if (cmd.kind === 'tool_cancelled') {
          setIsPartialToolInput(false);
          onToolCancelled?.(cmd.reason);
          return;
        }

        if (cmd.kind === 'teardown') {
          setTornDown(true);
          rejectAllPendingRpcs('MCP App resource torn down by host.');
          onTeardown?.();
          postToHost(cmd.reply);
          return;
        }

        if (cmd.kind === 'state_snapshot') {
          setHostState(cmd.snapshot);
          return;
        }

        if (cmd.kind === 'state_delta') {
          setHostState((prev) => {
            try {
              return applyStateJsonPatch(prev, cmd.ops);
            } catch (err) {
              reportError(
                'invalid_state_delta',
                err instanceof Error ? err.message : 'Unable to apply AG-UI STATE_DELTA.',
              );
              return prev;
            }
          });
          return;
        }

        if (cmd.kind === 'render') {
          if (typeof cmd.partialJson === 'string') {
            setPartialJson(cmd.partialJson);
            setNode(null);
            syncPartialJsonState(cmd.partialJson);
          } else if (cmd.node && typeof cmd.node === 'object') {
            setNode(cmd.node);
            setPartialJson(undefined);
            streamSeedStateRef.current = undefined;
            if (cmd.node.state) {
              setHostState(cloneCleanJson(cmd.node.state));
            } else if (!cmd.preserveState) {
              setHostState({});
            }
          } else {
            setNode(null);
            setPartialJson(undefined);
            streamSeedStateRef.current = undefined;
          }
          if (typeof cmd.streaming === 'boolean') {
            setStreaming(cmd.streaming);
          }
        } else if (cmd.kind === 'patch') {
          const stateOps: ProtocolPatchOp[] = [];
          const uiOps: ProtocolPatchOp[] = [];
          for (const op of cmd.ops) {
            if (isStateTargetPath(op.path)) {
              stateOps.push({
                ...op,
                path: stripStatePrefix(op.path),
                ...(op.from && isStateTargetPath(op.from) ? { from: stripStatePrefix(op.from) } : {}),
              });
            } else {
              uiOps.push(op);
            }
          }

          if (uiOps.length > 0) {
            setNode((prev) => {
              if (!prev) return prev;
              try {
                return applyProtocolPatch(prev, uiOps);
              } catch (err) {
                reportError(
                  'invalid_patch',
                  err instanceof Error ? err.message : 'Unable to apply protocol patch.',
                );
                return prev;
              }
            });
            setPartialJson(undefined);
          }

          if (stateOps.length > 0) {
            setHostState((prev) => {
              try {
                return applyStateJsonPatch(prev, stateOps);
              } catch (err) {
                reportError(
                  'invalid_patch',
                  err instanceof Error ? err.message : 'Unable to apply state patch.',
                );
                return prev;
              }
            });
          }
        } else if (cmd.kind === 'theme') {
          if (cmd.surface) setSurface(cmd.surface);
          if (cmd.dir) setDir(cmd.dir);
          if (cmd.cssVariables) {
            setHostCssVars((prev) => ({ ...prev, ...cmd.cssVariables }));
          }
        }
      };
      window.addEventListener('message', onMessage);
      return () => window.removeEventListener('message', onMessage);
    }, [
      allowAnyOrigin,
      allowedOrigins,
      onError,
      onTeardown,
      onToolCancelled,
      onToolInput,
      postToHost,
      rejectAllPendingRpcs,
      syncPartialJsonState,
      targetOrigin,
      tornDown,
    ]);

    const handleAction = useCallback(
      (actionEvent: MosaicActionEvent) => {
        onAction?.(actionEvent);
        postToHost({ type: 'mosaic:action', detail: actionEvent });
        if (mcpAppsActiveRef.current) {
          postToHost(formatMcpAppsActionNotification(actionEvent));
        }
      },
      [onAction, postToHost],
    );

    const handleError = useCallback(
      (detail: { code: string; message: string }) => {
        onError?.(detail);
        postToHost({ type: 'mosaic:error', detail });
      },
      [onError, postToHost],
    );

    const hostCssStyle = useMemo(
      () => mapHostCssVariablesToMosaicStyle(hostCssVars) as CSSProperties,
      [hostCssVars],
    );

    const rpcCtx = useMemo<McpHostRpcContextValue>(
      () => ({
        callTool,
        toolInput,
        isPartialToolInput,
        tornDown,
      }),
      [callTool, isPartialToolInput, toolInput, tornDown],
    );

    return (
      <McpHostRpcContext.Provider value={rpcCtx}>
        <div
          ref={hostContainerRef}
          data-surface={surface}
          dir={dir}
          className={`ui-mcp-host ${className ?? ''}`.trim()}
          style={style ? { ...hostCssStyle, ...style } : hostCssStyle}
          data-mosaic-mcp-host="true"
        >
          {tornDown ? null : (
            <RendererComponent
              node={node}
              partialJson={partialJson}
              streaming={streaming}
              state={hostState}
              onStateChange={setHostState}
              onAction={handleAction}
              onError={handleError}
            />
          )}
          {children}
        </div>
      </McpHostRpcContext.Provider>
    );
  };
}
