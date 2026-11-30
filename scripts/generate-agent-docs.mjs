import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname, basename, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

const CSS_DOMAIN_MAP = {
  Button: 'styles/actions.css',
  ActionControls: 'styles/actions.css',
  SplitButton: 'styles/overlays.css',
  SegmentedControl: 'styles/navigation.css',
  Tabs: 'styles/navigation.css',
  Pagination: 'styles/navigation.css',
  Stepper: 'styles/navigation.css',
  TextField: 'styles/inputs.css',
  Select: 'styles/inputs.css',
  SelectionControls: 'styles/inputs.css',
  Slider: 'styles/inputs.css',
  DatePicker: 'styles/inputs.css',
  Combobox: 'styles/inputs.css',
  FileDropzone: 'styles/inputs.css',
  PinInput: 'styles/inputs.css',
  ExtraInputs: 'styles/inputs.css',
  TimePicker: 'styles/inputs.css',
  Form: 'styles/inputs.css',
  DropdownMenu: 'styles/overlays.css',
  Dialog: 'styles/overlays.css',
  CommandPalette: 'styles/overlays.css',
  Overlay: 'styles/overlays.css',
  ContextMenu: 'styles/overlays.css',
  ConfirmDialog: 'styles/overlays.css',
  Alert: 'styles/feedback.css',
  Feedback: 'styles/feedback.css',
  Disclosure: 'styles/feedback.css',
  Progress: 'styles/feedback.css',
  Avatar: 'styles/feedback.css',
  DataTable: 'styles/data.css',
  TreeView: 'styles/data.css',
  ResizableSplit: 'styles/data.css',
  DataVisualization: 'styles/data.css',
  StatCard: 'styles/data.css',
  Layout: 'styles/layout.css',
  Typography: 'styles/layout.css',
  Productivity: 'styles/productivity.css',
  AgentUI: 'styles/productivity.css',
};

function toPosix(p) {
  return p.replace(/\\/g, '/');
}

function extractExportsFromIndex(indexPath) {
  const sourceText = readFileSync(indexPath, 'utf8');
  const sf = ts.createSourceFile(indexPath, sourceText, ts.ScriptTarget.Latest, true);
  const modules = [];

  sf.forEachChild((node) => {
    if (
      ts.isExportDeclaration(node) &&
      node.exportClause &&
      ts.isNamedExports(node.exportClause) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const values = [];
      const types = [];
      for (const el of node.exportClause.elements) {
        const name = el.name.text;
        if (el.isTypeOnly) types.push(name);
        else values.push(name);
      }
      modules.push({
        module: node.moduleSpecifier.text,
        exports: values,
        types,
      });
    }
  });
  return modules;
}

function evalStringLiteral(node) {
  if (!node) return undefined;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  return undefined;
}

function evalObjectProperty(node) {
  if (!node) return undefined;
  const str = evalStringLiteral(node);
  if (str !== undefined) return str;
  if (ts.isObjectLiteralExpression(node)) {
    const obj = {};
    for (const prop of node.properties) {
      if (ts.isPropertyAssignment(prop)) {
        const key =
          ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)
            ? prop.name.text
            : prop.name.getText();
        obj[key] = evalObjectProperty(prop.initializer);
      }
    }
    return obj;
  }
  return undefined;
}

function extractGuides(guidesPath) {
  const sourceText = readFileSync(guidesPath, 'utf8');
  const sf = ts.createSourceFile(guidesPath, sourceText, ts.ScriptTarget.Latest, true);
  let guides = {};

  sf.forEachChild((node) => {
    if (ts.isVariableStatement(node)) {
      for (const decl of node.declarationList.declarations) {
        if (
          ts.isIdentifier(decl.name) &&
          decl.name.text === 'COMPONENT_GUIDES' &&
          decl.initializer
        ) {
          let init = decl.initializer;
          if (ts.isAsExpression(init) || ts.isSatisfiesExpression(init)) {
            init = init.expression;
          }
          guides = evalObjectProperty(init) ?? {};
        }
      }
    }
  });
  return guides;
}

function extractCatalogExamples(catalogPath) {
  const sourceText = readFileSync(catalogPath, 'utf8');
  const sf = ts.createSourceFile(catalogPath, sourceText, ts.ScriptTarget.Latest, true);
  const fnExamples = {};
  const idToFn = {};

  function templateToExample(node) {
    if (!node) return undefined;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      return node.text;
    }
    if (ts.isTemplateExpression(node)) {
      let out = node.head.text;
      for (const span of node.templateSpans) {
        const expr = span.expression;
        const exprText = expr.getText();
        let fallback = `{${exprText}}`;
        if (exprText === 'variant') fallback = 'primary';
        else if (exprText === 'size') fallback = 'md';
        else if (ts.isConditionalExpression(expr)) {
          fallback = evalStringLiteral(expr.whenFalse) ?? evalStringLiteral(expr.whenTrue) ?? '';
        }
        out += fallback + span.literal.text;
      }
      return out.replace(/\n{3,}/g, '\n\n').trim();
    }
    return undefined;
  }

  sf.forEachChild((node) => {
    if (ts.isFunctionDeclaration(node) && node.name) {
      const fnName = node.name.text;
      const findCode = (n) => {
        if (
          ts.isPropertyAssignment(n) &&
          ts.isIdentifier(n.name) &&
          n.name.text === 'code'
        ) {
          const text = templateToExample(n.initializer);
          if (text && !fnExamples[fnName]) fnExamples[fnName] = text;
        }
        ts.forEachChild(n, findCode);
      };
      findCode(node);
    }
  });

  const walkCatalog = (node) => {
    if (ts.isObjectLiteralExpression(node)) {
      let idVal;
      let fnVal;
      for (const prop of node.properties) {
        if (ts.isPropertyAssignment(prop) && ts.isIdentifier(prop.name)) {
          if (prop.name.text === 'id') idVal = evalStringLiteral(prop.initializer);
          if (prop.name.text === 'renderPlayground' && ts.isIdentifier(prop.initializer)) {
            fnVal = prop.initializer.text;
          }
        }
      }
      if (idVal && fnVal) idToFn[idVal] = fnVal;
    }
    ts.forEachChild(node, walkCatalog);
  };
  walkCatalog(sf);

  const examples = {};
  for (const [id, fn] of Object.entries(idToFn)) {
    if (fnExamples[fn]) examples[id] = fnExamples[fn];
  }
  return examples;
}

