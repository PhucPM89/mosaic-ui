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
  surface?: 'light' | 'dark';
  dir?: 'ltr' | 'rtl';
  onAction?: (event: MosaicActionEvent) => void;
}

/**
 * Sandboxed MCP App host container subscribing to `mosaic:render` / `mosaic:theme`
 * `postMessage` frames and emitting structured `mosaic:action` events back to the host.
 */
export function McpAppHost({
  initialNode = null,
  initialPartialJson,
  streaming: initialStreaming = false,
  targetOrigin = '*',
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

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (targetOrigin !== '*' && event.origin !== targetOrigin) return;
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
  }, [targetOrigin]);

  const handleAction = useCallback(
    (actionEvent: MosaicActionEvent) => {
      onAction?.(actionEvent);
      if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'mosaic:action', detail: actionEvent }, targetOrigin);
      }
    },
    [onAction, targetOrigin],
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
