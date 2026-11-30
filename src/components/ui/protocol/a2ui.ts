import { cloneCleanJson, type ProtocolPatchOp } from './patch';
import type { MosaicUiNode } from './schema';

export type A2uiAdaptedCommand =
  | { kind: 'render'; node?: MosaicUiNode; streaming?: boolean; preserveState?: boolean }
  | { kind: 'state_snapshot'; snapshot: Record<string, unknown> }
  | { kind: 'state_delta'; ops: readonly ProtocolPatchOp[] };

const A2UI_COMPONENT_MAP: Record<string, { type: string; defaultProps?: Record<string, unknown> }> = {
  Column: { type: 'Stack', defaultProps: { direction: 'vertical' } },
  Row: { type: 'Stack', defaultProps: { direction: 'horizontal' } },
  Card: { type: 'Stack', defaultProps: { direction: 'vertical', gap: 12 } },
  List: { type: 'Stack', defaultProps: { direction: 'vertical', gap: 8 } },
  CheckBox: { type: 'Checkbox' },
  Checkbox: { type: 'Checkbox' },
  TextField: { type: 'TextField' },
  TextArea: { type: 'Textarea' },
  Button: { type: 'Button' },
  Text: { type: 'Text' },
  Heading: { type: 'Heading' },
  Divider: { type: 'Divider' },
  Tabs: { type: 'Tabs' },
  Alert: { type: 'Alert' },
  Tag: { type: 'Tag' },
  StatCard: { type: 'StatCard' },
  Progress: { type: 'Progress' },
  DataTable: { type: 'DataTable' },
  Form: { type: 'Form' },
  Select: { type: 'Select' },
  Switch: { type: 'Switch' },
};

function unwrapA2uiValue(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.literalString === 'string') return rec.literalString;
  if (typeof rec.literalNumber === 'number') return rec.literalNumber;
  if (typeof rec.literalBoolean === 'boolean') return rec.literalBoolean;
  if (typeof rec.path === 'string') return { $bind: rec.path };
  return raw;
}