function extractCssTokens(tokensPath) {
  const raw = readFileSync(tokensPath, 'utf8');
  const rootBlockMatch = raw.match(/:root\s*\{([\s\S]*?)\n\s*\}/);
  const darkBlockMatch = raw.match(
    /\[data-surface='dark'\](?:,\s*\[data-theme='dark'\])?\s*\{([\s\S]*?)\n\s*\}/,
  );
  const parseVars = (block) => {
    const map = new Map();
    if (!block) return map;
    const re = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
    let m;
    while ((m = re.exec(block)) !== null) {
      map.set(m[1], m[2].replace(/\s+/g, ' ').trim());
    }
    return map;
  };
  const lightMap = parseVars(rootBlockMatch?.[1]);
  const darkMap = parseVars(darkBlockMatch?.[1]);
  const names = new Set([...lightMap.keys(), ...darkMap.keys()]);
  return [...names].map((name) => ({
    name,
    light: lightMap.get(name),
    ...(darkMap.has(name) ? { dark: darkMap.get(name) } : {}),
  }));
}

function buildDtcgTokens(tokens) {
  const doc = {
    $description: 'W3C Design Tokens Community Group (DTCG) format export for mosaic-ui-react',
    color: { $type: 'color' },
    dimension: { $type: 'dimension' },
    fontFamily: { $type: 'fontFamily' },
    shadow: { $type: 'shadow' },
    duration: { $type: 'duration' },
    cubicBezier: { $type: 'cubicBezier' },
    zIndex: { $type: 'number' },
  };

  for (const tok of tokens) {
    const key = tok.name.replace(/^--/, '');
    const val = tok.light ?? tok.dark ?? '';
    const entry = {
      $value: val,
      $extensions: {
        'com.mosaic.cssVar': tok.name,
        ...(tok.dark ? { modes: { dark: tok.dark } } : {}),
      },
    };

    if (key.startsWith('z-')) {
      entry.$value = Number(val);
      doc.zIndex[key.slice(2)] = entry;
    } else if (key.startsWith('font-')) {
      doc.fontFamily[key.slice(5)] = entry;
    } else if (key.startsWith('dur-')) {
      doc.duration[key.slice(4)] = entry;
    } else if (key.startsWith('ease-')) {
      doc.cubicBezier[key.slice(5)] = entry;
    } else if (key.startsWith('shadow-') || key.startsWith('focus-ring')) {
      doc.shadow[key] = entry;
    } else if (key.startsWith('space-') || key.startsWith('radius-') || key === 'text-heading' || key === 'text-body' || key === 'text-sm') {
      doc.dimension[key] = entry;
    } else {
      doc.color[key] = entry;
    }
  }
  return doc;
}

function buildSubpathReverseMap(root) {
  const map = new Map();
  const subpathFiles = [
    ['mosaic-ui-react/button', resolve(root, 'src/subpaths/button.ts')],
    ['mosaic-ui-react/data-table', resolve(root, 'src/subpaths/data-table.ts')],
    ['mosaic-ui-react/agent', resolve(root, 'src/subpaths/agent.ts')],
    ['mosaic-ui-react/actions', resolve(root, 'src/subpaths/actions.ts')],
    ['mosaic-ui-react/inputs', resolve(root, 'src/subpaths/inputs.ts')],
    ['mosaic-ui-react/navigation', resolve(root, 'src/subpaths/navigation.ts')],
    ['mosaic-ui-react/overlays', resolve(root, 'src/subpaths/overlays.ts')],
    ['mosaic-ui-react/feedback', resolve(root, 'src/subpaths/feedback.ts')],
    ['mosaic-ui-react/data', resolve(root, 'src/subpaths/data.ts')],
    ['mosaic-ui-react/layout', resolve(root, 'src/subpaths/layout.ts')],
    ['mosaic-ui-react/primitives', resolve(root, 'src/subpaths/primitives.ts')],
  ];
  for (const [subpath, file] of subpathFiles) {
    const mods = extractExportsFromIndex(file);
    for (const m of mods) {
      for (const exp of m.exports) {
        const list = map.get(exp) ?? ['mosaic-ui-react'];
        if (!list.includes(subpath)) list.push(subpath);
        map.set(exp, list);
      }
    }
  }
  return map;
}

function extractDefaultsFromFn(fnLike) {
  const defaults = new Map();
  if (!fnLike || !fnLike.parameters || fnLike.parameters.length === 0) return defaults;
  const firstParam = fnLike.parameters[0];
  if (ts.isObjectBindingPattern(firstParam.name)) {
    for (const el of firstParam.name.elements) {
      if (ts.isBindingElement(el) && ts.isIdentifier(el.name) && el.initializer) {
        const propName =
          el.propertyName && ts.isIdentifier(el.propertyName)
            ? el.propertyName.text
            : el.name.text;
        defaults.set(propName, el.initializer.getText().replace(/\s+/g, ' ').trim());
      }
    }
  }
  return defaults;
}

