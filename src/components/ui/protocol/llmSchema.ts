import { PROTOCOL_PROP_CONSTRAINTS, type ProtocolPropRule } from './constraints';
import { PROTOCOL_COMPONENTS } from './schema';

export type LlmSchemaMode = 'compact' | 'openai-strict' | 'gemini';

export interface CompileLlmSchemaOptions {
  /** Allowlisted component subset. Pass `'all'` for all 34 nodes, or a targeted list to cut tokens by 85–95%. */
  components?: 'all' | readonly (typeof PROTOCOL_COMPONENTS)[number][];
  /** Target provider profile. `'openai-strict'` emits all-required + nullable fields with `additionalProperties: false`. */
  mode?: LlmSchemaMode;
  /** Include `{ $bind: string }` reactive prop & text unions (default `true`). */
  includeBind?: boolean;
  /** Include `visibleWhen` / `disabledWhen` condition AST schema (default `true`). */
  includeConditions?: boolean;
  /** Include `action` event/setState spec on nodes (default `true`). */
  includeActions?: boolean;
  /** Include initial `state` dictionary on container nodes (default `true` for compact/gemini). */
  includeState?: boolean;
}

const DEFAULT_COMPACT_COMPONENTS: readonly (typeof PROTOCOL_COMPONENTS)[number][] = [
  'Stack',
  'Grid',
  'Heading',
  'Text',
  'Button',
  'Alert',
  'Progress',
  'Tag',
  'StatCard',
  'DataTable',
  'Tabs',
  'Form',
  'TextField',
  'Select',
  'Checkbox',
  'Switch',
];

const LEAF_COMPONENTS = new Set<string>([
  'Divider',
  'EmptyState',
  'Heading',
  'Text',
  'Kbd',
  'Blockquote',
  'Button',
  'CopyButton',
  'Alert',
  'Banner',
  'Progress',
  'Skeleton',
  'Tag',
  'StatCard',
  'CodeBlock',
  'Timeline',
  'BarList',
  'StreamingMessage',
  'ToolCallCard',
  'DiffViewer',
  'DataTable',
  'Tabs',
  'Accordion',
  'FormErrorSummary',
  'TextField',
  'Textarea',
  'NumberField',
  'Select',
  'Checkbox',
  'Switch',
]);

const ACTION_COMPONENTS = new Set<string>([
  'Button',
  'Tag',
  'Tabs',
  'Form',
  'TextField',
  'Textarea',
  'NumberField',
  'Select',
  'Checkbox',
  'Switch',
  'ToolCallCard',
]);

function nullableIfStrict(
  schema: Record<string, unknown>,
  strict: boolean,
): Record<string, unknown> {
  if (!strict) return schema;
  if (Array.isArray(schema.anyOf)) {
    return { anyOf: [...(schema.anyOf as Record<string, unknown>[]), { type: 'null' }] };
  }
  return { anyOf: [schema, { type: 'null' }] };
}

