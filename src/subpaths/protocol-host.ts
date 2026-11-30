'use client';
export {
  MCP_APPS_PROTOCOL_VERSION,
  formatMcpAppsActionNotification,
  formatMcpAppsInitializeRequest,
  formatMcpAppsInitializedNotification,
  formatMcpAppsSizeChangedNotification,
  formatMcpAppsToolCallRequest,
  mapHostCssVariablesToMosaicStyle,
  normalizeBridgeMessage,
  type NormalizeBridgeOptions,
  type NormalizedBridgeCommand,
} from '../components/ui/protocol/adapters';
export {
  McpHostRpcContext,
  createMcpAppHost,
  useMcpHost,
  useProtocolSession,
  type McpAppHostProps,
  type McpHostRpcContextValue,
} from '../components/ui/protocol/McpAppHostBase';
import { MosaicCoreRenderer } from '../components/ui/protocol/core';
import { createMcpAppHost } from '../components/ui/protocol/McpAppHostBase';

/** Lightweight MCP App host bound to `MosaicCoreRenderer`. */
export const McpCoreAppHost = createMcpAppHost(MosaicCoreRenderer);