function formatExpandedType(checker, type) {
  if (!type) return 'unknown';
  const nonUndefined = type.isUnion()
    ? type.types.filter((t) => !(t.flags & ts.TypeFlags.Undefined))
    : [type];

  if (
    nonUndefined.length === 2 &&
    nonUndefined.every((t) => t.flags & ts.TypeFlags.BooleanLiteral)
  ) {
    return 'boolean';
  }

  if (nonUndefined.length > 1 && nonUndefined.length <= 12) {
    const allSimple = nonUndefined.every(
      (t) =>
        t.flags &
        (ts.TypeFlags.StringLiteral |
          ts.TypeFlags.NumberLiteral |
          ts.TypeFlags.BooleanLiteral |
          ts.TypeFlags.Null),
    );
    if (allSimple) {
      return nonUndefined.map((t) => checker.typeToString(t)).join(' | ');
    }
  }

  return checker.typeToString(
    nonUndefined.length === 1 && type.isUnion() ? nonUndefined[0] : type,
    undefined,
    ts.TypeFormatFlags.NoTruncation,
  );
}

function extractPrimitivesAst(root, guides, subpathMap, examples) {
  const tsconfigPath = resolve(root, 'tsconfig.lib.json');
  const configFile = ts.readConfigFile(tsconfigPath, (p) => readFileSync(p, 'utf8'));
  const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, root);
  const program = ts.createProgram({ rootNames: parsed.fileNames, options: parsed.options });
  const checker = program.getTypeChecker();

  const indexPath = resolve(root, 'src/components/ui/index.ts');
  const indexSf = program.getSourceFile(indexPath);
  if (!indexSf) throw new Error('Unable to load src/components/ui/index.ts into TS program');
  const indexSym = checker.getSymbolAtLocation(indexSf);
  const exports = indexSym ? checker.getExportsOfModule(indexSym) : [];

  // Map source file basename -> guideId
  const fileToGuide = new Map();
  for (const [guideId, entry] of Object.entries(guides)) {
    const parts = String(entry.sourcePath ?? '')
      .split(',')
      .map((s) => basename(s.trim()));
    for (const p of parts) {
      if (p && !fileToGuide.has(p)) fileToGuide.set(p, guideId);
    }
  }

  const primitives = [];
  const uiNormRoot = toPosix(resolve(root, 'src/components/ui')).toLowerCase();

  for (const rawSym of exports) {
    const sym = rawSym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(rawSym) : rawSym;
    const decl = sym.valueDeclaration ?? sym.declarations?.[0];
    if (!decl) continue;
    // Skip pure type exports
    if (
      ts.isInterfaceDeclaration(decl) ||
      ts.isTypeAliasDeclaration(decl) ||
      ts.isTypeParameterDeclaration(decl)
    ) {
      continue;
    }

    const name = rawSym.name;
    const declSf = decl.getSourceFile();
    const relSource = toPosix(relative(root, declSf.fileName));
    const modBase = basename(declSf.fileName, '.tsx');
    const isHook = name.startsWith('use');
    const isConstant = /^[A-Z0-9_]+$/.test(name);
    const isUpper = /^[A-Z]/.test(name) && !isConstant;
    const kind = isHook ? 'hook' : isUpper ? 'component' : 'utility';

    const doc = ts.displayPartsToString(sym.getDocumentationComment(checker)).trim() || undefined;
    const cssSlice = CSS_DOMAIN_MAP[modBase];
    const guideId = fileToGuide.get(basename(declSf.fileName));
    const imports = subpathMap.get(name) ?? ['mosaic-ui-react'];
    const cliCommand = declSf.fileName.endsWith('.tsx') ? `npx mosaic-ui add ${modBase}` : undefined;

    let supportsRef = false;
    let defaults = new Map();
    let propsType;

    if (ts.isFunctionDeclaration(decl) || ts.isFunctionExpression(decl) || ts.isArrowFunction(decl)) {
      defaults = extractDefaultsFromFn(decl);
      if (decl.parameters.length > 0) {
        propsType = checker.getTypeAtLocation(decl.parameters[0]);
      }
    } else if (ts.isVariableDeclaration(decl) && decl.initializer) {
      let init = decl.initializer;
      while (ts.isAsExpression(init) || ts.isParenthesizedExpression(init)) {
        init = init.expression;
      }
      if (
        ts.isCallExpression(init) &&
        init.expression.getText() === 'Object.assign' &&
        init.arguments.length > 0 &&
        ts.isIdentifier(init.arguments[0])
      ) {
        const baseSym = checker.getSymbolAtLocation(init.arguments[0]);
        const baseDecl = baseSym?.valueDeclaration;
        if (baseDecl && (ts.isFunctionDeclaration(baseDecl) || ts.isFunctionExpression(baseDecl) || ts.isArrowFunction(baseDecl))) {
          init = baseDecl;
        }
      }
      if (init && (ts.isFunctionDeclaration(init) || ts.isFunctionExpression(init) || ts.isArrowFunction(init))) {
        defaults = extractDefaultsFromFn(init);
        if (init.parameters.length > 0) {
          propsType = checker.getTypeAtLocation(init.parameters[0]);
        }
      } else if (init && ts.isCallExpression(init) && init.expression.getText().includes('forwardRef')) {
        supportsRef = true;
        const innerArg = init.arguments[0];
        let innerFn = innerArg;
        if (innerArg && ts.isIdentifier(innerArg)) {
          const innerSym = checker.getSymbolAtLocation(innerArg);
          const innerDecl = innerSym?.valueDeclaration;
          if (innerDecl && ts.isFunctionDeclaration(innerDecl)) {
            innerFn = innerDecl;
          }
        }
        if (
          innerFn &&
          (ts.isFunctionExpression(innerFn) ||
            ts.isArrowFunction(innerFn) ||
            ts.isFunctionDeclaration(innerFn))
        ) {
          defaults = extractDefaultsFromFn(innerFn);
        }
        if (init.typeArguments && init.typeArguments.length >= 2) {
          propsType = checker.getTypeFromTypeNode(init.typeArguments[1]);
        } else if (
          innerFn &&
          (ts.isFunctionExpression(innerFn) ||
            ts.isArrowFunction(innerFn) ||
            ts.isFunctionDeclaration(innerFn)) &&
          innerFn.parameters.length > 0
        ) {
          propsType = checker.getTypeAtLocation(innerFn.parameters[0]);
        }
      } else if (ts.isFunctionExpression(init) || ts.isArrowFunction(init)) {
        defaults = extractDefaultsFromFn(init);
        if (init.parameters.length > 0) {
          propsType = checker.getTypeAtLocation(init.parameters[0]);
        }
      }
    }

    const inherits = [];
    const props = [];

    if (kind === 'component' && propsType) {
      const propsDecl = propsType.symbol?.declarations?.[0];
      if (propsDecl && ts.isInterfaceDeclaration(propsDecl) && propsDecl.heritageClauses) {
        for (const hc of propsDecl.heritageClauses) {
          for (const t of hc.types) {
            inherits.push(t.getText());
          }
        }
      }

      for (const propSym of propsType.getProperties()) {
        const pDecl = propSym.valueDeclaration ?? propSym.declarations?.[0];
        if (!pDecl) continue;
        const pFile = toPosix(pDecl.getSourceFile().fileName).toLowerCase();
        if (!pFile.startsWith(uiNormRoot)) continue;

        const propType = checker.getTypeOfSymbolAtLocation(propSym, pDecl);
        const propDoc = ts.displayPartsToString(propSym.getDocumentationComment(checker)).trim() || undefined;
        props.push({
          name: propSym.name,
          type: formatExpandedType(checker, propType),
          required: !(propSym.flags & ts.SymbolFlags.Optional) && !defaults.has(propSym.name),
          ...(defaults.has(propSym.name) ? { defaultValue: defaults.get(propSym.name) } : {}),
          ...(propDoc ? { description: propDoc } : {}),
        });
      }
    }

    primitives.push({
      name,
      kind,
      sourcePath: relSource,
      ...(guideId ? { guideId } : {}),
      ...(cssSlice ? { cssSlice } : {}),
      imports,
      ...(cliCommand ? { cliCommand } : {}),
      ...(supportsRef ? { supportsRef: true } : {}),
      ...(doc ? { description: doc } : {}),
      ...(inherits.length > 0 ? { inherits } : {}),
      ...(props.length > 0 ? { props } : {}),
      ...(guideId && examples[guideId] ? { example: examples[guideId] } : {}),
    });
  }

  return primitives;
}

