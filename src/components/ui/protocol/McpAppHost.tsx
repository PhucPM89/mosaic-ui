'use client';
import { MosaicRenderer } from './MosaicRenderer';
import { createMcpAppHost, type McpAppHostProps } from './McpAppHostBase';

export type { McpAppHostProps };

const McpAppHostImpl = createMcpAppHost(MosaicRenderer);

/**
 * Sandboxed MCP App host container emitting `mosaic:ready` handshake on mount,
 * subscribing to `mosaic:render` / `mosaic:theme` messages, and forwarding
 * structured `mosaic:action` events to iframe parents or VS Code webviews.
 */
export function McpAppHost(props: McpAppHostProps) {
  return <McpAppHostImpl {...props} />;
}
