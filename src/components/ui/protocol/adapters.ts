import { adaptA2uiMessage } from './a2ui';
import { cloneCleanJson, type ProtocolPatchOp, type Rfc6902OpName } from './patch';
import type { MosaicActionEvent, MosaicUiNode } from './schema';

export const MCP_APPS_PROTOCOL_VERSION = '2025-11-21';

const VALID_RFC6902_OPS = new Set<string>(['add', 'remove', 'replace', 'move', 'copy', 'test']);
const SAFE_CSS_VAR_NAME = /^--[a-zA-Z0-9_-]{1,64}$/;
const UNSAFE_CSS_VALUE = /url\s*\(|expression\s*\(|@import|[;{}<>]/i;

const SEP1865_TO_MOSAIC_VAR_MAP: Record<string, string> = {
  '--color-background-primary': '--bg-page',
  '--color-background-secondary': '--bg-surface',
  '--color-background-tertiary': '--bg-subtle',
  '--color-text-primary': '--text-primary',
  '--color-text-secondary': '--text-muted',
  '--color-border-primary': '--border-hairline',
  '--color-border-secondary': '--border-strong',
  '--color-accent': '--accent',
  '--color-accent-primary': '--accent',
  '--border-radius-sm': '--radius-sm',
  '--border-radius-md': '--radius-md',
  '--border-radius-lg': '--radius-lg',
  '--font-sans': '--font-sans',
  '--font-mono': '--font-mono',
};

export type NormalizedBridgeCommand =
  | {
      kind: 'render';
      node?: MosaicUiNode;
      partialJson?: string;
      streaming?: boolean;
      preserveState?: boolean;
    }
  | {
      kind: 'patch';
      ops: readonly ProtocolPatchOp[];
    }
  | {
      kind: 'state_snapshot';
      snapshot: Record<string, unknown>;
    }
  | {
      kind: 'state_delta';
      ops: readonly ProtocolPatchOp[];
    }
  | {
      kind: 'theme';
      surface?: 'light' | 'dark';
      dir?: 'ltr' | 'rtl';
      locale?: string;
      cssVariables?: Record<string, string>;
    }
  | {
      /** SEP-1865 standard: Host response to View-initiated `ui/initialize` request. */
      kind: 'mcp_initialize_result';
      surface?: 'light' | 'dark';
      dir?: 'ltr' | 'rtl';
      locale?: string;
      cssVariables?: Record<string, string>;
      initializedNotification: Record<string, unknown>;
    }
  | {
      /** Backwards-compatible fallback when a host initiates `ui/initialize` toward the view. */
      kind: 'mcp_initialize_ack';
      reply: Record<string, unknown>;
      surface?: 'light' | 'dark';
      dir?: 'ltr' | 'rtl';
      locale?: string;
      cssVariables?: Record<string, string>;
    }
  | {
      /** SEP-1865 `ui/notifications/tool-input` or `ui/notifications/tool-input-partial`. */
      kind: 'tool_input';
      arguments: Record<string, unknown>;
      partial: boolean;
    }
  | {
      /** SEP-1865 `ui/notifications/tool-cancelled`. */
      kind: 'tool_cancelled';
      reason?: string;
    }
  | {
      /** SEP-1865 `ui/resource-teardown` lifecycle disposal request. */
      kind: 'teardown';
      reply: Record<string, unknown>;
    }
  | {
      kind: 'error';
      code: string;
      message: string;
    };

export interface NormalizeBridgeOptions {
  /** Expected JSON-RPC `id` sent by this view's `ui/initialize` request. */
  expectedInitId?: string | number;
}

function tryParseMosaicJson(raw: string): MosaicUiNode | null {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && typeof parsed.type === 'string') {
      return parsed as MosaicUiNode;
    }
  } catch {
    // Ignore non-JSON tool result text safely
  }
  return null;
}

function normalizeStateDeltaPath(rawPath: string): string {
  if (rawPath === '' || rawPath === '/' || rawPath === '/state') return '/';
  if (rawPath.startsWith('/state/')) return rawPath.slice(6);
  return rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
}