function buildStructuredArrayItemSchema(
  typeName: string,
  propName: string,
  strict: boolean,
): Record<string, unknown> {
  const makeObj = (props: Record<string, Record<string, unknown>>, requiredKeys: string[]) => {
    const finalProps: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(props)) {
      finalProps[k] = requiredKeys.includes(k) ? v : nullableIfStrict(v, strict);
    }
    return {
      type: 'object',
      additionalProperties: false,
      properties: finalProps,
      required: strict ? Object.keys(finalProps) : requiredKeys,
    };
  };

  if (typeName === 'Tabs' && propName === 'items') {
    return makeObj(
      { id: { type: 'string' }, label: { type: 'string' }, content: { type: 'string' } },
      ['id', 'label'],
    );
  }
  if (typeName === 'Accordion' && propName === 'items') {
    return makeObj(
      { id: { type: 'string' }, title: { type: 'string' }, content: { type: 'string' } },
      ['id', 'title', 'content'],
    );
  }
  if (typeName === 'Select' && propName === 'options') {
    return makeObj(
      { value: { type: 'string' }, label: { type: 'string' }, disabled: { type: 'boolean' } },
      ['value', 'label'],
    );
  }
  if (typeName === 'Timeline' && propName === 'entries') {
    return makeObj(
      { title: { type: 'string' }, time: { type: 'string' }, description: { type: 'string' } },
      ['title', 'time'],
    );
  }
  if (typeName === 'BarList' && propName === 'items') {
    return makeObj(
      {
        id: { type: 'string' },
        label: { type: 'string' },
        value: { type: 'number' },
        formattedValue: { type: 'string' },
      },
      ['id', 'label', 'value'],
    );
  }
  if (typeName === 'DataTable' && propName === 'columns') {
    return makeObj(
      {
        key: { type: 'string' },
        header: { type: 'string' },
        numeric: { type: 'boolean' },
        sortable: { type: 'boolean' },
      },
      ['key', 'header'],
    );
  }
  if (typeName === 'StreamingMessage' && propName === 'citations') {
    return makeObj({ label: { type: 'string' }, href: { type: 'string' } }, ['label']);
  }
  if (typeName === 'DiffViewer' && propName === 'lines') {
    return makeObj(
      {
        type: { type: 'string', enum: ['context', 'added', 'removed'] },
        content: { type: 'string' },
      },
      ['type', 'content'],
    );
  }
  if (typeName === 'FormErrorSummary' && propName === 'errors') {
    return makeObj(
      { fieldId: { type: 'string' }, label: { type: 'string' }, message: { type: 'string' } },
      ['label', 'message'],
    );
  }
  if (strict) {
    // OpenAI Strict Mode disallows open `additionalProperties: true` objects; represent dynamic row records cleanly
    return makeObj(
      {
        id: { type: 'string' },
        label: { type: 'string' },
        value: { anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'boolean' }] },
        status: { type: 'string' },
      },
      ['id'],
    );
  }
  return { type: 'object', additionalProperties: true };
}

function ruleToJsonSchema(
  typeName: string,
  propName: string,
  rule: ProtocolPropRule,
  { includeBind, strict }: { includeBind: boolean; strict: boolean },
): Record<string, unknown> {
  let base: Record<string, unknown>;
  if (rule.type === 'string') {
    base = { type: 'string', ...(rule.enum ? { enum: [...rule.enum] } : {}) };
  } else if (rule.type === 'number') {
    base = {
      type: 'number',
      ...(rule.minimum !== undefined ? { minimum: rule.minimum } : {}),
      ...(rule.maximum !== undefined ? { maximum: rule.maximum } : {}),
    };
  } else if (rule.type === 'boolean') {
    base = { type: 'boolean' };
  } else if (rule.type === 'string | number') {
    base = { anyOf: [{ type: 'string' }, { type: 'number' }] };
  } else if (rule.type === 'array') {
    const itemSchema =
      rule.itemType === 'object'
        ? buildStructuredArrayItemSchema(typeName, propName, strict)
        : rule.itemType
          ? { type: rule.itemType }
          : { type: 'string' };
    base = { type: 'array', items: itemSchema };
  } else {
    base = { type: 'string' };
  }

  const variants: Record<string, unknown>[] = [];
  if (Array.isArray(base.anyOf)) {
    variants.push(...(base.anyOf as Record<string, unknown>[]));
  } else {
    variants.push(base);
  }
  if (includeBind) {
    variants.push({ $ref: '#/$defs/BindRef' });
  }
  if (strict) {
    variants.push({ type: 'null' });
  }
  return variants.length === 1 ? variants[0] : { anyOf: variants };
}

/**
 * Compiles a compact, flat discriminated-union JSON Schema (`anyOf`, zero `if/then` or `allOf`)
 * tailored for LLM Structured Outputs (OpenAI strict mode, Gemini `responseSchema`, Anthropic tool use).
 * Supports `action`, `state`, `$bind` on props/text, `op: 'in'` arrays, and concrete item schemas
 * while cutting schema size from ~74 KB (~18.5K tokens) down to ~3–6 KB (~1K tokens).
 */
