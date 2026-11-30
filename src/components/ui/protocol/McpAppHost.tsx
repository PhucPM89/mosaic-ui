'use client';
import { MosaicRenderer } from './MosaicRenderer';
import { createMcpAppHost, type McpAppHostProps } from './McpAppHostBase';

export type { McpAppHostProps };

/**
 * Sandboxed MCP App host container emitting `mosaic:ready` handshake on mount,
 * subscribing to `mosaic:render` / `mosaic:theme` messages, and forwarding
 * structured `mosaic:action` events to iframe parents or VS Code webviews.
 */
export const McpAppHost = createMcpAppHost(MosaicRenderer);
