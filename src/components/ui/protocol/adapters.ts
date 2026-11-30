import type { ProtocolPatchOp } from './patch';
import type { MosaicActionEvent, MosaicUiNode } from './schema';

export type NormalizedBridgeCommand =
  | {
      kind: 'render';
      node?: MosaicUiNode;
      partialJson?: string;
      streaming?: boolean;
    }
  | {
      kind: 'patch';
      ops: readonly ProtocolPatchOp[];
    }
  | {
      kind: 'theme';
      surface?: 'light' | 'dark';
      dir?: 'ltr' | 'rtl';
    }
  | {
      kind: 'mcp_initialize_ack';
      reply: Record<string, unknown>;
      surface?: 'light' | 'dark';
      dir?: 'ltr' | 'rtl';
    };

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

function prefixStatePath(rawPath: string): string {
  if (rawPath === '' || rawPath === '/') return '/state';
  if (rawPath.startsWith('/state/') || rawPath === '/state' || rawPath.startsWith('@id/')) {
    return rawPath;
  }
  return rawPath.startsWith('/') ? `/state${rawPath}` : `/state/${rawPath}`;
}

/**
 * Translates inbound host bridge messages across native `mosaic:*` envelopes,
 * MCP Apps JSON-RPC 2.0 notifications (`ui/initialize`, `ui/notifications/tool-result`),
 * and AG-UI state streams (`STATE_SNAPSHOT`, `STATE_DELTA`) into unified commands.
 */
export function normalizeBridgeMessage(msg: unknown): NormalizedBridgeCommand | null {
  if (!msg || typeof msg !== 'object') return null;
  const rec = msg as Record<string, unknown>;

  if (rec.type === 'mosaic:render') {
    return {
      kind: 'render',
      node: rec.node && typeof rec.node === 'object' ? (rec.node as MosaicUiNode) : undefined,
      partialJson: typeof rec.partialJson === 'string' ? rec.partialJson : undefined,
      streaming: typeof rec.streaming === 'boolean' ? rec.streaming : undefined,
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

  // AG-UI State Snapshot / RFC-6902 State Delta events
  if (rec.type === 'STATE_SNAPSHOT' && rec.snapshot && typeof rec.snapshot === 'object' && !Array.isArray(rec.snapshot)) {
    return {
      kind: 'patch',
      ops: [{ op: 'replace', path: '/state', value: rec.snapshot }],
    };
  }

  if (rec.type === 'STATE_DELTA' && Array.isArray(rec.delta)) {
    const ops: ProtocolPatchOp[] = [];
    for (const d of rec.delta) {
      if (d && typeof d === 'object') {
        const dRec = d as Record<string, unknown>;
        if (
          (dRec.op === 'add' || dRec.op === 'replace' || dRec.op === 'remove') &&
          typeof dRec.path === 'string'
        ) {
          ops.push({
            op: dRec.op,
            path: prefixStatePath(dRec.path),
            ...(dRec.value !== undefined ? { value: dRec.value } : {}),
          });
        }
      }
    }
    return ops.length > 0 ? { kind: 'patch', ops } : null;
  }

  if (rec.type === 'CUSTOM' && typeof rec.name === 'string' && rec.value && typeof rec.value === 'object') {
    return normalizeBridgeMessage({ type: rec.name, ...(rec.value as Record<string, unknown>) });
  }

  // MCP Apps JSON-RPC 2.0 host protocol
  if (rec.jsonrpc === '2.0' && typeof rec.method === 'string') {
    const params = (rec.params && typeof rec.params === 'object' ? rec.params : {}) as Record<
      string,
      unknown
    >;
    if (rec.method === 'ui/initialize') {
      const ctx = (params.hostContext && typeof params.hostContext === 'object'
        ? params.hostContext
        : {}) as Record<string, unknown>;
      return {
        kind: 'mcp_initialize_ack',
        surface: ctx.theme === 'light' || ctx.theme === 'dark' ? ctx.theme : undefined,
        dir: ctx.dir === 'ltr' || ctx.dir === 'rtl' ? ctx.dir : undefined,
        reply: {
          jsonrpc: '2.0',
          id: rec.id ?? null,
          result: {
            protocolVersion: '2025-11-21',
            hostInfo: { name: '@mosaic/ui/protocol', version: '8.0.0' },
            capabilities: { ui: { patch: true, reactiveState: true } },
          },
        },
      };
    }
    if (rec.method === 'ui/notifications/host-context-changed') {
      return {
        kind: 'theme',
        surface: params.theme === 'light' || params.theme === 'dark' ? params.theme : undefined,
        dir: params.dir === 'ltr' || params.dir === 'rtl' ? params.dir : undefined,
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