function sanitizeHostCssVariables(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, string> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= 64) break;
    if (!SAFE_CSS_VAR_NAME.test(k) || typeof v !== 'string') continue;
    const cleanVal = v.trim();
    if (cleanVal.length === 0 || cleanVal.length > 128 || UNSAFE_CSS_VALUE.test(cleanVal)) {
      continue;
    }
    out[k] = cleanVal;
    count++;
  }
  return count > 0 ? out : undefined;
}

/**
 * Maps sanitized SEP-1865 `hostContext.styles.variables` onto `mosaic-ui-react` CSS custom properties
 * so embedded MCP Apps inherit host surface, typography, border, and accent tokens automatically.
 */
export function mapHostCssVariablesToMosaicStyle(
  vars: Record<string, string> | undefined,
): Record<string, string> {
  if (!vars) return {};
  const style: Record<string, string> = {};
  for (const [k, v] of Object.entries(vars)) {
    if (!SAFE_CSS_VAR_NAME.test(k) || UNSAFE_CSS_VALUE.test(v)) continue;
    const mapped = SEP1865_TO_MOSAIC_VAR_MAP[k];
    if (mapped) {
      style[mapped] = v;
    } else if (
      k.startsWith('--bg-') ||
      k.startsWith('--text-') ||
      k.startsWith('--accent') ||
      k.startsWith('--border-') ||
      k.startsWith('--radius-') ||
      k.startsWith('--font-') ||
      k.startsWith('--mosaic-')
    ) {
      style[k] = v;
    }
  }
  return style;
}

function extractHostContext(obj: Record<string, unknown>): {
  surface?: 'light' | 'dark';
  dir?: 'ltr' | 'rtl';
  locale?: string;
  cssVariables?: Record<string, string>;
} {
  const ctx = (
    obj.hostContext && typeof obj.hostContext === 'object' && !Array.isArray(obj.hostContext)
      ? obj.hostContext
      : obj
  ) as Record<string, unknown>;
  const stylesObj =
    ctx.styles && typeof ctx.styles === 'object' && !Array.isArray(ctx.styles)
      ? (ctx.styles as Record<string, unknown>)
      : undefined;
  const cssVariables = sanitizeHostCssVariables(stylesObj?.variables ?? ctx.cssVariables);
  return {
    surface: ctx.theme === 'light' || ctx.theme === 'dark' ? ctx.theme : undefined,
    dir: ctx.dir === 'ltr' || ctx.dir === 'rtl' ? ctx.dir : undefined,
    locale: typeof ctx.locale === 'string' ? ctx.locale : undefined,
    ...(cssVariables ? { cssVariables } : {}),
  };
}

export function formatMcpAppsInitializeRequest(
  id: string | number = 'mosaic-ui-init-1',
): Record<string, unknown> {
  return {
    jsonrpc: '2.0',
    id,
    method: 'ui/initialize',
    params: {
      protocolVersion: MCP_APPS_PROTOCOL_VERSION,
      appInfo: { name: 'mosaic-ui-react/protocol', version: '9.0.0' },
      appCapabilities: { ui: { patch: true, reactiveState: true } },
    },
  };
}

export function formatMcpAppsInitializedNotification(): Record<string, unknown> {
  return {
    jsonrpc: '2.0',
    method: 'ui/notifications/initialized',
    params: {},
  };
}

export function formatMcpAppsSizeChangedNotification(
  width: number,
  height: number,
): Record<string, unknown> {
  return {
    jsonrpc: '2.0',
    method: 'ui/notifications/size-changed',
    params: {
      width: Math.max(0, Math.round(width)),
      height: Math.max(0, Math.round(height)),
    },
  };
}

export function formatMcpAppsToolCallRequest(
  id: string | number,
  name: string,
  args: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    jsonrpc: '2.0',
    id,
    method: 'tools/call',
    params: {
      name,
      arguments: cloneCleanJson(args),
    },
  };
}

/**
 * Translates inbound host bridge messages across native `mosaic:*` envelopes,
 * MCP Apps JSON-RPC 2.0 SEP-1865 (`ui/initialize` result, `ui/notifications/host-context-changed`,
 * `ui/notifications/tool-input`, `ui/notifications/tool-input-partial`, `ui/notifications/tool-result`,
 * `ui/notifications/tool-cancelled`, `ui/resource-teardown`), AG-UI (`STATE_SNAPSHOT`, `STATE_DELTA`),
 * and A2UI (`updateComponents`, `updateDataModel`, `deleteSurface`) into unified commands.
 */