const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));
const indexModules = extractExportsFromIndex(resolve(rootDir, 'src/components/ui/index.ts'));
const guides = extractGuides(resolve(rootDir, 'src/workbench/guides.ts'));
const examples = extractCatalogExamples(resolve(rootDir, 'src/workbench/catalog.tsx'));
const tokens = extractCssTokens(resolve(rootDir, 'src/styles/tokens.css'));
const subpathMap = buildSubpathReverseMap(rootDir);
const primitives = extractPrimitivesAst(rootDir, guides, subpathMap, examples);

const allExports = indexModules.flatMap((m) => m.exports);
const allTypes = indexModules.flatMap((m) => m.types);

const registry = {
  $schema: 'https://mosaic-ui.dev/schema/registry.v2.json',
  name: pkg.name,
  version: pkg.version,
  description: pkg.description,
  reactPeer: pkg.peerDependencies?.react ?? '^18.0.0 || ^19.0.0',
  stylesImport: 'mosaic-ui-react/styles.css',
  cssLayers: ['mosaic.base', 'mosaic.tokens', 'mosaic.components'],
  subpathExports: Object.keys(pkg.exports ?? {}),
  totalRuntimeExports: allExports.length,
  totalTypeExports: allTypes.length,
  totalAstPrimitives: primitives.length,
  tokens,
  modules: indexModules,
  primitives,
  components: Object.entries(guides).map(([id, entry]) => ({
    id,
    sourcePath: entry.sourcePath,
    previewImage: `docs/previews/${id}.png`,
    ...(examples[id] ? { example: examples[id] } : {}),
    en: entry.en,
    vi: entry.vi,
  })),
};

writeFileSync(
  resolve(rootDir, 'mosaic.registry.json'),
  `${JSON.stringify(registry, null, 2)}\n`,
  'utf8',
);

writeFileSync(
  resolve(rootDir, 'mosaic.tokens.json'),
  `${JSON.stringify(buildDtcgTokens(tokens), null, 2)}\n`,
  'utf8',
);