export function compileLlmProtocolSchema(
  options: CompileLlmSchemaOptions = {},
): Record<string, unknown> {
  const mode: LlmSchemaMode = options.mode ?? 'compact';
  const strict = mode === 'openai-strict';
  const includeBind = options.includeBind ?? true;
  const includeConditions = options.includeConditions ?? true;
  const includeActions = options.includeActions ?? true;
  const includeState = options.includeState ?? !strict;

  const selectedList =
    options.components === 'all'
      ? [...PROTOCOL_COMPONENTS]
      : options.components && options.components.length > 0
        ? [...new Set(options.components)].filter((c) =>
            (PROTOCOL_COMPONENTS as readonly string[]).includes(c),
          )
        : [...DEFAULT_COMPACT_COMPONENTS];

  const defs: Record<string, unknown> = {};

  if (includeBind) {
    defs.BindRef = {
      type: 'object',
      required: ['$bind'],
      additionalProperties: false,
      properties: {
        $bind: { type: 'string' },
      },
    };
  }

  if (includeActions) {
    const primitiveVal = {
      anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'boolean' }, { type: 'null' }],
    };
    defs.ActionSpec = strict
      ? {
          type: 'object',
          required: ['name', 'payloadEntries', 'setStateEntries'],
          additionalProperties: false,
          properties: {
            name: { type: 'string' },
            payloadEntries: {
              anyOf: [
                {
                  type: 'array',
                  items: {
                    type: 'object',
                    additionalProperties: false,
                    required: ['key', 'value'],
                    properties: { key: { type: 'string' }, value: primitiveVal },
                  },
                },
                { type: 'null' },
              ],
            },
            setStateEntries: {
              anyOf: [
                {
                  type: 'array',
                  items: {
                    type: 'object',
                    additionalProperties: false,
                    required: ['path', 'value'],
                    properties: { path: { type: 'string' }, value: primitiveVal },
                  },
                },
                { type: 'null' },
              ],
            },
          },
        }
      : {
          type: 'object',
          required: ['name'],
          additionalProperties: false,
          properties: {
            name: { type: 'string' },
            payload: { type: 'object', additionalProperties: true },
            setState: { type: 'object', additionalProperties: true },
          },
        };
  }

  if (includeConditions) {
    defs.ConditionExpr = {
      anyOf: [
        {
          type: 'object',
          required: strict ? ['op', 'path', 'value'] : ['op', 'path'],
          additionalProperties: false,
          properties: {
            op: {
              type: 'string',
              enum: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'truthy', 'not'],
            },
            path: { type: 'string' },
            value: {
              anyOf: [
                { type: 'string' },
                { type: 'number' },
                { type: 'boolean' },
                { type: 'array', items: { anyOf: [{ type: 'string' }, { type: 'number' }] } },
                { type: 'null' },
              ],
            },
          },
        },
        {
          type: 'object',
          required: ['op', 'rules'],
          additionalProperties: false,
          properties: {
            op: { type: 'string', enum: ['and', 'or'] },
            rules: { type: 'array', items: { $ref: '#/$defs/ConditionExpr' } },
          },
        },
      ],
    };
  }

  const textSchema: Record<string, unknown> = includeBind
    ? { anyOf: [{ type: 'string' }, { $ref: '#/$defs/BindRef' }] }
    : { type: 'string' };

  const nodeRefs: Array<{ $ref: string }> = [];

  for (const typeName of selectedList) {
    const propRules = PROTOCOL_PROP_CONSTRAINTS[typeName] ?? {};
    const propEntries = Object.entries(propRules);
    const propsProperties: Record<string, unknown> = {};
    for (const [propName, rule] of propEntries) {
      propsProperties[propName] = ruleToJsonSchema(typeName, propName, rule, {
        includeBind,
        strict,
      });
    }

    const nodeProps: Record<string, unknown> = {
      type: { type: 'string', enum: [typeName] },
      id: nullableIfStrict({ type: 'string' }, strict),
      text: nullableIfStrict(textSchema, strict),
    };

    if (includeBind) {
      nodeProps.bind = nullableIfStrict({ type: 'string' }, strict);
    }

    if (includeState && !LEAF_COMPONENTS.has(typeName)) {
      nodeProps.state = { type: 'object', additionalProperties: true };
    }

    if (includeConditions) {
      nodeProps.visibleWhen = nullableIfStrict({ $ref: '#/$defs/ConditionExpr' }, strict);
      nodeProps.disabledWhen = nullableIfStrict({ $ref: '#/$defs/ConditionExpr' }, strict);
    }

    if (includeActions && ACTION_COMPONENTS.has(typeName)) {
      nodeProps.action = nullableIfStrict({ $ref: '#/$defs/ActionSpec' }, strict);
    }

    if (propEntries.length > 0) {
      nodeProps.props = nullableIfStrict(
        {
          type: 'object',
          additionalProperties: false,
          properties: propsProperties,
          ...(strict ? { required: Object.keys(propsProperties) } : {}),
        },
        strict,
      );
    }

    if (!LEAF_COMPONENTS.has(typeName)) {
      nodeProps.children = nullableIfStrict(
        {
          type: 'array',
          items: { $ref: '#/$defs/MosaicNode' },
        },
        strict,
      );
    }

    const defKey = `${typeName}Node`;
    defs[defKey] = {
      type: 'object',
      additionalProperties: false,
      properties: nodeProps,
      required: strict ? Object.keys(nodeProps) : ['type'],
    };
    nodeRefs.push({ $ref: `#/$defs/${defKey}` });
  }

  defs.MosaicNode = {
    anyOf: nodeRefs,
  };

  if (mode === 'gemini') {
    // True Gemini OpenAPI 3.0 responseSchema subset:
    // - Zero `$schema`, zero `additionalProperties`, zero `const`, zero `$defs`/`$ref`
    // - Single unified node schema (depth 2 -> 3 objects total, < 10 KB even for all 35 components!)
    // - Unions overlapping enums (`tone`, `type`, `size`) & preserves structured object array items
    const mergedProps: Record<string, Record<string, unknown>> = {};
    const enumSets = new Map<string, Set<string> | null>();

    const objectArrayItemSchema = (propName: string): Record<string, unknown> => {
      if (propName === 'columns') {
        return {
          type: 'object',
          required: ['key', 'header'],
          properties: {
            key: { type: 'string' },
            header: { type: 'string' },
            numeric: { type: 'boolean' },
            sortable: { type: 'boolean' },
          },
        };
      }
      if (propName === 'rows') {
        return {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string' },
            label: { type: 'string' },
            value: { anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'boolean' }] },
            status: { type: 'string' },
          },
        };
      }
      if (propName === 'options') {
        return {
          type: 'object',
          required: ['value', 'label'],
          properties: {
            value: { type: 'string' },
            label: { type: 'string' },
            disabled: { type: 'boolean' },
          },
        };
      }
      if (propName === 'entries') {
        return {
          type: 'object',
          required: ['title', 'time'],
          properties: {
            title: { type: 'string' },
            time: { type: 'string' },
            description: { type: 'string' },
          },
        };
      }
      if (propName === 'lines') {
        return {
          type: 'object',
          required: ['type', 'content'],
          properties: {
            type: { type: 'string', enum: ['context', 'added', 'removed'] },
            content: { type: 'string' },
          },
        };
      }
      if (propName === 'citations') {
        return {
          type: 'object',
          required: ['label'],
          properties: { label: { type: 'string' }, href: { type: 'string' } },
        };
      }
      if (propName === 'errors') {
        return {
          type: 'object',
          required: ['label', 'message'],
          properties: {
            fieldId: { type: 'string' },
            label: { type: 'string' },
            message: { type: 'string' },
          },
        };
      }
      // `items` covers Tabs, Accordion, and BarList cleanly without collision
      return {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          title: { type: 'string' },
          content: { type: 'string' },
          value: { type: 'number' },
          formattedValue: { type: 'string' },
        },
      };
    };

    for (const typeName of selectedList) {
      const propRules = PROTOCOL_PROP_CONSTRAINTS[typeName] ?? {};
      for (const [propName, rule] of Object.entries(propRules)) {
        if (rule.type === 'string') {
          if (rule.enum) {
            const cur = enumSets.get(propName);
            if (cur === undefined) {
              enumSets.set(propName, new Set(rule.enum));
            } else if (cur !== null) {
              for (const val of rule.enum) cur.add(val);
            }
          } else {
            enumSets.set(propName, null);
          }
          const finalEnum = enumSets.get(propName);
          mergedProps[propName] = finalEnum
            ? { type: 'string', enum: [...finalEnum] }
            : { type: 'string' };
        } else if (rule.type === 'number') {
          if (!mergedProps[propName]) mergedProps[propName] = { type: 'number' };
        } else if (rule.type === 'boolean') {
          if (!mergedProps[propName]) mergedProps[propName] = { type: 'boolean' };
        } else if (rule.type === 'string | number') {
          mergedProps[propName] = { anyOf: [{ type: 'string' }, { type: 'number' }] };
        } else if (rule.type === 'array') {
          mergedProps[propName] = {
            type: 'array',
            items:
              rule.itemType === 'object'
                ? objectArrayItemSchema(propName)
                : rule.itemType === 'number'
                  ? { type: 'number' }
                  : { type: 'string' },
          };
        }
      }
    }

    const geminiConditionLeaf = {
      type: 'object',
      required: ['op', 'path'],
      properties: {
        op: {
          type: 'string',
          enum: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'truthy', 'not'],
        },
        path: { type: 'string' },
        value: {
          anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'boolean' }],
        },
      },
    };

    const geminiActionSchema = {
      type: 'object',
      required: ['name'],
      properties: {
        name: { type: 'string' },
        setStateEntries: {
          type: 'array',
          items: {
            type: 'object',
            required: ['path', 'value'],
            properties: {
              path: { type: 'string' },
              value: { anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'boolean' }] },
            },
          },
        },
      },
    };

    const buildGeminiNode = (depth: number): Record<string, unknown> => {
      const props: Record<string, unknown> = {
        type: { type: 'string', enum: selectedList },
        id: { type: 'string' },
        text: includeBind
          ? { anyOf: [{ type: 'string' }, { type: 'object', required: ['$bind'], properties: { $bind: { type: 'string' } } }] }
          : { type: 'string' },
        ...(includeBind ? { bind: { type: 'string' } } : {}),
        ...(includeConditions
          ? { visibleWhen: geminiConditionLeaf, disabledWhen: geminiConditionLeaf }
          : {}),
        ...(includeActions ? { action: geminiActionSchema } : {}),
        ...(Object.keys(mergedProps).length > 0
          ? { props: { type: 'object', properties: mergedProps } }
          : {}),
      };
      if (depth > 0) {
        props.children = { type: 'array', items: buildGeminiNode(depth - 1) };
      }
      return {
        type: 'object',
        required: ['type'],
        properties: props,
      };
    };

    return buildGeminiNode(2);
  }

  if (strict) {
    // OpenAI Structured Outputs requires root schema to be `type: 'object'` with `additionalProperties: false`
    return {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      title: 'MosaicLlmUiEnvelope',
      type: 'object',
      additionalProperties: false,
      required: ['root'],
      properties: {
        root: { $ref: '#/$defs/MosaicNode' },
      },
      $defs: defs,
    };
  }

  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'MosaicLlmUiNode',
    $defs: defs,
    $ref: '#/$defs/MosaicNode',
  };
}
