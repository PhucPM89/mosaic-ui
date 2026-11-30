#!/usr/bin/env node
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { verifyUiLive } from './verify-ui-live.mjs';

const require = createRequire(import.meta.url);
let tsCompiler = null;
try {
  tsCompiler = require('typescript');
} catch {
  tsCompiler = null;
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

let protocolSchema = null;
let protocolLlmSchema = null;
const protocolDistPath = resolve(rootDir, 'dist-lib/components/ui/protocol/schema.js');
const protocolLlmDistPath = resolve(rootDir, 'dist-lib/components/ui/protocol/llmSchema.js');
const protocolSrcPath = resolve(rootDir, 'src/components/ui/protocol/schema.ts');
const protocolLlmSrcPath = resolve(rootDir, 'src/components/ui/protocol/llmSchema.ts');
if (existsSync(protocolDistPath)) {
  try {
    protocolSchema = await import(`file://${protocolDistPath.replace(/\\/g, '/')}`);
  } catch {
    protocolSchema = null;
  }
  if (existsSync(protocolLlmDistPath)) {
    try {
      protocolLlmSchema = await import(`file://${protocolLlmDistPath.replace(/\\/g, '/')}`);
    } catch {
      protocolLlmSchema = null;
    }
  }
} else if (existsSync(protocolSrcPath) && tsCompiler) {
  try {
    const loadTsCjs = (tsPath, extraGlobals = {}) => {
      const cjsOut = tsCompiler.transpileModule(readFileSync(tsPath, 'utf8'), {
        compilerOptions: {
          module: tsCompiler.ModuleKind.CommonJS,
          target: tsCompiler.ScriptTarget.ES2022,
        },
      }).outputText;
      const mod = { exports: {} };
      vm.runInNewContext(cjsOut, { exports: mod.exports, module: mod, ...extraGlobals });
      return mod.exports;
    };
    const constraintsPath = resolve(rootDir, 'src/components/ui/protocol/constraints.ts');
    const expressionsPath = resolve(rootDir, 'src/components/ui/protocol/expressions.ts');
    const constraintsExports = existsSync(constraintsPath) ? loadTsCjs(constraintsPath) : {};
    const expressionsExports = existsSync(expressionsPath) ? loadTsCjs(expressionsPath) : {};
    protocolSchema = loadTsCjs(protocolSrcPath, {
      require: (spec) => {
        if (spec === './constraints') return constraintsExports;
        if (spec === './expressions') return expressionsExports;
        throw new Error(`Unexpected require inside schema fallback: ${spec}`);
      },
    });
    if (existsSync(protocolLlmSrcPath)) {
      protocolLlmSchema = loadTsCjs(protocolLlmSrcPath, {
        require: (spec) => {
          if (spec === './constraints') return constraintsExports;
          if (spec === './schema') return protocolSchema;
          throw new Error(`Unexpected require inside llmSchema fallback: ${spec}`);
        },
      });
    }
  } catch {
    protocolSchema = null;
  }
}

export function getLlmSchemaTool({
  components,
  mode = 'compact',
  includeBind = true,
  includeConditions = true,
  includeActions = true,
  includeState,
} = {}) {
  if (!protocolLlmSchema?.compileLlmProtocolSchema) {
    throw new Error('LLM schema compiler unavailable; run `npm run build:lib` first.');
  }
  const schema = protocolLlmSchema.compileLlmProtocolSchema({
    components,
    mode,
    includeBind,
    includeConditions,
    includeActions,
    ...(typeof includeState === 'boolean' ? { includeState } : {}),
  });
  const bytes = Buffer.byteLength(JSON.stringify(schema), 'utf8');
  return {
    mode,
    bytes,
    approxTokens: Math.ceil(bytes / 4),
    schema,
  };
}

export function validateUiProtocolTool({
  payload,
  maxDepth = 12,
  maxNodes = 250,
  streaming = false,
} = {}) {
  if (payload === undefined || payload === null) {
    throw new Error('Parameter "payload" (MosaicUiNode object or JSON string) is required.');
  }
  if (!protocolSchema?.validateUiProtocol) {
    throw new Error('Protocol validator unavailable; run `npm run build:lib` first.');
  }
  return protocolSchema.validateUiProtocol(payload, { maxDepth, maxNodes, streaming });
}

let cachedRegistry = null;
let cachedRegistryMtime = -1;

function loadRegistry() {
  const regPath = resolve(rootDir, 'mosaic.registry.json');
  const mtime = statSync(regPath).mtimeMs;
  if (cachedRegistry && cachedRegistryMtime === mtime) {
    return cachedRegistry;
  }
  cachedRegistry = JSON.parse(readFileSync(regPath, 'utf8'));
  cachedRegistryMtime = mtime;
  return cachedRegistry;
}

function readDocText(relPath) {
  const full = resolve(rootDir, relPath);
  return existsSync(full) ? readFileSync(full, 'utf8') : '';
}

export function listComponents({ query = '', kind, locale = 'en' } = {}) {
  const registry = loadRegistry();
  const q = query.trim().toLowerCase();
  const guideById = new Map(registry.components.map((c) => [c.id, c]));

  return registry.primitives
    .filter((p) => {
      if (kind && p.kind !== kind) return false;
      if (!q) return true;
      const g = p.guideId ? guideById.get(p.guideId) : undefined;
      const hay = `${p.name} ${p.sourcePath} ${p.description ?? ''} ${g?.[locale]?.summary ?? ''}`.toLowerCase();
      return hay.includes(q);
    })
    .map((p) => ({
      name: p.name,
      kind: p.kind,
      imports: p.imports,
      cssSlice: p.cssSlice,
      cliCommand: p.cliCommand,
      summary: (p.guideId ? guideById.get(p.guideId)?.[locale]?.summary : undefined) ?? p.description,
    }));
}

export function getComponentSpec({ name, locale = 'en' }) {
  if (!name || typeof name !== 'string') {
    throw new Error('Parameter "name" (string) is required.');
  }
  const registry = loadRegistry();
  const q = name.trim().toLowerCase();
  const guideById = new Map(registry.components.map((c) => [c.id, c]));

  const match =
    registry.primitives.find((p) => p.name.toLowerCase() === q) ??
    registry.primitives.find((p) => (p.guideId ?? '').toLowerCase() === q);

  if (!match) {
    const suggestions = registry.primitives
      .filter((p) => p.name.toLowerCase().includes(q))
      .slice(0, 5)
      .map((p) => p.name);
    return {
      found: false,
      error: `Component "${name}" not found in mosaic.registry.json.`,
      suggestions,
    };
  }

  const guide = match.guideId ? guideById.get(match.guideId) : undefined;
  return {
    found: true,
    ...match,
    guide: guide ? guide[locale] ?? guide.en : undefined,
    previewImage: guide?.previewImage,
  };
}

export function searchTokens({ query = '' } = {}) {
  const registry = loadRegistry();
  const q = query.trim().toLowerCase();
  return (registry.tokens ?? []).filter(
    (t) =>
      !q ||
      t.name.toLowerCase().includes(q) ||
      String(t.light ?? '').toLowerCase().includes(q) ||
      String(t.dark ?? '').toLowerCase().includes(q),
  );
}

export function auditUiCode({ code, filename = 'Component.tsx' } = {}) {
  if (typeof code !== 'string') {
    throw new Error('Parameter "code" (string) is required.');
  }
  const issues = [];
  const isCss = filename.toLowerCase().endsWith('.css');

  if (isCss) {
    // Strip CSS /* ... */ comments (except rtl-physical-ok markers) so docs/notes never trigger false positives
    const cssNoComments = code.replace(/\/\*[\s\S]*?\*\//g, (m) =>
      m.includes('rtl-physical-ok') ? m : '',
    );
    if (/transition\s*:\s*all\b/i.test(cssNoComments)) {
      issues.push({
        rule: 'no-transition-all',
        severity: 'error',
        message: 'Avoid "transition: all"; list explicit CSS properties instead.',
      });
    }
    if (/#[0-9a-fA-F]{3,8}\b/.test(cssNoComments) || /\brgba?\s*\(/i.test(cssNoComments)) {
      issues.push({
        rule: 'semantic-tokens-only',
        severity: 'error',
        message: 'Hardcoded hex/rgb color literal detected in CSS. Consume variables from tokens.css.',
      });
    }
    if (/\bz-index\s*:\s*\d+/.test(cssNoComments)) {
      issues.push({
        rule: 'no-hardcoded-z-index',
        severity: 'error',
        message: 'Hardcoded numeric z-index detected. Use --z-base, --z-sticky, --z-dropdown, --z-popover, --z-modal, --z-toast, or --z-tooltip.',
      });
    }
    if (
      !cssNoComments.includes('rtl-physical-ok') &&
      (/\b(margin-left|margin-right|padding-left|padding-right|border-left|border-right|border-top-left-radius|border-top-right-radius|border-bottom-left-radius|border-bottom-right-radius|text-align:\s*(left|right)|transform-origin:\s*(left|right))\b/.test(
        cssNoComments,
      ) ||
        /(?:^|[;{\n\s])(left|right)\s*:/.test(cssNoComments))
    ) {
      issues.push({
        rule: 'logical-rtl-css',
        severity: 'error',
        message: 'Physical directional CSS detected. Use CSS Logical Properties (margin-inline-start, inset-inline-end, text-align: start/end) for RTL parity.',
      });
    }
  } else if (tsCompiler) {
    const sf = tsCompiler.createSourceFile(
      filename,
      code,
      tsCompiler.ScriptTarget.Latest,
      true,
      filename.toLowerCase().endsWith('.jsx') ? tsCompiler.ScriptKind.JSX : tsCompiler.ScriptKind.TSX,
    );

    const firstStmt = sf.statements[0];
    const hasUseClient = Boolean(
      firstStmt &&
        tsCompiler.isExpressionStatement(firstStmt) &&
        tsCompiler.isStringLiteral(firstStmt.expression) &&
        firstStmt.expression.text === 'use client',
    );

    let usesHook = false;
    let usesTooltip = false;
    let hasTooltipProvider = false;
    let definesApp = false;
    const seenRules = new Set();

    const pushOnce = (rule, severity, message) => {
      if (seenRules.has(rule)) return;
      seenRules.add(rule);
      issues.push({ rule, severity, message });
    };

    const getTagName = (node) => node.tagName.getText(sf);

    const visit = (node, insideButton = false) => {
      if (tsCompiler.isFunctionDeclaration(node) && node.name?.text === 'App') {
        definesApp = true;
      }

      if (tsCompiler.isCallExpression(node)) {
        const callee = node.expression;
        if (tsCompiler.isIdentifier(callee)) {
          if (callee.text === 'confirm' || callee.text === 'alert') {
            pushOnce(
              'use-mosaic-confirm',
              'error',
              'Use useConfirm() or useToast() from mosaic-ui-react instead of blocking browser confirm()/alert().',
            );
          }
          if (/^use[A-Z][A-Za-z0-9]*$/.test(callee.text)) {
            usesHook = true;
          }
        } else if (
          tsCompiler.isPropertyAccessExpression(callee) &&
          callee.expression.getText(sf) === 'window' &&
          (callee.name.text === 'confirm' || callee.name.text === 'alert')
        ) {
          pushOnce(
            'use-mosaic-confirm',
            'error',
            'Use useConfirm() or useToast() from mosaic-ui-react instead of blocking browser confirm()/alert().',
          );
        }
      }

      const isJsxOpening =
        tsCompiler.isJsxOpeningElement(node) || tsCompiler.isJsxSelfClosingElement(node);
      if (isJsxOpening) {
        const tag = getTagName(node);
        const isButtonLike = tag === 'button' || tag === 'Button' || tag === 'IconButton';
        if (insideButton && (isButtonLike || tag === 'a')) {
          pushOnce(
            'no-nested-buttons',
            'warning',
            'Nested interactive element inside button detected; keep controls as siblings or use Button asChild.',
          );
        }
        if (tag === 'IconButton') {
          const hasLabel = node.attributes.properties.some(
            (attr) =>
              (tsCompiler.isJsxAttribute(attr) && attr.name.getText(sf) === 'aria-label') ||
              tsCompiler.isJsxSpreadAttribute(attr),
          );
          if (!hasLabel) {
            pushOnce(
              'icon-button-aria-label',
              'error',
              '<IconButton> requires an explicit aria-label prop.',
            );
          }
        }
        if (tag === 'Tooltip') usesTooltip = true;
        if (tag === 'TooltipProvider') hasTooltipProvider = true;

        if (tsCompiler.isJsxOpeningElement(node) && isButtonLike) {
          // `<Button asChild><a href="..."/></Button>` delegates rendering to its child via Slot (no nested button!)
          const hasAsChild = node.attributes.properties.some(
            (attr) =>
              tsCompiler.isJsxAttribute(attr) &&
              attr.name.getText(sf) === 'asChild' &&
              (!attr.initializer ||
                (tsCompiler.isJsxExpression(attr.initializer) &&
                  attr.initializer.expression?.kind !== tsCompiler.SyntaxKind.FalseKeyword)),
          );
          tsCompiler.forEachChild(node.parent, (child) => {
            if (child !== node) visit(child, !hasAsChild);
          });
          return;
        }
      }

      tsCompiler.forEachChild(node, (child) => visit(child, insideButton));
    };

    visit(sf, false);

    if (usesHook && !hasUseClient) {
      pushOnce(
        'rsc-use-client',
        'warning',
        "Interactive React hooks require a top-level 'use client'; directive for Next.js App Router/RSC.",
      );
    }
    if (usesTooltip && definesApp && !hasTooltipProvider) {
      pushOnce(
        'tooltip-provider-root',
        'warning',
        'Wrap root App with <TooltipProvider> when rendering <Tooltip>.',
      );
    }
  } else {
    issues.push({
      rule: 'tsc-unavailable',
      severity: 'warning',
      message:
        'TypeScript AST compiler unavailable in this workspace; TSX/JSX check degraded to regex fallback (install typescript for full AST auditing).',
    });
    if (/\b(?:window\.)?(?:confirm|alert)\s*\(/.test(code)) {
      issues.push({
        rule: 'use-mosaic-confirm',
        severity: 'error',
        message: 'Use useConfirm() or useToast() from mosaic-ui-react instead of blocking browser confirm()/alert().',
      });
    }
    if (/<IconButton\b(?![^>]*aria-label)/s.test(code)) {
      issues.push({
        rule: 'icon-button-aria-label',
        severity: 'error',
        message: '<IconButton> requires an explicit aria-label prop.',
      });
    }
  }

  const degraded = !isCss && !tsCompiler;
  return {
    ok: !degraded && issues.every((i) => i.severity !== 'error') && issues.length === 0,
    degraded,
    filename,
    analyzer: isCss ? 'css-lint' : tsCompiler ? 'typescript-ast' : 'regex-fallback',
    issueCount: issues.length,
    issues,
  };
}

function parseColorRgb(input) {
  if (typeof input !== 'string') return null;
  const s = input.trim();
  const hex3 = /^#([0-9a-f]{3})$/i.exec(s);
  if (hex3) {
    const [r, g, b] = hex3[1].split('').map((c) => parseInt(c + c, 16));
    return [r, g, b];
  }
  const hex6 = /^#([0-9a-f]{6})$/i.exec(s);
  if (hex6) {
    return [
      parseInt(hex6[1].slice(0, 2), 16),
      parseInt(hex6[1].slice(2, 4), 16),
      parseInt(hex6[1].slice(4, 6), 16),
    ];
  }
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s);
  if (rgb) {
    return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  }
  return null;
}

function rgbToHex([r, g, b]) {
  return `#${[r, g, b]
    .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
    .join('')}`;
}

function relativeLuminance([r, g, b]) {
  const toLinear = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(rgbA, rgbB) {
  const l1 = relativeLuminance(rgbA);
  const l2 = relativeLuminance(rgbB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function findCompliantAccent(rgb, textRgb, targetRatio = 4.5) {
  const textLum = relativeLuminance(textRgb);
  const shouldDarken = textLum > 0.5;
  for (let step = 1; step <= 40; step++) {
    const t = step / 40;
    const candidate = shouldDarken
      ? rgb.map((c) => c * (1 - t))
      : rgb.map((c) => c + (255 - c) * t);
    if (contrastRatio(candidate, textRgb) >= targetRatio) {
      return {
        hex: rgbToHex(candidate),
        ratio: Number(contrastRatio(candidate, textRgb).toFixed(2)),
      };
    }
  }
  return null;
}

export function validateThemeContrast({
  accent,
  foreground = '#ffffff',
  background = '#ffffff',
  surface = 'light',
} = {}) {
  const targetColor = accent ?? foreground;
  const fgRgb = parseColorRgb(foreground);
  const bgRgb = parseColorRgb(accent ?? background);
  if (!fgRgb || !bgRgb) {
    throw new Error('Provide valid #hex or rgb() colors for accent/foreground/background.');
  }

  const ratio = Number(contrastRatio(fgRgb, bgRgb).toFixed(2));
  const passAA = ratio >= 4.5;
  const passAALarge = ratio >= 3.0;
  const passAAA = ratio >= 7.0;

  let suggestion = null;
  if (accent && !passAA) {
    suggestion = findCompliantAccent(bgRgb, fgRgb, 4.5);
  }

  const finalAccent = suggestion?.hex ?? targetColor;
  const surfaceBg = surface === 'dark' ? '#151b24' : '#ffffff';
  const surfaceRatio = accent
    ? Number(contrastRatio(parseColorRgb(finalAccent) ?? bgRgb, parseColorRgb(surfaceBg)).toFixed(2))
    : undefined;

  return {
    ok: passAA,
    ratio,
    wcag: {
      aaNormal: passAA,
      aaLargeOrUi: passAALarge,
      aaaNormal: passAAA,
    },
    ...(surfaceRatio !== undefined ? { accentOnSurfaceRatio: surfaceRatio } : {}),
    ...(suggestion
      ? {
          suggestedFix: {
            accent: suggestion.hex,
            ratio: suggestion.ratio,
            cssOverride: `:root${surface === 'dark' ? "[data-surface='dark']" : ''} {\n  --accent: ${suggestion.hex};\n  --text-on-accent: ${foreground};\n}`,
          },
        }
      : {}),
  };
}

export function composeScreen({ intent = '', locale = 'en' } = {}) {
  if (typeof intent !== 'string' || !intent.trim()) {
    throw new Error('Parameter "intent" (non-empty string) is required.');
  }
  const q = intent.toLowerCase();
  const imports = new Map();
  const providers = new Set(['MosaicI18nProvider']);
  const cliModules = new Set();
  const sections = [];

  const add = (subpath, comps, cliMods = []) => {
    const existing = imports.get(subpath) ?? new Set();
    for (const c of comps) existing.add(c);
    imports.set(subpath, existing);
    for (const m of cliMods) cliModules.add(m);
  };

  add('mosaic-ui-react/layout', ['Stack', 'Grid', 'Heading', 'Text'], ['Layout', 'Typography']);
  add('mosaic-ui-react/actions', ['Button'], ['Button']);

  if (/(ai|agent|chat|llm|prompt|stream|tool|diff|code)/.test(q)) {
    add('mosaic-ui-react/agent', ['StreamingMessage', 'ToolCallCard', 'PromptComposer', 'DiffViewer'], ['AgentUI', 'Productivity']);
    sections.push('Agent conversation thread with StreamingMessage, ToolCallCard approval gates, DiffViewer review, and IME-safe PromptComposer.');
  }
  if (/(core widget|micro|lightweight|protocol core)/.test(q)) {
    add('mosaic-ui-react/protocol/engine', ['createProtocolSession', 'connectProtocolStream', 'compileLlmProtocolSchema'], ['protocol']);
    add('mosaic-ui-react/protocol/core', ['MosaicCoreRenderer', 'applyProtocolPatch'], ['protocol']);
    add('mosaic-ui-react/protocol/host', ['McpCoreAppHost', 'useProtocolSession'], ['protocol']);
    sections.push('3-tier lightweight Generative UI runtime (mosaic-ui-react/protocol/engine + /core + /host) with SSE/NDJSON sessions & SEP-1865.');
  } else if (/(protocol|generative|schema|json-ui|mcp app)/.test(q)) {
    add('mosaic-ui-react/protocol/engine', ['compileLlmProtocolSchema', 'createProtocolSession', 'connectProtocolStream'], ['protocol']);
    add('mosaic-ui-react/protocol', ['MosaicRenderer', 'McpAppHost', 'useProtocolSession', 'validateUiProtocol', 'applyProtocolPatch'], ['protocol']);
    sections.push('Sandboxed 35-node Generative UI renderer (MosaicRenderer + BarList + streaming SSE/NDJSON session) and SEP-1865/AG-UI/A2UI McpAppHost.');
  }
  if (/(table|grid|crud|list|billing|invoice|user|log|audit|csv|analytics|dashboard|kpi|metric)/.test(q)) {
    add('mosaic-ui-react/data', ['DataTable', 'StatCard', 'BarList'], ['DataTable', 'StatCard', 'DataVisualization']);
    sections.push('KPI header using StatCard + virtualized DataTable with search, column toggle, and formula-safe CSV export.');
  }
  if (/(form|setting|profile|onboarding|login|signup|validation|checkout|filter)/.test(q)) {
    add('mosaic-ui-react/inputs', ['Field', 'Fieldset', 'FormErrorSummary', 'TextField', 'Select', 'Switch', 'DatePicker'], ['Form', 'TextField', 'Select', 'SelectionControls', 'DatePicker']);
    sections.push('Accessible native <form> grouped in Fieldset with Field wrappers, FormErrorSummary focus-jump, and form.reset() support.');
  }
  if (/(modal|dialog|drawer|confirm|delete|menu|tooltip|popover|command|palette)/.test(q)) {
    add('mosaic-ui-react/overlays', ['Dialog', 'ConfirmProvider', 'useConfirm', 'Tooltip', 'TooltipProvider', 'CommandPalette'], ['Dialog', 'ConfirmDialog', 'Overlay', 'CommandPalette']);
    providers.add('TooltipProvider');
    providers.add('ConfirmProvider');
    sections.push('Portal-backed Dialog/Drawer and non-blocking useConfirm() destructive confirmation flows.');
  }
  if (/(tab|step|wizard|nav|breadcrumb|pagination)/.test(q)) {
    add('mosaic-ui-react/navigation', ['Tabs', 'Breadcrumbs', 'Stepper', 'Pagination'], ['Tabs', 'Pagination', 'Stepper']);
    sections.push('Keyboard-navigable Breadcrumbs, Tabs/Stepper navigation with full RTL support.');
  }
  if (/(toast|alert|notify|banner|progress|status|loading)/.test(q)) {
    add('mosaic-ui-react/feedback', ['Alert', 'ToastProvider', 'useToast', 'Progress', 'Skeleton'], ['Alert', 'Feedback', 'Progress']);
    providers.add('ToastProvider');
    sections.push('Accessible Alert/ToastProvider status feedback and loading Skeletons.');
  }

  if (sections.length === 0) {
    add('mosaic-ui-react/data', ['StatCard'], ['StatCard']);
    add('mosaic-ui-react/feedback', ['Alert'], ['Alert']);
    sections.push('General responsive workspace composed with Stack, Grid, Heading, StatCard, Alert, and Button.');
  }

  const importStatements = [
    "import 'mosaic-ui-react/styles.css';",
    ...[...imports.entries()].map(
      ([subpath, set]) => `import { ${[...set].sort().join(', ')} } from '${subpath}';`,
    ),
  ];

  return {
    intent,
    locale,
    providers: [...providers],
    importStatements,
    cliCopyOwnCommand: `npx mosaic-ui add ${[...cliModules].sort().join(' ')}`,
    architectureBlueprint: sections,
    constraints: [
      'Wrap root with required providers and <MosaicI18nProvider locale="' + locale + '">',
      'Never use window.confirm()/alert(); use useConfirm() or useToast()',
      'Use semantic tokens from mosaic-ui-react/tokens.json and data-surface="dark" (or data-theme="dark")',
    ],
  };
}

const TOOLS = [
  {
    name: 'list_components',
    description: 'List mosaic-ui-react components, hooks, imports, CSS slices, and summaries.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional filter substring.' },
        kind: { type: 'string', enum: ['component', 'hook', 'utility'] },
        locale: { type: 'string', enum: ['en', 'vi'], default: 'en' },
      },
    },
  },
  {
    name: 'get_component_spec',
    description: 'Get full TypeScript AST prop schema, defaults, inherits, usage rules, and JSX example for a mosaic-ui-react component.',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: {
        name: { type: 'string', description: 'Component or guide name (e.g. Button, DataTable, StreamingMessage).' },
        locale: { type: 'string', enum: ['en', 'vi'], default: 'en' },
      },
    },
  },
  {
    name: 'search_tokens',
    description: 'Search semantic CSS custom properties from src/styles/tokens.css (light & dark values).',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Token substring (e.g. accent, danger, radius, surface, z-).' },
      },
    },
  },
  {
    name: 'audit_ui_code',
    description: 'Audit TSX/CSS code against mosaic-ui-react rules (tokens, z-index, logical RTL CSS, transition:all, RSC use client, IconButton aria-label, confirm).',
    inputSchema: {
      type: 'object',
      required: ['code'],
      properties: {
        code: { type: 'string' },
        filename: { type: 'string', default: 'Component.tsx' },
      },
    },
  },
  {
    name: 'validate_theme_contrast',
    description: 'Calculate WCAG 2.1 contrast ratio for brand accent or foreground/background pairs and auto-suggest nearest WCAG AA compliant hex override.',
    inputSchema: {
      type: 'object',
      properties: {
        accent: { type: 'string', description: 'Brand accent hex/rgb color tested against foreground text.' },
        foreground: { type: 'string', default: '#ffffff', description: 'Text color hex/rgb.' },
        background: { type: 'string', default: '#ffffff', description: 'Background color hex/rgb when accent is omitted.' },
        surface: { type: 'string', enum: ['light', 'dark'], default: 'light' },
      },
    },
  },
  {
    name: 'compose_screen',
    description: 'Generate an architectural blueprint, domain subpath imports, required providers, and CLI copy-own command for a target UI screen intent.',
    inputSchema: {
      type: 'object',
      required: ['intent'],
      properties: {
        intent: { type: 'string', description: 'Description of the screen or workflow to build.' },
        locale: { type: 'string', enum: ['en', 'vi'], default: 'en' },
      },
    },
  },
  {
    name: 'verify_ui_live',
    description: 'Closed-loop live browser verification: compiles TSX/JSX snippet with esbuild, mounts in Headless Chromium with mosaic-ui-react styles, and runs real axe-core WCAG 2.1 AA, color-contrast, RTL, and mobile viewport overflow checks.',
    inputSchema: {
      type: 'object',
      required: ['code'],
      properties: {
        code: { type: 'string', description: 'TSX/JSX component snippet to compile and verify live in Chromium.' },
        surface: { type: 'string', enum: ['light', 'dark'], default: 'light' },
        dir: { type: 'string', enum: ['ltr', 'rtl'], default: 'ltr' },
        locale: { type: 'string', enum: ['en', 'vi'], default: 'en' },
        viewportWidth: { type: 'number', default: 1280 },
        interactions: {
          type: 'array',
          description: 'Optional interactions executed before axe-core check (e.g. [{"focus": "#open"}, {"click": "#open"}, {"press": "Escape"}]).',
          items: {
            type: 'object',
            properties: {
              focus: { type: 'string' },
              click: { type: 'string' },
              fill: { type: 'string' },
              value: { type: 'string' },
              press: { type: 'string' },
              waitMs: { type: 'number' },
            },
          },
        },
        assertions: {
          type: 'array',
          description: 'Optional DOM/behavioural assertions checked after interactions (e.g. [{"focusedSelector": "#open"}, {"hiddenSelector": "[role=dialog]"}]).',
          items: {
            type: 'object',
            properties: {
              selector: { type: 'string' },
              textContains: { type: 'string' },
              countEquals: { type: 'number' },
              focusedSelector: { type: 'string' },
              hiddenSelector: { type: 'string' },
            },
          },
        },
      },
    },
  },
  {
    name: 'validate_ui_protocol',
    description: 'Validate and sanitize an LLM/Agent JSON UI tree or streaming partial JSON against the allowlisted mosaic-ui-react/protocol catalog (depth/node/payload budgets, URL safety, prototype & handler stripping).',
    inputSchema: {
      type: 'object',
      required: ['payload'],
      properties: {
        payload: { description: 'MosaicUiNode JSON object or raw/streaming JSON string.' },
        maxDepth: { type: 'number', default: 12 },
        maxNodes: { type: 'number', default: 250 },
        streaming: { type: 'boolean', default: false },
      },
    },
  },
  {
    name: 'get_llm_schema',
    description: 'Compile a bounded, provider-compliant JSON Schema (compact, openai-strict object envelope, or flat Gemini OpenAPI 3.0 subset) tailored to the requested Mosaic protocol components.',
    inputSchema: {
      type: 'object',
      properties: {
        components: {
          description: 'Array of Mosaic protocol component names (e.g. ["Stack","StatCard","BarList","Button"]) or "all".',
        },
        mode: {
          type: 'string',
          enum: ['compact', 'openai-strict', 'gemini'],
          default: 'compact',
        },
        includeBind: { type: 'boolean', default: true },
        includeConditions: { type: 'boolean', default: true },
        includeActions: { type: 'boolean', default: true },
        includeState: { type: 'boolean' },
      },
    },
  },
];