function buildMosaicTreeFromA2uiComponents(
  components: readonly Record<string, unknown>[],
  rootId?: string,
): MosaicUiNode | null {
  const byId = new Map<string, Record<string, unknown>>();
  for (const item of components) {
    if (item && typeof item === 'object' && typeof item.id === 'string') {
      byId.set(item.id, item);
    }
  }
  if (byId.size === 0) return null;

  const entryId =
    (rootId && byId.has(rootId) ? rootId : null) ??
    (byId.has('root') ? 'root' : components[0]?.id);
  if (typeof entryId !== 'string' || !byId.has(entryId)) return null;

  const convert = (id: string, visited = new Set<string>()): MosaicUiNode | null => {
    if (visited.has(id) || visited.size > 250) return null;
    const raw = byId.get(id);
    if (!raw) return null;
    const nextVisited = new Set(visited);
    nextVisited.add(id);

    // Support both A2UI v0.8 `{ id, component: { Column: { children: { explicitList } } } }`
    // and A2UI v0.9 flat `{ id, component: "Column", children: ["c1"] }`
    let compName = '';
    let compProps: Record<string, unknown> = {};
    if (typeof raw.component === 'string') {
      compName = raw.component;
      for (const [k, v] of Object.entries(raw)) {
        if (k !== 'id' && k !== 'component') compProps[k] = v;
      }
    } else if (raw.component && typeof raw.component === 'object' && !Array.isArray(raw.component)) {
      const entries = Object.entries(raw.component as Record<string, unknown>);
      if (entries.length > 0) {
        compName = entries[0][0];
        if (entries[0][1] && typeof entries[0][1] === 'object' && !Array.isArray(entries[0][1])) {
          compProps = entries[0][1] as Record<string, unknown>;
        }
      }
    }

    const mapped = A2UI_COMPONENT_MAP[compName] ?? { type: compName || 'Stack' };
    const outProps: Record<string, unknown> = { ...(mapped.defaultProps ?? {}) };
    let text: string | { $bind: string } | undefined;
    let childIds: string[] = [];
    let bind: string | undefined;
    let action: MosaicUiNode['action'];

    for (const [k, rawVal] of Object.entries(compProps)) {
      if (k === 'children') {
        if (Array.isArray(rawVal)) {
          childIds = rawVal.filter((x): x is string => typeof x === 'string');
        } else if (rawVal && typeof rawVal === 'object' && Array.isArray((rawVal as { explicitList?: unknown }).explicitList)) {
          childIds = ((rawVal as { explicitList: unknown[] }).explicitList).filter(
            (x): x is string => typeof x === 'string',
          );
        }
        continue;
      }
      if (k === 'child' && typeof rawVal === 'string') {
        childIds.push(rawVal);
        continue;
      }
      if (k === 'text' || k === 'label') {
        const unwrapped = unwrapA2uiValue(rawVal);
        const isTextBearing =
          mapped.type === 'Text' || mapped.type === 'Heading' || mapped.type === 'Button';
        if (typeof unwrapped === 'string') {
          if (isTextBearing) {
            text = unwrapped;
          } else {
            outProps.label = unwrapped;
          }
        } else if (
          unwrapped &&
          typeof unwrapped === 'object' &&
          '$bind' in (unwrapped as Record<string, unknown>)
        ) {
          if (isTextBearing) {
            text = unwrapped as { $bind: string };
          } else {
            outProps.label = unwrapped;
          }
        }
        continue;
      }
      if (k === 'action' && rawVal && typeof rawVal === 'object' && !Array.isArray(rawVal)) {
        const aRec = rawVal as Record<string, unknown>;
        if (typeof aRec.name === 'string') {
          action = { name: aRec.name };
        }
        continue;
      }
      if (k === 'value' || k === 'checked') {
        const unwrapped = unwrapA2uiValue(rawVal);
        if (unwrapped && typeof unwrapped === 'object' && '$bind' in (unwrapped as Record<string, unknown>)) {
          bind = String((unwrapped as { $bind: string }).$bind);
        } else {
          outProps[k] = unwrapped;
        }
        continue;
      }
      outProps[k] = unwrapA2uiValue(rawVal);
    }

    const children = childIds
      .map((cid) => convert(cid, nextVisited))
      .filter((n): n is MosaicUiNode => n !== null);

    return {
      type: mapped.type,
      id,
      ...(bind ? { bind } : {}),
      ...(text !== undefined ? { text } : {}),
      ...(Object.keys(outProps).length > 0 ? { props: outProps } : {}),
      ...(action ? { action } : {}),
      ...(children.length > 0 ? { children } : {}),
    };
  };

  return convert(entryId);
}

/**
 * Translates A2UI declarative wire messages (`updateComponents`, `updateDataModel`, `deleteSurface`)
 * into `mosaic-ui-react/protocol` render and reactive state commands.
 */
export function adaptA2uiMessage(msg: unknown): A2uiAdaptedCommand | null {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return null;
  const rec = msg as Record<string, unknown>;

  const updateComps =
    rec.type === 'updateComponents'
      ? rec
      : rec.updateComponents && typeof rec.updateComponents === 'object'
        ? (rec.updateComponents as Record<string, unknown>)
        : null;
  if (updateComps && Array.isArray(updateComps.components)) {
    const node = buildMosaicTreeFromA2uiComponents(
      updateComps.components as Record<string, unknown>[],
      typeof updateComps.root === 'string' ? updateComps.root : undefined,
    );
    if (node) return { kind: 'render', node, streaming: false, preserveState: true };
    return null;
  }

  const updateData =
    rec.type === 'updateDataModel'
      ? rec
      : rec.updateDataModel && typeof rec.updateDataModel === 'object'
        ? (rec.updateDataModel as Record<string, unknown>)
        : null;
  if (updateData) {
    const rawPath = typeof updateData.path === 'string' ? updateData.path.trim() : '/';
    const val = updateData.value !== undefined ? updateData.value : updateData.contents;
    if ((rawPath === '' || rawPath === '/') && val && typeof val === 'object' && !Array.isArray(val)) {
      return {
        kind: 'state_snapshot',
        snapshot: cloneCleanJson(val as Record<string, unknown>),
      };
    }
    const normPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    return {
      kind: 'state_delta',
      ops: [{ op: 'add', path: normPath, value: cloneCleanJson(val) }],
    };
  }

  if (rec.type === 'deleteSurface' || 'deleteSurface' in rec) {
    return { kind: 'render', node: undefined, streaming: false };
  }

  return null;
}