export function normalizeBridgeMessage(
  msg: unknown,
  options?: NormalizeBridgeOptions,
): NormalizedBridgeCommand | null {
  if (!msg || typeof msg !== 'object') return null;
  const rec = msg as Record<string, unknown>;

  if (rec.type === 'mosaic:render') {
    return {
      kind: 'render',
      node: rec.node && typeof rec.node === 'object' ? (rec.node as MosaicUiNode) : undefined,
      partialJson: typeof rec.partialJson === 'string' ? rec.partialJson : undefined,
      streaming: typeof rec.streaming === 'boolean' ? rec.streaming : undefined,
      preserveState: typeof rec.preserveState === 'boolean' ? rec.preserveState : undefined,
    };
  }

  if (rec.type === 'mosaic:patch' && Array.isArray(rec.ops)) {
    return { kind: 'patch', ops: rec.ops as ProtocolPatchOp[] };
  }

  if (rec.type === 'mosaic:theme') {
    return {
      kind: 'theme',
      surface: rec.surface === 'light' || rec.surface === 'dark' ? rec.surface : undefined,
      dir: rec.dir === 'ltr' || rec.dir === 'rtl' ? rec.dir : undefined,
    };
  }

  // AG-UI STATE_SNAPSHOT — total state replacement semantics (zero zombie keys)
  if (rec.type === 'STATE_SNAPSHOT') {
    if (!rec.snapshot || typeof rec.snapshot !== 'object' || Array.isArray(rec.snapshot)) {
      return {
        kind: 'error',
        code: 'invalid_state_snapshot',
        message: 'AG-UI STATE_SNAPSHOT requires a plain JSON object snapshot.',
      };
    }
    return {
      kind: 'state_snapshot',
      snapshot: cloneCleanJson(rec.snapshot as Record<string, unknown>),
    };
  }

  // AG-UI STATE_DELTA — full atomic RFC-6902 (add, remove, replace, move, copy, test)
  if (rec.type === 'STATE_DELTA') {
    if (!Array.isArray(rec.delta)) {
      return {
        kind: 'error',
        code: 'invalid_state_delta',
        message: 'AG-UI STATE_DELTA requires an array of RFC-6902 operations.',
      };
    }
    const ops: ProtocolPatchOp[] = [];
    for (let i = 0; i < rec.delta.length; i++) {
      const d = rec.delta[i];
      if (!d || typeof d !== 'object' || Array.isArray(d)) {
        return {
          kind: 'error',
          code: 'invalid_state_delta',
          message: `AG-UI STATE_DELTA entry at index ${i} must be an object.`,
        };
      }
      const dRec = d as Record<string, unknown>;
      if (typeof dRec.op !== 'string' || !VALID_RFC6902_OPS.has(dRec.op)) {
        return {
          kind: 'error',
          code: 'invalid_state_delta',
          message: `Unsupported RFC-6902 op "${String(dRec.op)}" in STATE_DELTA at index ${i}.`,
        };
      }
      if (typeof dRec.path !== 'string') {
        return {
          kind: 'error',
          code: 'invalid_state_delta',
          message: `Missing string "path" in STATE_DELTA at index ${i}.`,
        };
      }
      const op: ProtocolPatchOp = {
        op: dRec.op as Rfc6902OpName,
        path: normalizeStateDeltaPath(dRec.path),
      };
      if (dRec.op === 'move' || dRec.op === 'copy') {
        if (typeof dRec.from !== 'string') {
          return {
            kind: 'error',
            code: 'invalid_state_delta',
            message: `RFC-6902 "${dRec.op}" op requires string "from" at index ${i}.`,
          };
        }
        op.from = normalizeStateDeltaPath(dRec.from);
      }
      if ('value' in dRec) {
        op.value = dRec.value;
      }
      ops.push(op);
    }
    return { kind: 'state_delta', ops };
  }

  if (rec.type === 'CUSTOM' && typeof rec.name === 'string' && rec.value && typeof rec.value === 'object') {
    return normalizeBridgeMessage({ type: rec.name, ...(rec.value as Record<string, unknown>) }, options);
  }

  // MCP Apps JSON-RPC 2.0: SEP-1865 Host response to View-initiated `ui/initialize`
  if (
    rec.jsonrpc === '2.0' &&
    !('method' in rec) &&
    rec.result &&
    typeof rec.result === 'object' &&
    !Array.isArray(rec.result)
  ) {
    const idMatches =
      options?.expectedInitId !== undefined ? rec.id === options.expectedInitId : true;
    const resultObj = rec.result as Record<string, unknown>;
    const looksLikeInitResult =
      'hostContext' in resultObj ||
      'protocolVersion' in resultObj ||
      'hostInfo' in resultObj ||
      'hostCapabilities' in resultObj;
    if (idMatches && looksLikeInitResult) {
      const ctx = extractHostContext(resultObj);
      return {
        kind: 'mcp_initialize_result',
        ...ctx,
        initializedNotification: formatMcpAppsInitializedNotification(),
      };
    }
  }

  // MCP Apps JSON-RPC 2.0 host notifications & requests
  if (rec.jsonrpc === '2.0' && typeof rec.method === 'string') {
    const params = (rec.params && typeof rec.params === 'object' ? rec.params : {}) as Record<
      string,
      unknown
    >;
    if (rec.method === 'ui/initialize') {
      const ctx = extractHostContext(params);
      return {
        kind: 'mcp_initialize_ack',
        ...ctx,
        reply: {
          jsonrpc: '2.0',
          id: rec.id ?? null,
          result: {
            protocolVersion: MCP_APPS_PROTOCOL_VERSION,
            appInfo: { name: 'mosaic-ui-react/protocol', version: '9.0.0' },
            capabilities: { ui: { patch: true, reactiveState: true } },
          },
        },
      };
    }
    if (rec.method === 'ui/notifications/host-context-changed') {
      const ctx = extractHostContext(params);
      return {
        kind: 'theme',
        ...ctx,
      };
    }
    if (
      rec.method === 'ui/notifications/tool-input' ||
      rec.method === 'ui/notifications/tool-input-partial'
    ) {
      const rawArgs =
        params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments)
          ? (params.arguments as Record<string, unknown>)
          : {};
      return {
        kind: 'tool_input',
        arguments: cloneCleanJson(rawArgs),
        partial: rec.method === 'ui/notifications/tool-input-partial',
      };
    }
    if (rec.method === 'ui/notifications/tool-cancelled') {
      return {
        kind: 'tool_cancelled',
        reason: typeof params.reason === 'string' ? params.reason : undefined,
      };
    }
    if (rec.method === 'ui/resource-teardown') {
      return {
        kind: 'teardown',
        reply: {
          jsonrpc: '2.0',
          id: rec.id ?? null,
          result: {},
        },
      };
    }
    if (rec.method === 'ui/notifications/tool-result') {
      const sc = params.structuredContent as Record<string, unknown> | undefined;
      if (sc?.ui && typeof sc.ui === 'object') {
        return { kind: 'render', node: sc.ui as MosaicUiNode, streaming: false };
      }
      if (params.ui && typeof params.ui === 'object') {
        return { kind: 'render', node: params.ui as MosaicUiNode, streaming: false };
      }
      if (Array.isArray(params.content) && params.content[0]?.text) {
        const parsed = tryParseMosaicJson(String(params.content[0].text));
        if (parsed) return { kind: 'render', node: parsed, streaming: false };
      }
    }
  }

  // A2UI wire messages (`updateComponents`, `updateDataModel`, `deleteSurface`)
  const a2uiCmd = adaptA2uiMessage(rec);
  if (a2uiCmd) return a2uiCmd;

  return null;
}

export function formatMcpAppsActionNotification(detail: MosaicActionEvent): Record<string, unknown> {
  return {
    jsonrpc: '2.0',
    method: 'ui/message',
    params: {
      role: 'user',
      content: [{ type: 'text', text: JSON.stringify(detail) }],
      _meta: { mosaicAction: detail },
    },
  };
}
