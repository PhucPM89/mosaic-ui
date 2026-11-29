'use client';
import { useCallback, useEffect, useState } from 'react';
import { MosaicRenderer } from './MosaicRenderer';
import type { MosaicActionEvent, MosaicUiNode } from './schema';

export interface McpAppHostProps {
  initialNode?: MosaicUiNode | null;
  initialPartialJson?: string;
  streaming?: boolean;
  /** Origin filter for postMessage MCP App bridge (`*` allows parent/webview host in dev). */
  targetOrigin?: string;
  /** Optional explicit allowlist of trusted parent message origins. */
  allowedOrigins?: readonly string[];
  surface?: 'light' | 'dark';
  dir?: 'ltr' | 'rtl';
  onAction?: (event: MosaicActionEvent) => void;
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
 * Sandboxed MCP App host container emitting `mosaic:ready` handshake on mount,
 * subscribing to `mosaic:render` / `mosaic:theme` messages, and forwarding
 * structured `mosaic:action` events to iframe parents or VS Code webviews.
 */
export function McpAppHost({
  initialNode = null,
  initialPartialJson,
  streaming: initialStreaming = false,
  targetOrigin = '*',
  allowedOrigins,
  surface: initialSurface = 'light',
  dir: initialDir = 'ltr',
  onAction,
}: McpAppHostProps) {
  const [node, setNode] = useState<MosaicUiNode | null>(initialNode);
  const [partialJson, setPartialJson] = useState<string | undefined>(initialPartialJson);
  const [streaming, setStreaming] = useState<boolean>(initialStreaming);
  const [surface, setSurface] = useState<'light' | 'dark'>(initialSurface);
  const [dir, setDir] = useState<'ltr' | 'rtl'>(initialDir);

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
      if (allowedOrigins && allowedOrigins.length > 0 && !allowedOrigins.includes(event.origin)) {
        return;
      }
      if (targetOrigin !== '*' && event.origin && event.origin !== targetOrigin) return;
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'mosaic:render') {
        if (typeof msg.partialJson === 'string') {
          setPartialJson(msg.partialJson);
          setNode(null);
        } else if (msg.node && typeof msg.node === 'object') {
          setNode(msg.node as MosaicUiNode);
          setPartialJson(undefined);
        }
        if (typeof msg.streaming === 'boolean') {
          setStreaming(msg.streaming);
        }
      } else if (msg.type === 'mosaic:theme') {
        if (msg.surface === 'light' || msg.surface === 'dark') setSurface(msg.surface);
        if (msg.dir === 'ltr' || msg.dir === 'rtl') setDir(msg.dir);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [allowedOrigins, targetOrigin]);

  const handleAction = useCallback(
    (actionEvent: MosaicActionEvent) => {
      onAction?.(actionEvent);
      postToHost({ type: 'mosaic:action', detail: actionEvent });
    },
    [onAction, postToHost],
  );

  return (
    <div data-surface={surface} dir={dir} data-mosaic-mcp-host="true">
      <MosaicRenderer
        node={node}
        partialJson={partialJson}
        streaming={streaming}
        onAction={handleAction}
      />
    </div>
  );
}
