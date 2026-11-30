'use client';
import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { formatMcpAppsActionNotification, normalizeBridgeMessage } from './adapters';
import type { MosaicRendererProps } from './core';
import { applyProtocolPatch, type ProtocolPatchOp } from './patch';
import type { MosaicActionEvent, MosaicUiNode } from './schema';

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
  onAction?: (event: MosaicActionEvent) => void;
  onError?: (detail: { code: string; message: string }) => void;
}

interface VsCodeWebviewApi {
  postMessage: (message: unknown) => void;
}

let cachedVsCodeApi: VsCodeWebviewApi | null = null;

function getVsCodeApi(): VsCodeWebviewApi | null {
  if (cachedVsCodeApi) return cachedVsCodeApi;
  if (typeof window === 'undefined') return null;
  const win = window as Window & {
    __MOSAIC_VSCODE_API__?: VsCodeWebviewApi;
    acquireVsCodeApi?: () => VsCodeWebviewApi;
  };
  if (win.__MOSAIC_VSCODE_API__ && typeof win.__MOSAIC_VSCODE_API__.postMessage === 'function') {
    cachedVsCodeApi = win.__MOSAIC_VSCODE_API__;
    return cachedVsCodeApi;
  }
  const acquire = win.acquireVsCodeApi;
  if (typeof acquire === 'function') {
    try {
      cachedVsCodeApi = acquire();
      win.__MOSAIC_VSCODE_API__ = cachedVsCodeApi;
      return cachedVsCodeApi;
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Factory creating a tree-shakeable MCP App host bound to either `MosaicRenderer` or `MosaicCoreRenderer`.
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
    onAction,
    onError,
  }: McpAppHostProps) {
    const [node, setNode] = useState<MosaicUiNode | null>(initialNode);
    const [partialJson, setPartialJson] = useState<string | undefined>(initialPartialJson);
    const [streaming, setStreaming] = useState<boolean>(initialStreaming);
    const [surface, setSurface] = useState<'light' | 'dark'>(initialSurface);
    const [dir, setDir] = useState<'ltr' | 'rtl'>(initialDir);
    const mcpAppsActiveRef = useRef(false);

    useEffect(() => {
      setNode(initialNode);
    }, [initialNode]);

    useEffect(() => {
      setPartialJson(initialPartialJson);
    }, [initialPartialJson]);

    useEffect(() => {
      setStreaming(initialStreaming);
    }, [initialStreaming]);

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

    useEffect(() => {
      postToHost({ type: 'mosaic:ready', protocolVersion: '6.2' });
    }, [postToHost]);

    useEffect(() => {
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
        const cmd = normalizeBridgeMessage(event.data);
        if (!cmd) return;
        if (cmd.kind === 'mcp_initialize_ack') {
          mcpAppsActiveRef.current = true;
          if (cmd.surface) setSurface(cmd.surface);
          if (cmd.dir) setDir(cmd.dir);
          postToHost(cmd.reply);
          return;
        }
        if (cmd.kind === 'render') {
          if (typeof cmd.partialJson === 'string') {
            setPartialJson(cmd.partialJson);
            setNode(null);
          } else if (cmd.node && typeof cmd.node === 'object') {
            setNode(cmd.node);
            setPartialJson(undefined);
          }
          if (typeof cmd.streaming === 'boolean') {
            setStreaming(cmd.streaming);
          }
        } else if (cmd.kind === 'patch') {
          setNode((prev) => {
            if (!prev) return prev;
            try {
              return applyProtocolPatch(prev, cmd.ops as ProtocolPatchOp[]);
            } catch (err) {
              const detail = {
                code: 'invalid_patch',
                message: err instanceof Error ? err.message : 'Unable to apply protocol patch.',
              };
              onError?.(detail);
              postToHost({ type: 'mosaic:error', detail });
              return prev;
            }
          });
          setPartialJson(undefined);
        } else if (cmd.kind === 'theme') {
          if (cmd.surface) setSurface(cmd.surface);
          if (cmd.dir) setDir(cmd.dir);
        }
      };
      window.addEventListener('message', onMessage);
      return () => window.removeEventListener('message', onMessage);
    }, [allowAnyOrigin, allowedOrigins, onError, postToHost, targetOrigin]);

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

    return (
      <div data-surface={surface} dir={dir} data-mosaic-mcp-host="true">
        <RendererComponent
          node={node}
          partialJson={partialJson}
          streaming={streaming}
          onAction={handleAction}
          onError={handleError}
        />
      </div>
    );
  };
}
