'use client';
export {
  PROTOCOL_COMPONENTS,
  isSafeProtocolHref,
  isSafeRegexPattern,
  parseStreamingUiJson,
  validateUiProtocol,
  type MosaicActionEvent,
  type MosaicActionSpec,
  type MosaicUiNode,
  type ProtocolIssue,
  type ProtocolValidationResult,
  type StreamingJsonResult,
} from '../components/ui/protocol/schema';
export {
  MosaicCoreRenderer,
  coreProtocolPlugin,
  createMosaicRenderer,
  type MosaicRendererProps,
  type ProtocolComponentAdapter,
  type ProtocolPlugin,
  type ProtocolRenderCtx,
} from '../components/ui/protocol/core';
export {
  applyProtocolPatch,
  type ProtocolPatchOp,
} from '../components/ui/protocol/patch';
export {
  evaluateProtocolCondition,
  getProtocolStatePath,
  setProtocolStatePath,
  type ProtocolCondition,
} from '../components/ui/protocol/expressions';
import { MosaicCoreRenderer } from '../components/ui/protocol/core';
import { createMcpAppHost, type McpAppHostProps } from '../components/ui/protocol/McpAppHostBase';

export type { McpAppHostProps };

/** Lightweight MCP App host bound to `MosaicCoreRenderer` (zero heavy DataTable/Form/Agent chunks). */
export const McpCoreAppHost = createMcpAppHost(MosaicCoreRenderer);