const llmsLines = [
  `# ${pkg.name} (v${pkg.version})`,
  '',
  `> ${pkg.description}`,
  `> Dual-distribution: NPM (mosaic-ui-react) + Copy-own CLI (npx mosaic-ui add <component>) + Zero-Server IDE Preview + MCP Server (bin/mosaic-mcp.mjs).`,
  '',
  '## Quick Setup',
  '',
  '- CSS: `import "mosaic-ui-react/styles.css";` (uses `@layer mosaic.base, mosaic.tokens, mosaic.components`)',
  '- Providers: Wrap root with `<TooltipProvider><ToastProvider><ConfirmProvider>{children}</ConfirmProvider></ToastProvider></TooltipProvider>`',
  `- Exports (${allExports.length} runtime, ${allTypes.length} types): ${allExports.join(', ')}`,
  `- Subpaths: ${Object.keys(pkg.exports ?? {}).join(', ')}`,
  '',
  '## Components & When To Use',
  '',
  ...Object.entries(guides).flatMap(([id, entry]) => [
    `### ${id} (${entry.sourcePath})`,
    `- Summary: ${entry.en?.summary ?? ''}`,
    `- Use when: ${entry.en?.whenToUse ?? ''}`,
    `- Avoid when: ${entry.en?.whenNotToUse ?? ''}`,
    `- A11y: ${entry.en?.a11y ?? ''}`,
    '',
  ]),
  '## Agent Contracts & Tools',
  '',
  '- Coding rules & negative constraints: AGENTS.md',
  '- Machine-readable AST registry (v2 with props & defaults): mosaic.registry.json',
  '- Stdio MCP Server: `node bin/mosaic-mcp.mjs` (`mosaic-ui-mcp`)',
  '- Skill instructions: .agents/skills/mosaic-ui/SKILL.md',
  '',
];

writeFileSync(resolve(rootDir, 'llms.txt'), llmsLines.join('\n'), 'utf8');