const RESOURCES = [
  { uri: 'mosaic://registry/index', name: 'Mosaic UI Compact Registry Index (~5KB)', mimeType: 'application/json' },
  { uri: 'mosaic://registry', name: 'Mosaic UI Full AST Registry v2', mimeType: 'application/json' },
  { uri: 'mosaic://protocol-schema', name: 'Mosaic UI Generative UI Protocol JSON Schema (35 nodes)', mimeType: 'application/json' },
  { uri: 'mosaic://tokens', name: 'Mosaic UI W3C DTCG Design Tokens', mimeType: 'application/json' },
  { uri: 'mosaic://agents', name: 'AGENTS.md Rules & Constraints', mimeType: 'text/markdown' },
  { uri: 'mosaic://llms', name: 'llms.txt Concise Component Index', mimeType: 'text/plain' },
];

export function handleRpcRequest(req) {
  if (!req || typeof req !== 'object' || !req.method) return null;
  const { id, method, params = {} } = req;

  if (method === 'notifications/initialized' || id === undefined) {
    return null;
  }

  try {
    if (method === 'initialize') {
      const registry = loadRegistry();
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          serverInfo: { name: 'mosaic-ui-mcp', version: registry.version },
          capabilities: { tools: {}, resources: {} },
        },
      };
    }

    if (method === 'ping') {
      return { jsonrpc: '2.0', id, result: {} };
    }

    if (method === 'tools/list') {
      return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
    }

    if (method === 'tools/call') {
      const toolName = params.name;
      const args = params.arguments ?? {};
      let payload;
      if (toolName === 'list_components') payload = listComponents(args);
      else if (toolName === 'get_component_spec') payload = getComponentSpec(args);
      else if (toolName === 'search_tokens') payload = searchTokens(args);
      else if (toolName === 'audit_ui_code') payload = auditUiCode(args);
      else if (toolName === 'validate_theme_contrast') payload = validateThemeContrast(args);
      else if (toolName === 'compose_screen') payload = composeScreen(args);
      else if (toolName === 'validate_ui_protocol') payload = validateUiProtocolTool(args);
      else if (toolName === 'get_llm_schema') payload = getLlmSchemaTool(args);
      else {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Unknown tool: ${toolName}` },
        };
      }
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
        },
      };
    }

    if (method === 'resources/list') {
      return { jsonrpc: '2.0', id, result: { resources: RESOURCES } };
    }

    if (method === 'resources/read') {
      const uri = params.uri;
      let text;
      let mimeType = 'text/plain';
      if (uri === 'mosaic://registry/index') {
        const reg = loadRegistry();
        text = JSON.stringify(
          {
            name: reg.name,
            version: reg.version,
            subpathExports: reg.subpathExports,
            totalPrimitives: reg.primitives.length,
            primitives: reg.primitives.map((p) => ({
              name: p.name,
              kind: p.kind,
              imports: p.imports,
              supportsRef: p.supportsRef,
              cli: p.cliCommand,
            })),
          },
          null,
          2,
        );
        mimeType = 'application/json';
      } else if (uri === 'mosaic://registry') {
        text = readDocText('mosaic.registry.json');
        mimeType = 'application/json';
      } else if (uri === 'mosaic://protocol-schema') {
        text = readDocText('mosaic.protocol.schema.json');
        mimeType = 'application/json';
      } else if (uri === 'mosaic://tokens') {
        text = readDocText('mosaic.tokens.json');
        mimeType = 'application/json';
      } else if (uri === 'mosaic://agents') {
        text = readDocText('AGENTS.md');
        mimeType = 'text/markdown';
      } else if (uri === 'mosaic://llms') {
        text = readDocText('llms.txt');
      } else {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: `Unknown resource URI: ${uri}` },
        };
      }
      return {
        jsonrpc: '2.0',
        id,
        result: { contents: [{ uri, mimeType, text }] },
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    };
  } catch (err) {
    return {
      jsonrpc: '2.0',
      id,
      error: {
        code: -32000,
        message: err instanceof Error ? err.message : String(err),
      },
    };
  }
}

export async function handleRpcRequestAsync(req) {
  if (!req || typeof req !== 'object' || !req.method) return null;
  if (req.method === 'tools/call' && req.params?.name === 'verify_ui_live') {
    const { id, params = {} } = req;
    if (id === undefined) return null;
    try {
      const payload = await verifyUiLive(params.arguments ?? {});
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
        },
      };
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32000,
          message: err instanceof Error ? err.message : String(err),
        },
      };
    }
  }
  return handleRpcRequest(req);
}

const isEntrypoint =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isEntrypoint) {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  let verifyQueue = Promise.resolve();
  const writeResponse = (obj) => {
    if (obj) process.stdout.write(`${JSON.stringify(obj)}\n`);
  };
  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      writeResponse({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: err instanceof Error ? err.message : 'Parse error' },
      });
      return;
    }
    const isSlowVerify = parsed?.method === 'tools/call' && parsed?.params?.name === 'verify_ui_live';
    if (isSlowVerify) {
      // Serialize heavy Chromium verifications without blocking fast metadata/audit tools
      verifyQueue = verifyQueue.then(async () => {
        try {
          writeResponse(await handleRpcRequestAsync(parsed));
        } catch (err) {
          writeResponse({
            jsonrpc: '2.0',
            id: parsed?.id ?? null,
            error: { code: -32000, message: err instanceof Error ? err.message : String(err) },
          });
        }
      });
    } else {
      try {
        writeResponse(handleRpcRequest(parsed));
      } catch (err) {
        writeResponse({
          jsonrpc: '2.0',
          id: parsed?.id ?? null,
          error: { code: -32000, message: err instanceof Error ? err.message : String(err) },
        });
      }
    }
  });
}