function extractCliTargets(sourcePath) {
  return String(sourcePath ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.endsWith('.tsx'))
    .map((s) => basename(s, '.tsx'));
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const recipeGallery = [
  {
    id: 'recipe-operations',
    titleEn: 'Operations Console',
    titleVi: 'Bảng điều khiển Vận hành',
    summaryEn: 'StatCard KPI sparklines, searchable/sortable DataTable, Pagination, and confirmable actions.',
    summaryVi: 'Thẻ chỉ số StatCard kèm biểu đồ nhỏ, bảng DataTable có lọc/sắp xếp, Pagination và hộp thoại xác nhận.',
  },
  {
    id: 'recipe-workspace',
    titleEn: 'IDE Split Workspace',
    titleVi: 'Không gian IDE chia cột',
    summaryEn: 'ResizableSplit layout pairing TreeView explorer, ContextMenu, and tabbed CodeBlock preview.',
    summaryVi: 'Bố cục ResizableSplit kết hợp cây thư mục TreeView, ContextMenu và khung xem mã CodeBlock.',
  },
  {
    id: 'recipe-release',
    titleEn: 'Release Pipeline Flow',
    titleVi: 'Luồng phát hành (Wizard)',
    summaryEn: 'Stepper progress, DatePicker, Combobox, FileDropzone, PinInput approval, and Timeline.',
    summaryVi: 'Tiến trình Stepper, chọn ngày DatePicker, Combobox, FileDropzone, xác thực PinInput và Timeline.',
  },
  {
    id: 'recipe-settings',
    titleEn: 'Settings & Access Control',
    titleVi: 'Cài đặt & Phân quyền',
    summaryEn: 'SegmentedControl, Switch toggles, RadioGroup policy, Slider concurrency, and TextField validation.',
    summaryVi: 'SegmentedControl, công tắc Switch, RadioGroup, Slider điều chỉnh ngưỡng và TextField có kiểm tra lỗi.',
  },
];

mkdirSync(resolve(rootDir, 'docs'), { recursive: true });

const componentEntries = Object.entries(guides).map(([id, entry]) => {
  const cliTargets = extractCliTargets(entry.sourcePath);
  const primaryRel = String(entry.sourcePath ?? '').split(',')[0].trim();
  return {
    id,
    sourcePath: entry.sourcePath,
    primaryRel,
    cliCommand: cliTargets.length > 0 ? `npx mosaic-ui add ${cliTargets.join(' ')}` : '',
    previewPath: `previews/${id}.png`,
    en: entry.en ?? {},
    vi: entry.vi ?? {},
  };
});

const mdLines = [
  '# `mosaic-ui-react` Visual Component Catalog (Zero-Server / Offline Preview)',
  '',
  '> **Xem trực quan ngay trong VS Code / IDE hoặc GitHub — không cần chạy server.**',
  '>',
  '> **VS Code / Cursor / Antigravity**: Mở file này và nhấn `Ctrl+Shift+V` (`Cmd+Shift+V` trên macOS) để xem toàn bộ ảnh chụp thật của từng component kèm hướng dẫn song ngữ **English / Tiếng Việt**.',
  '> **Live Editor Preview**: Cài [mosaic-ui-preview-2.1.0.vsix](../tools/vscode-mosaic/mosaic-ui-preview-2.1.0.vsix) hoặc mở trực tiếp [docs/workbench-offline.html](workbench-offline.html).',
  '',
  '## Quick Index / Mục lục nhanh',
  '',
  ...componentEntries.map(
    (c, idx) => `${idx + 1}. [\`${c.id}\`](#${c.id}) — \`${c.sourcePath}\``,
  ),
  '',
  '### Full-Screen Composed Interfaces / Giao diện hoàn chỉnh',
  '',
  ...recipeGallery.map((r) => `- [${r.titleEn} / ${r.titleVi}](#${r.id})`),
  '',
  '---',
  '',
  '## Components / Thành phần giao diện',
  '',
  ...componentEntries.flatMap((c) => [
    `<a id="${c.id}"></a>`,
    `### \`${c.id}\``,
    '',
    `- **Source**: [\`${c.sourcePath}\`](../${c.primaryRel})`,
    ...(c.cliCommand ? [`- **Copy-own CLI**: \`${c.cliCommand}\``] : []),
    '',
    `![${c.id} visual preview](${c.previewPath})`,
    '',
    '| English | Tiếng Việt |',
    '| --- | --- |',
    `| **Summary:** ${c.en.summary ?? ''} | **Tóm tắt:** ${c.vi.summary ?? ''} |`,
    `| **When to use:** ${c.en.whenToUse ?? ''} | **Khi nào dùng:** ${c.vi.whenToUse ?? ''} |`,
    `| **Avoid when:** ${c.en.whenNotToUse ?? ''} | **Tránh dùng khi:** ${c.vi.whenNotToUse ?? ''} |`,
    `| **Accessibility:** ${c.en.a11y ?? ''} | **Trợ năng:** ${c.vi.a11y ?? ''} |`,
    '',
    '---',
    '',
  ]),
  '## Full-Screen Composed Interfaces / Giao diện mẫu hoàn chỉnh',
  '',
  ...recipeGallery.flatMap((r) => [
    `<a id="${r.id}"></a>`,
    `### ${r.titleEn} — ${r.titleVi}`,
    '',
    `- **EN:** ${r.summaryEn}`,
    `- **VI:** ${r.summaryVi}`,
    '',
    `![${r.titleEn}](previews/${r.id}.png)`,
    '',
  ]),
];

writeFileSync(resolve(rootDir, 'docs/COMPONENTS.md'), `${mdLines.join('\n')}\n`, 'utf8');

const galleryHtml = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>mosaic-ui-react — Offline Visual Component Gallery</title>
  <style>
    :root {
      --bg: #f5f6f8;
      --surface: #ffffff;
      --subtle: #eceff4;
      --text: #111827;
      --muted: #4b5563;
      --border: #dce1ea;
      --accent: #1d4ed8;
      --accent-soft: #eef2ff;
    }
    [data-theme="dark"] {
      --bg: #0f172a;
      --surface: #1e293b;
      --subtle: #334155;
      --text: #f8fafc;
      --muted: #cbd5e1;
      --border: #334155;
      --accent: #60a5fa;
      --accent-soft: #1e3a8a;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.55;
    }
    header {
      position: sticky;
      top: 0;
      z-index: 20;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 14px 24px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .brand { font-size: 1.1rem; font-weight: 700; letter-spacing: -0.02em; }
    .sub { font-size: 0.85rem; color: var(--muted); }
    .controls { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    input[type="search"] {
      padding: 7px 12px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      min-width: 240px;
      font-size: 0.875rem;
    }
    button.pill {
      padding: 7px 12px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      cursor: pointer;
      font-size: 0.85rem;
      font-weight: 600;
    }
    button.pill:hover { background: var(--subtle); }
    main { max-width: 1280px; margin: 0 auto; padding: 24px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(480px, 1fr)); gap: 20px; }
    @media (max-width: 600px) { .grid { grid-template-columns: 1fr; } }
    article.card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .card-head {
      padding: 14px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .card-title { font-size: 1rem; font-weight: 700; margin: 0; font-family: ui-monospace, monospace; }
    .cli {
      font-family: ui-monospace, monospace;
      font-size: 0.78rem;
      background: var(--subtle);
      color: var(--text);
      padding: 4px 8px;
      border-radius: 6px;
      border: none;
      cursor: pointer;
    }
    .preview-box {
      background: #f8fafc;
      padding: 14px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: zoom-in;
    }
    .preview-box img {
      max-width: 100%;
      max-height: 300px;
      object-fit: contain;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      display: block;
    }
    .card-body { padding: 16px 18px; display: flex; flex-direction: column; gap: 8px; font-size: 0.875rem; }
    .row strong { color: var(--text); }
    .row span { color: var(--muted); }
    .section-h { margin: 36px 0 14px; font-size: 1.15rem; font-weight: 700; }
    dialog.lightbox {
      border: none;
      border-radius: 12px;
      padding: 12px;
      background: var(--surface);
      max-width: 94vw;
      max-height: 92vh;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
    }
    dialog.lightbox::backdrop { background: rgba(15, 23, 42, 0.7); }
    dialog.lightbox img { max-width: 90vw; max-height: 82vh; display: block; border-radius: 8px; }
  </style>
</head>
<body>
  <header>
    <div>
      <div class="brand">mosaic-ui-react v${escapeHtml(pkg.version)} — Offline Visual Gallery</div>
      <div class="sub">Zero-server standalone visual reference (${componentEntries.length} component groups + ${recipeGallery.length} full interfaces)</div>
    </div>
    <div class="controls">
      <input id="search" type="search" placeholder="Search component, use case..." aria-label="Search components" />
      <button id="langBtn" class="pill" type="button">Lang: VI</button>
      <button id="themeBtn" class="pill" type="button">Theme: Light</button>
    </div>
  </header>
  <main>
    <div id="grid" class="grid">
      ${componentEntries
        .map(
          (c) => `<article class="card" data-search="${escapeHtml(
            `${c.id} ${c.sourcePath} ${c.en.summary} ${c.vi.summary} ${c.en.whenToUse} ${c.vi.whenToUse}`.toLowerCase(),
          )}">
        <div class="card-head">
          <h2 class="card-title">${escapeHtml(c.id)}</h2>
          ${
            c.cliCommand
              ? `<button class="cli" type="button" data-copy="${escapeHtml(c.cliCommand)}" title="Copy CLI command">${escapeHtml(c.cliCommand)}</button>`
              : ''
          }
        </div>
        <div class="preview-box" data-zoom="${escapeHtml(c.previewPath)}" data-caption="${escapeHtml(c.id)}">
          <img src="${escapeHtml(c.previewPath)}" alt="${escapeHtml(c.id)} visual preview" loading="lazy" />
        </div>
        <div class="card-body">
          <div class="row" data-lang="vi"><strong>Tóm tắt:</strong> <span>${escapeHtml(c.vi.summary)}</span></div>
          <div class="row" data-lang="vi"><strong>Khi nào dùng:</strong> <span>${escapeHtml(c.vi.whenToUse)}</span></div>
          <div class="row" data-lang="vi"><strong>Tránh khi:</strong> <span>${escapeHtml(c.vi.whenNotToUse)}</span></div>
          <div class="row" data-lang="vi"><strong>Trợ năng:</strong> <span>${escapeHtml(c.vi.a11y)}</span></div>
          <div class="row" data-lang="en" hidden><strong>Summary:</strong> <span>${escapeHtml(c.en.summary)}</span></div>
          <div class="row" data-lang="en" hidden><strong>Use when:</strong> <span>${escapeHtml(c.en.whenToUse)}</span></div>
          <div class="row" data-lang="en" hidden><strong>Avoid when:</strong> <span>${escapeHtml(c.en.whenNotToUse)}</span></div>
          <div class="row" data-lang="en" hidden><strong>A11y:</strong> <span>${escapeHtml(c.en.a11y)}</span></div>
        </div>
      </article>`,
        )
        .join('\n      ')}
    </div>

    <h2 class="section-h">Full-Screen Interfaces / Giao diện mẫu hoàn chỉnh</h2>
    <div class="grid">
      ${recipeGallery
        .map(
          (r) => `<article class="card" data-search="${escapeHtml(`${r.id} ${r.titleEn} ${r.titleVi} ${r.summaryEn} ${r.summaryVi}`.toLowerCase())}">
        <div class="card-head">
          <h2 class="card-title">${escapeHtml(r.titleEn)}</h2>
          <span class="sub">${escapeHtml(r.titleVi)}</span>
        </div>
        <div class="preview-box" data-zoom="previews/${escapeHtml(r.id)}.png" data-caption="${escapeHtml(r.titleEn)}">
          <img src="previews/${escapeHtml(r.id)}.png" alt="${escapeHtml(r.titleEn)}" loading="lazy" />
        </div>
        <div class="card-body">
          <div class="row" data-lang="vi"><span>${escapeHtml(r.summaryVi)}</span></div>
          <div class="row" data-lang="en" hidden><span>${escapeHtml(r.summaryEn)}</span></div>
        </div>
      </article>`,
        )
        .join('\n      ')}
    </div>
  </main>

  <dialog id="lightbox" class="lightbox">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:12px;">
      <strong id="lbTitle"></strong>
      <button id="lbClose" class="pill" type="button">Close</button>
    </div>
    <img id="lbImg" src="" alt="" />
  </dialog>

  <script>
    (function () {
      var lang = 'vi';
      var theme = 'light';
      var searchInput = document.getElementById('search');
      var langBtn = document.getElementById('langBtn');
      var themeBtn = document.getElementById('themeBtn');
      var lb = document.getElementById('lightbox');
      var lbImg = document.getElementById('lbImg');
      var lbTitle = document.getElementById('lbTitle');

      function applyLang() {
        langBtn.textContent = 'Lang: ' + lang.toUpperCase();
        document.querySelectorAll('[data-lang]').forEach(function (el) {
          el.hidden = el.getAttribute('data-lang') !== lang;
        });
      }

      langBtn.addEventListener('click', function () {
        lang = lang === 'vi' ? 'en' : 'vi';
        applyLang();
      });

      themeBtn.addEventListener('click', function () {
        theme = theme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', theme);
        themeBtn.textContent = 'Theme: ' + (theme === 'light' ? 'Light' : 'Dark');
      });

      searchInput.addEventListener('input', function () {
        var q = searchInput.value.trim().toLowerCase();
        document.querySelectorAll('article.card').forEach(function (card) {
          var hay = card.getAttribute('data-search') || '';
          card.style.display = !q || hay.indexOf(q) !== -1 ? '' : 'none';
        });
      });

      document.addEventListener('click', function (e) {
        var copyBtn = e.target.closest('[data-copy]');
        if (copyBtn && navigator.clipboard) {
          var text = copyBtn.getAttribute('data-copy');
          navigator.clipboard.writeText(text);
          var prev = copyBtn.textContent;
          copyBtn.textContent = 'Copied!';
          setTimeout(function () { copyBtn.textContent = prev; }, 1200);
          return;
        }
        var zoomBox = e.target.closest('[data-zoom]');
        if (zoomBox) {
          lbImg.src = zoomBox.getAttribute('data-zoom');
          lbTitle.textContent = zoomBox.getAttribute('data-caption') || '';
          lb.showModal();
        }
      });

      document.getElementById('lbClose').addEventListener('click', function () { lb.close(); });
      lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    })();
  </script>
</body>
</html>
`;

writeFileSync(resolve(rootDir, 'docs/visual-gallery.html'), galleryHtml, 'utf8');

// Emit canonical machine-readable Generative UI Protocol schema (`mosaic.protocol.schema.json`)
const protocolSpecsTs = readFileSync(resolve(rootDir, 'src/components/ui/protocol/specs.ts'), 'utf8');
const transpiledProto = ts.transpileModule(protocolSpecsTs, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const protoMod = { exports: {} };
vm.runInNewContext(transpiledProto, { exports: protoMod.exports, module: protoMod });
const protoSpecs = protoMod.exports.PROTOCOL_COMPONENT_SPECS ?? [];
const protocolConstraintsTs = readFileSync(
  resolve(rootDir, 'src/components/ui/protocol/constraints.ts'),
  'utf8',
);
const transpiledConstraints = ts.transpileModule(protocolConstraintsTs, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const constraintsMod = { exports: {} };
vm.runInNewContext(transpiledConstraints, {
  exports: constraintsMod.exports,
  module: constraintsMod,
});
const protoConstraints = constraintsMod.exports.PROTOCOL_PROP_CONSTRAINTS ?? {};

function toJsonSchemaProp(rule) {
  let staticSchema = {};
  if (rule.type === 'string') {
    staticSchema = {
      type: 'string',
      ...(rule.enum ? { enum: [...rule.enum] } : {}),
    };
  } else if (rule.type === 'number') {
    staticSchema = {
      type: 'number',
      ...(rule.minimum !== undefined ? { minimum: rule.minimum } : {}),
      ...(rule.maximum !== undefined ? { maximum: rule.maximum } : {}),
    };
  } else if (rule.type === 'boolean') {
    staticSchema = { type: 'boolean' };
  } else if (rule.type === 'string | number') {
    staticSchema = { type: ['string', 'number'] };
  } else if (rule.type === 'array') {
    staticSchema = {
      type: 'array',
      ...(rule.itemType ? { items: { type: rule.itemType } } : {}),
    };
  }
  return {
    oneOf: [staticSchema, { $ref: '#/$defs/BindRef' }],
  };
}

const protocolComponentBranches = protoSpecs.map((spec) => {
  const rules = protoConstraints[spec.type] ?? {};
  const properties = Object.fromEntries(
    Object.entries(rules).map(([propName, rule]) => [propName, toJsonSchemaProp(rule)]),
  );
  return {
    if: {
      properties: { type: { const: spec.type } },
      required: ['type'],
    },
    then: {
      properties: {
        props: {
          type: 'object',
          additionalProperties: false,
          properties,
        },
        ...(spec.acceptsChildren === false ? { children: { maxItems: 0 } } : {}),
      },
    },
  };
});

const protocolJsonSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://mosaic-ui.dev/schemas/protocol.v1.json',
  title: 'MosaicUiNode',
  description: 'Machine-readable Generative UI JSON schema for mosaic-ui-react/protocol and mosaic-ui-react/protocol/core.',
  $defs: {
    BindRef: {
      type: 'object',
      required: ['$bind'],
      additionalProperties: false,
      properties: {
        $bind: {
          type: 'string',
          minLength: 1,
          description: 'JSON-Pointer state path binding (e.g. "/status" or "/user/name").',
        },
      },
    },
    ConditionExpr: {
      oneOf: [
        {
          type: 'object',
          required: ['op', 'path'],
          additionalProperties: false,
          properties: {
            op: {
              type: 'string',
              enum: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'truthy', 'not'],
            },
            path: { type: 'string', minLength: 1 },
            value: {},
          },
        },
        {
          type: 'object',
          required: ['op', 'rules'],
          additionalProperties: false,
          properties: {
            op: { type: 'string', enum: ['and', 'or'] },
            rules: {
              type: 'array',
              items: { $ref: '#/$defs/ConditionExpr' },
            },
          },
        },
      ],
    },
  },
  type: 'object',
  required: ['type'],
  additionalProperties: false,
  properties: {
    type: {
      type: 'string',
      enum: protoSpecs.map((s) => s.type),
      description: 'Allowlisted Mosaic protocol component name.',
    },
    id: { type: 'string' },
    bind: { type: 'string', description: 'Two-way state path binding (e.g. "/acceptedTerms") for interactive controls.' },
    state: { type: 'object', additionalProperties: true, description: 'Initial tree-scoped reactive JSON state dictionary.' },
    visibleWhen: { $ref: '#/$defs/ConditionExpr', description: 'Zero-eval AST condition expression controlling node visibility.' },
    disabledWhen: { $ref: '#/$defs/ConditionExpr', description: 'Zero-eval AST condition expression controlling disabled state.' },
    text: {
      oneOf: [{ type: 'string' }, { $ref: '#/$defs/BindRef' }],
      description: 'Primary text payload (or $bind reference) for text-bearing nodes (Heading, Text, Button, Alert, Tag, etc.).',
    },
    props: { type: 'object', additionalProperties: true },
    action: {
      type: 'object',
      required: ['name'],
      additionalProperties: false,
      properties: {
        name: { type: 'string' },
        payload: { type: 'object', additionalProperties: true },
        setState: { type: 'object', additionalProperties: true },
      },
    },
    children: {
      type: 'array',
      items: { $ref: '#' },
    },
  },
  allOf: protocolComponentBranches,
  'x-components': protoSpecs,
};
writeFileSync(
  resolve(rootDir, 'mosaic.protocol.schema.json'),
  `${JSON.stringify(protocolJsonSchema, null, 2)}\n`,
  'utf8',
);

console.log(
  `Generated mosaic.registry.json v2 (${primitives.length} AST primitives, ${registry.components.length} guide entries, ${allExports.length} runtime exports), mosaic.protocol.schema.json (${protoSpecs.length} protocol nodes), llms.txt, docs/COMPONENTS.md, and docs/visual-gallery.html`,
);
