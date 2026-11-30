import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { transform } from 'sucrase';
import {
  COMPONENT_FIXTURE_PRESETS,
  type ExportedComponentMeta,
  type PropKnobMeta,
} from './fixtures';

export type { ExportedComponentMeta, PropKnobMeta };
export type PreviewMode = 'story' | 'catalog' | 'standalone' | 'protocol';

export interface LivePreviewPayload {
  mode: PreviewMode;
  hasCatalog: boolean;
  entryModule: string;
  tokensCss: string;
  globalCss: string;
  uiCss: string;
  workbenchCss: string;
  modules: Record<string, string>;
  activeCatalogId: string;
  activeFile: string;
  exportedComponents: ExportedComponentMeta[];
  protocolSource?: string;
  compileError: string | null;
}

const FILE_TO_CATALOG_ID: Record<string, string> = {
  'Button.tsx': 'button',
  'ActionControls.tsx': 'button',
  'SplitButton.tsx': 'button',
  'SegmentedControl.tsx': 'segmented-tabs',
  'Tabs.tsx': 'segmented-tabs',
  'DropdownMenu.tsx': 'dropdown-menu',
  'TextField.tsx': 'text-field',
  'Select.tsx': 'select',
  'SelectionControls.tsx': 'selection-controls',
  'Slider.tsx': 'slider',
  'Dialog.tsx': 'dialog',
  'CommandPalette.tsx': 'command-palette',
  'Overlay.tsx': 'overlay',
  'Alert.tsx': 'feedback',
  'Feedback.tsx': 'feedback',
  'DataTable.tsx': 'data-table',
  'Pagination.tsx': 'pagination',
  'Avatar.tsx': 'avatar-tag',
  'Disclosure.tsx': 'disclosure',
  'Progress.tsx': 'disclosure',
  'DatePicker.tsx': 'date-picker',
  'Combobox.tsx': 'combobox',
  'FileDropzone.tsx': 'file-dropzone',
  'PinInput.tsx': 'pin-input',
  'Stepper.tsx': 'stepper',
  'TreeView.tsx': 'tree-split',
  'ResizableSplit.tsx': 'tree-split',
  'ContextMenu.tsx': 'context-confirm',
  'ConfirmDialog.tsx': 'context-confirm',
  'DataVisualization.tsx': 'data-viz',
  'StatCard.tsx': 'data-viz',
  'ExtraInputs.tsx': 'extra-inputs',
  'TimePicker.tsx': 'extra-inputs',
  'Layout.tsx': 'layout-typography',
  'Typography.tsx': 'layout-typography',
  'Productivity.tsx': 'productivity-ai',
  'AgentUI.tsx': 'productivity-ai',
};

const MOSAIC_SUBPATH_BASE: Record<string, string> = {
  '': 'mosaic-ui.js',
  '/button': 'button.js',
  '/data-table': 'data-table.js',
  '/agent': 'agent.js',
  '/actions': 'actions.js',
  '/inputs': 'inputs.js',
  '/navigation': 'navigation.js',
  '/overlays': 'overlays.js',
  '/feedback': 'feedback.js',
  '/data': 'data.js',
  '/layout': 'layout.js',
  '/primitives': 'primitives.js',
  '/protocol': 'protocol.js',
  '/protocol/core': 'protocol-core.js',
  '/protocol/engine': 'protocol-engine.js',
  '/protocol/host': 'protocol-host.js',
};

const MOSAIC_SUBPATH_DIST: Record<string, string> = Object.fromEntries(
  Object.entries(MOSAIC_SUBPATH_BASE).flatMap(([sub, file]) => [
    [`mosaic-ui-react${sub}`, file],
    [`@mosaic/ui${sub}`, file],
  ]),
);

interface TsPathMapping {
  prefix: string;
  suffix: string;
  targets: string[];
}

function stripJsonCommentsAndTrailingCommas(raw: string): string {
  return raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1')
    .replace(/,\s*([}\]])/g, '$1');
}

function loadTsConfigPaths(workspaceRoot: string): { baseUrl: string; mappings: TsPathMapping[] } {
  const candidates = ['tsconfig.app.json', 'tsconfig.json'];
  for (const name of candidates) {
    const abs = resolve(workspaceRoot, name);
    if (!existsSync(abs)) continue;
    try {
      const parsed = JSON.parse(
        stripJsonCommentsAndTrailingCommas(readFileSync(abs, 'utf8')),
      ) as {
        compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> };
      };
      const opts = parsed.compilerOptions;
      if (opts?.paths && typeof opts.paths === 'object') {
        const baseUrl = resolve(workspaceRoot, opts.baseUrl ?? '.');
        const mappings: TsPathMapping[] = [];
        for (const [pattern, rawTargets] of Object.entries(opts.paths)) {
          if (!Array.isArray(rawTargets) || rawTargets.length === 0) continue;
          const starIdx = pattern.indexOf('*');
          if (starIdx === -1) {
            mappings.push({ prefix: pattern, suffix: '', targets: rawTargets });
          } else {
            mappings.push({
              prefix: pattern.slice(0, starIdx),
              suffix: pattern.slice(starIdx + 1),
              targets: rawTargets,
            });
          }
        }
        return { baseUrl, mappings };
      }
    } catch {
      // Ignore unparseable tsconfig safely
    }
  }
  return { baseUrl: workspaceRoot, mappings: [] };
}

function resolveCandidateFile(base: string): string | undefined {
  const candidates = [
    base,
    `${base}.js`,
    `${base}.tsx`,
    `${base}.ts`,
    `${base}.json`,
    `${base}.css`,
    join(base, 'index.tsx'),
    join(base, 'index.ts'),
    join(base, 'index.js'),
  ];
  for (const c of candidates) {
    if (
      existsSync(c) &&
      (c.endsWith('.js') ||
        c.endsWith('.ts') ||
        c.endsWith('.tsx') ||
        c.endsWith('.json') ||
        c.endsWith('.css'))
    ) {
      return c;
    }
  }
  return undefined;
}

function resolveTsAliasSpec(
  spec: string,
  tsPaths: { baseUrl: string; mappings: TsPathMapping[] },
): string | undefined {
  for (const m of tsPaths.mappings) {
    if (!spec.startsWith(m.prefix) || !spec.endsWith(m.suffix)) continue;
    const wildcard = spec.slice(m.prefix.length, spec.length - m.suffix.length);
    for (const targetPattern of m.targets) {
      const replaced = targetPattern.includes('*')
        ? targetPattern.replace('*', wildcard)
        : targetPattern;
      const abs = resolve(tsPaths.baseUrl, replaced);
      const found = resolveCandidateFile(abs);
      if (found) return found;
    }
  }
  return undefined;
}

function findMosaicDistLib(startDir: string): string | undefined {
  let cur = resolve(startDir);
  for (let i = 0; i < 8; i++) {
    for (const rel of ['node_modules/mosaic-ui-react/dist-lib', 'node_modules/@mosaic/ui/dist-lib']) {
      const pkgDist = resolve(cur, rel);
      if (existsSync(resolve(pkgDist, 'mosaic-ui.js'))) return pkgDist;
    }
    const localDist = resolve(cur, 'dist-lib');
    if (
      existsSync(resolve(cur, 'package.json')) &&
      existsSync(resolve(localDist, 'mosaic-ui.js'))
    ) {
      const rawPkg = readFileSync(resolve(cur, 'package.json'), 'utf8');
      if (rawPkg.includes('"mosaic-ui-react"') || rawPkg.includes('"@mosaic/ui"')) return localDist;
    }
    const parent = dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return undefined;
}

const transpileCache = new Map<string, { source: string; compiled: string }>();

function toPosix(p: string): string {
  return p.replace(/\\/g, '/');
}

function readWithOverride(absPath: string, overrides?: Map<string, string>): string {
  const norm = resolve(absPath);
  if (overrides) {
    for (const [key, val] of overrides.entries()) {
      if (resolve(key).toLowerCase() === norm.toLowerCase()) {
        return val;
      }
    }
  }
  return existsSync(norm) ? readFileSync(norm, 'utf8') : '';
}

function resolveCssImports(
  cssFilePath: string,
  overrides?: Map<string, string>,
  seen = new Set<string>(),
): string {
  const norm = resolve(cssFilePath);
  if (!existsSync(norm) && !(overrides && [...overrides.keys()].some((k) => resolve(k).toLowerCase() === norm.toLowerCase()))) {
    return '';
  }
  if (seen.has(norm)) return '';
  seen.add(norm);
  const raw = readWithOverride(norm, overrides);
  return raw.replace(/@import\s+['"](\.[^'"]+)['"]\s*;/g, (_match, relPath: string) => {
    const target = resolve(norm, '..', relPath);
    return resolveCssImports(target, overrides, seen);
  });
}

function findFirstExisting(root: string, candidates: string[]): string | undefined {
  for (const rel of candidates) {
    const abs = resolve(root, rel);
    if (existsSync(abs)) return abs;
  }
  return undefined;
}

function resolveLocalTsFile(fromAbs: string, spec: string): string | undefined {
  const base = resolve(dirname(fromAbs), spec);
  return resolveCandidateFile(base);
}

function collectRelativeGraph(
  entryAbs: string,
  workspaceRoot: string,
  overrides: Map<string, string> | undefined,
  visited = new Set<string>(),
  npmDistLib?: string,
  npmSpecsNeeded = new Set<string>(),
  tsPaths?: { baseUrl: string; mappings: TsPathMapping[] },
  aliasSpecsNeeded = new Map<string, string>(),
  extraCssFiles = new Set<string>(),
): Set<string> {
  const norm = resolve(entryAbs);
  if (visited.has(norm)) return visited;
  if (!existsSync(norm) && !(overrides && [...overrides.keys()].some((k) => resolve(k).toLowerCase() === norm.toLowerCase()))) {
    return visited;
  }
  if (norm.endsWith('.css')) {
    extraCssFiles.add(norm);
    visited.add(norm);
    return visited;
  }
  visited.add(norm);
  if (norm.endsWith('.json')) {
    return visited;
  }

  const source = readWithOverride(norm, overrides);
  const allImportRe = /(?:from|import)\s+['"]([^'"]+)['"]/g;
  let match: RegExpExecArray | null;
  while ((match = allImportRe.exec(source)) !== null) {
    const spec = match[1];
    if (spec.startsWith('.')) {
      const target = resolveLocalTsFile(norm, spec);
      if (target) {
        collectRelativeGraph(
          target,
          workspaceRoot,
          overrides,
          visited,
          npmDistLib,
          npmSpecsNeeded,
          tsPaths,
          aliasSpecsNeeded,
          extraCssFiles,
        );
      }
      continue;
    }
    if (npmDistLib && MOSAIC_SUBPATH_DIST[spec]) {
      npmSpecsNeeded.add(spec);
      const target = resolve(npmDistLib, MOSAIC_SUBPATH_DIST[spec]);
      collectRelativeGraph(
        target,
        workspaceRoot,
        overrides,
        visited,
        npmDistLib,
        npmSpecsNeeded,
        tsPaths,
        aliasSpecsNeeded,
        extraCssFiles,
      );
      continue;
    }
    if (tsPaths && tsPaths.mappings.length > 0) {
      const aliasTarget = resolveTsAliasSpec(spec, tsPaths);
      if (aliasTarget) {
        aliasSpecsNeeded.set(spec, aliasTarget);
        collectRelativeGraph(
          aliasTarget,
          workspaceRoot,
          overrides,
          visited,
          npmDistLib,
          npmSpecsNeeded,
          tsPaths,
          aliasSpecsNeeded,
          extraCssFiles,
        );
      }
    }
  }
  return visited;
}

function parseTypeAliases(source: string): Map<string, string[]> {
  const aliases = new Map<string, string[]>();
  const re = /export\s+type\s+([A-Za-z0-9_]+)\s*=\s*([^;]+);/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source)) !== null) {
    const literals = [...m[2].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]);
    if (literals.length >= 2) {
      aliases.set(m[1], literals);
    }
  }
  return aliases;
}

export function extractExportedComponentsMeta(
  source: string,
  fileName = '',
  workspaceRoot?: string,
  relActive?: string,
): ExportedComponentMeta[] {
  const baseStem = fileName.replace(/\.(preview\.)?tsx?$/i, '').toLowerCase();

  // Prefer single-source-of-truth TypeScript AST metadata from mosaic.registry.json when available
  if (workspaceRoot && relActive) {
    const regPath = resolve(workspaceRoot, 'mosaic.registry.json');
    if (existsSync(regPath)) {
      try {
        const registry = JSON.parse(readFileSync(regPath, 'utf8')) as {
          primitives?: Array<{
            name: string;
            kind: string;
            sourcePath: string;
            inherits?: string[];
            props?: Array<{ name: string; type: string; defaultValue?: string }>;
          }>;
        };
        const matching = (registry.primitives ?? []).filter(
          (p) => p.kind === 'component' && p.sourcePath.toLowerCase() === relActive.toLowerCase(),
        );
        if (matching.length > 0) {
          matching.sort((a, b) => (a.name.toLowerCase() === baseStem ? 0 : 1) - (b.name.toLowerCase() === baseStem ? 0 : 1));
          return matching.map((p) => {
            const preset = COMPONENT_FIXTURE_PRESETS[p.name];
            const knobs: PropKnobMeta[] = [];
            for (const prop of p.props ?? []) {
              if (
                prop.name === 'children' ||
                prop.name === 'className' ||
                prop.name === 'style' ||
                prop.name.startsWith('on')
              ) {
                continue;
              }
              const presetVal = preset?.defaultProps?.[prop.name];
              if (/^"[^"]+"(\s*\|\s*"[^"]+")+$/.test(prop.type)) {
                const opts = [...prop.type.matchAll(/"([^"]+)"/g)].map((x) => x[1]);
                knobs.push({
                  name: prop.name,
                  control: 'select',
                  options: opts,
                  defaultValue: typeof presetVal === 'string' ? presetVal : opts[0],
                });
              } else if (prop.type === 'boolean') {
                knobs.push({
                  name: prop.name,
                  control: 'boolean',
                  defaultValue: typeof presetVal === 'boolean' ? presetVal : prop.defaultValue === 'true',
                });
              } else if (prop.type === 'string') {
                knobs.push({
                  name: prop.name,
                  control: 'text',
                  defaultValue:
                    typeof presetVal === 'string'
                      ? presetVal
                      : prop.defaultValue?.replace(/^['"]|['"]$/g, '') ?? `Sample ${prop.name}`,
                });
              } else if (prop.type === 'number') {
                knobs.push({
                  name: prop.name,
                  control: 'number',
                  defaultValue: typeof presetVal === 'number' ? presetVal : Number(prop.defaultValue) || 40,
                });
              } else if (Array.isArray(presetVal) || (presetVal && typeof presetVal === 'object')) {
                knobs.push({
                  name: prop.name,
                  control: 'json',
                  defaultValue: presetVal,
                });
              }
            }
            const declaresChildren = (p.props ?? []).some((pr) => pr.name === 'children');
            const inheritsHtml = (p.inherits ?? []).some((h) => /HTMLAttributes/.test(h) && !/Omit<[^>]+,\s*['"]children['"]>/.test(h));
            const acceptsChildren =
              preset?.defaultChildren !== undefined || declaresChildren || inheritsHtml;
            return {
              name: p.name,
              knobs,
              acceptsChildren,
              ...(preset?.controlledPairs ? { controlledPairs: preset.controlledPairs } : {}),
            };
          });
        }
      } catch {
        // Fall through to lightweight regex fallback for consumer repos
      }
    }
  }

  const aliases = parseTypeAliases(source);
  const allInterfaces = new Map<string, string>();
  const ifaceRe = /(?:export\s+)?interface\s+([A-Za-z0-9_]+)(?:<[^>]+>)?[^{]*\{([\s\S]*?)\n\}/g;
  let im: RegExpExecArray | null;
  while ((im = ifaceRe.exec(source)) !== null) {
    allInterfaces.set(im[1], im[2]);
  }
  const typeObjRe = /(?:export\s+)?type\s+([A-Za-z0-9_]+)(?:<[^>]+>)?\s*=\s*\{([\s\S]*?)\n\}/g;
  let tm: RegExpExecArray | null;
  while ((tm = typeObjRe.exec(source)) !== null) {
    allInterfaces.set(tm[1], tm[2]);
  }

  function synthesizeFieldValue(fieldName: string, rawFieldType: string, idx: number, depth: number): unknown {
    const t = rawFieldType.replace(/^readonly\s+/, '').trim();
    if (aliases.has(t)) return aliases.get(t)![0];
    if (/^['"][^'"]+['"](\s*\|\s*['"][^'"]+['"])*$/.test(t)) {
      const m = t.match(/['"]([^'"]+)['"]/);
      return m ? m[1] : `item-${idx + 1}`;
    }
    if (t === 'boolean') return idx === 0;
    if (t === 'number') return (idx + 1) * 12;
    if (t === 'string') {
      const lower = fieldName.toLowerCase();
      if (lower === 'id' || lower.endsWith('id') || lower === 'key' || lower === 'value') {
        return `item-${idx + 1}`;
      }
      if (lower.includes('email')) return `dev${idx + 1}@mosaic.ui`;
      if (lower.includes('url') || lower.includes('href')) return '#preview';
      return `${fieldName[0].toUpperCase()}${fieldName.slice(1)} ${idx + 1}`;
    }
    if (depth < 2) {
      const elemMatch = /^(?:readonly\s+)?([A-Za-z0-9_]+)\[\]$/.exec(t) ?? /^Array<([A-Za-z0-9_]+)>$/.exec(t);
      if (elemMatch) {
        const inner = elemMatch[1];
        if (inner === 'string') return ['Alpha', 'Beta'];
        if (inner === 'number') return [12, 24, 36];
        if (allInterfaces.has(inner)) {
          return [0, 1].map((i) => synthesizeInterface(inner, i, depth + 1));
        }
        return [];
      }
      const cleanName = t.replace(/<[^>]+>$/, '').trim();
      if (allInterfaces.has(cleanName)) {
        return synthesizeInterface(cleanName, idx, depth + 1);
      }
    }
    return undefined;
  }

  function synthesizeInterface(typeName: string, idx: number, depth: number): Record<string, unknown> {
    const body = allInterfaces.get(typeName) ?? '';
    const out: Record<string, unknown> = {};
    const lineRe = /^\s*['"]?([A-Za-z0-9_-]+)['"]?\s*(\??)\s*:\s*([^;\n]+);/gm;
    let m: RegExpExecArray | null;
    while ((m = lineRe.exec(body)) !== null) {
      const fName = m[1];
      const optional = m[2] === '?';
      const fType = m[3].trim();
      if (fName.startsWith('on') || fType.includes('=>') || fType.includes('ReactNode')) continue;
      const val = synthesizeFieldValue(fName, fType, idx, depth);
      if (val !== undefined || !optional) {
        out[fName] = val ?? `Sample ${fName}`;
      }
    }
    return out;
  }

  const componentNames = new Set<string>();
  const combinedRe =
    /export\s+(?:(?:async\s+)?function\s+([A-Z][A-Za-z0-9_]*)\b|const\s+([A-Z][A-Za-z0-9_]*)\s*(?::[^=]+)?=\s*(?:forwardRef|memo|\(|function))/g;
  let cm: RegExpExecArray | null;
  while ((cm = combinedRe.exec(source)) !== null) {
    const candidate = cm[1] ?? cm[2];
    if (candidate && !/^[A-Z0-9_]+$/.test(candidate)) {
      componentNames.add(candidate);
    }
  }

  const orderedNames = [...componentNames].sort((a, b) => {
    const aMatch = a.toLowerCase() === baseStem ? 0 : 1;
    const bMatch = b.toLowerCase() === baseStem ? 0 : 1;
    return aMatch - bMatch;
  });

  const results: ExportedComponentMeta[] = [];

  for (const name of orderedNames) {
    const preset = COMPONENT_FIXTURE_PRESETS[name];
    const propsBody = allInterfaces.get(`${name}Props`) ?? '';
    const knobs: PropKnobMeta[] = [];
    const propLineRe = /^\s*['"]?([A-Za-z0-9_-]+)['"]?\s*\??\s*:\s*([^;\n]+);/gm;
    let pm: RegExpExecArray | null;
    while ((pm = propLineRe.exec(propsBody)) !== null) {
      const propName = pm[1];
      const rawType = pm[2].trim();
      if (propName === 'children' || propName === 'className' || propName === 'style' || propName.startsWith('on')) {
        continue;
      }
      const presetVal = preset?.defaultProps?.[propName];
      if (aliases.has(rawType)) {
        const opts = aliases.get(rawType)!;
        knobs.push({ name: propName, control: 'select', options: opts, defaultValue: typeof presetVal === 'string' ? presetVal : opts[0] });
      } else if (/^['"][^'"]+['"](\s*\|\s*['"][^'"]+['"])+$/.test(rawType)) {
        const opts = [...rawType.matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]);
        knobs.push({ name: propName, control: 'select', options: opts, defaultValue: typeof presetVal === 'string' ? presetVal : opts[0] });
      } else if (rawType === 'boolean') {
        knobs.push({ name: propName, control: 'boolean', defaultValue: typeof presetVal === 'boolean' ? presetVal : false });
      } else if (rawType === 'string') {
        knobs.push({
          name: propName,
          control: 'text',
          defaultValue:
            typeof presetVal === 'string'
              ? presetVal
              : propName === 'aria-label'
              ? name
              : propName === 'title'
              ? `${name} title`
              : `Sample ${propName}`,
        });
      } else if (rawType === 'number') {
        knobs.push({ name: propName, control: 'number', defaultValue: typeof presetVal === 'number' ? presetVal : 40 });
      } else if (Array.isArray(presetVal) || (presetVal && typeof presetVal === 'object')) {
        knobs.push({ name: propName, control: 'json', defaultValue: presetVal });
      } else {
        const synthesized = synthesizeFieldValue(propName, rawType, 0, 0);
        if (Array.isArray(synthesized) || (synthesized && typeof synthesized === 'object')) {
          knobs.push({ name: propName, control: 'json', defaultValue: synthesized });
        }
      }
    }

    const headerIdx = source.indexOf(`interface ${name}Props`);
    const headerSlice = headerIdx >= 0 ? source.slice(headerIdx, headerIdx + 180) : '';
    const acceptsChildren =
      preset?.defaultChildren !== undefined ||
      /\bchildren\??\s*:/.test(propsBody) ||
      (/HTMLAttributes/.test(headerSlice) && !/Omit<[^>]+,\s*['"]children['"]>/.test(headerSlice));

    results.push({
      name,
      knobs,
      acceptsChildren,
      ...(preset?.controlledPairs ? { controlledPairs: preset.controlledPairs } : {}),
    });
  }

  return results;
}

export function resolveCatalogIdForFile(filePath: string, fallback = 'button'): string {
  const normalized = toPosix(filePath);
  const fileName = posix.basename(normalized);
  return FILE_TO_CATALOG_ID[fileName] ?? fallback;
}

export function compileTsxModule(relPath: string, source: string): string {
  const cached = transpileCache.get(relPath);
  if (cached && cached.source === source) {
    return cached.compiled;
  }
  const result = transform(source, {
    transforms: relPath.endsWith('.js') ? ['imports'] : ['typescript', 'jsx', 'imports'],
    jsxRuntime: 'automatic',
    production: true,
    filePath: relPath,
  });
  transpileCache.set(relPath, { source, compiled: result.code });
  return result.code;
}

export function buildLivePreviewPayload(
  workspaceRoot: string,
  activeFilePath?: string,
  overrides?: Map<string, string>,
  fallbackCatalogId = 'button',
  preferredMode?: PreviewMode,
): LivePreviewPayload {
  const absActive = activeFilePath
    ? resolve(activeFilePath)
    : resolve(workspaceRoot, 'src/components/ui/Button.tsx');
  const relActive = toPosix(relative(workspaceRoot, absActive));
  const catalogAbs = resolve(workspaceRoot, 'src/workbench/catalog.tsx');
  const hasCatalog = existsSync(catalogAbs);

  const isStoryFile = /\.preview\.tsx$/i.test(absActive);
  const isProtocolFile = /\.(mosaic|protocol)\.json$/i.test(absActive);
  const siblingStoryAbs =
    !isStoryFile && absActive.endsWith('.tsx')
      ? absActive.replace(/\.tsx$/i, '.preview.tsx')
      : undefined;
  const hasSiblingStory = Boolean(siblingStoryAbs && existsSync(siblingStoryAbs));
  const matchedCatalogId = FILE_TO_CATALOG_ID[posix.basename(relActive)];

  const npmDistLib = findMosaicDistLib(dirname(absActive)) ?? findMosaicDistLib(workspaceRoot);
  const uiCssPath = findFirstExisting(workspaceRoot, [
    'src/components/ui/ui.css',
    resolve(dirname(absActive), 'ui.css'),
    ...(npmDistLib ? [resolve(npmDistLib, 'styles.css')] : []),
  ]);
  const protocolEntryAbs = findFirstExisting(workspaceRoot, [
    'src/components/ui/protocol/index.ts',
    'src/ui/protocol/index.ts',
    ...(uiCssPath ? [resolve(dirname(uiCssPath), 'protocol/index.ts')] : []),
    ...(npmDistLib ? [resolve(npmDistLib, 'protocol.js')] : []),
  ]);

  let mode: PreviewMode;
  let entryAbs = absActive;
  let protocolSource: string | undefined;

  if (isProtocolFile || preferredMode === 'protocol') {
    mode = 'protocol';
    protocolSource = readWithOverride(absActive, overrides);
    if (protocolEntryAbs) {
      entryAbs = protocolEntryAbs;
    }
  } else if (preferredMode === 'standalone' && absActive.endsWith('.tsx')) {
    mode = 'standalone';
    entryAbs = absActive;
  } else if (preferredMode === 'catalog' && hasCatalog) {
    mode = 'catalog';
    entryAbs = catalogAbs;
  } else if (isStoryFile) {
    mode = 'story';
    entryAbs = absActive;
  } else if (hasSiblingStory && siblingStoryAbs && preferredMode !== 'catalog') {
    mode = 'story';
    entryAbs = siblingStoryAbs;
  } else if (
    hasCatalog &&
    (matchedCatalogId ||
      !absActive.endsWith('.tsx') ||
      relActive.startsWith('src/workbench/') ||
      relActive === 'src/App.tsx')
  ) {
    mode = 'catalog';
    entryAbs = catalogAbs;
  } else {
    mode = 'standalone';
    entryAbs = absActive;
  }

  const visited = new Set<string>();
  const npmSpecsNeeded = new Set<string>();
  const tsPaths = loadTsConfigPaths(workspaceRoot);
  const aliasSpecsNeeded = new Map<string, string>();
  const extraCssFiles = new Set<string>();
  const collect = (targetAbs: string) =>
    collectRelativeGraph(
      targetAbs,
      workspaceRoot,
      overrides,
      visited,
      npmDistLib,
      npmSpecsNeeded,
      tsPaths,
      aliasSpecsNeeded,
      extraCssFiles,
    );

  if (mode === 'catalog') {
    collect(catalogAbs);
    for (const extra of ['src/components/ui/index.ts', 'src/workbench/guides.ts', 'src/workbench/i18n.ts']) {
      const p = resolve(workspaceRoot, extra);
      if (existsSync(p)) collect(p);
    }
  } else if (mode === 'protocol') {
    if (protocolEntryAbs) {
      collect(protocolEntryAbs);
      if (npmDistLib && resolve(protocolEntryAbs).startsWith(resolve(npmDistLib))) {
        npmSpecsNeeded.add('mosaic-ui-react');
        collect(resolve(npmDistLib, 'mosaic-ui.js'));
      }
    }
    for (const optProvider of [
      'src/components/ui/core/i18n.tsx',
      'src/components/ui/Overlay.tsx',
      'src/components/ui/Feedback.tsx',
      'src/components/ui/ConfirmDialog.tsx',
    ]) {
      const p = resolve(workspaceRoot, optProvider);
      if (existsSync(p)) collect(p);
    }
  } else {
    collect(entryAbs);
    // Include optional providers if present in consumer/workspace so Portals/Tooltips/Toasts work seamlessly
    for (const optProvider of [
      'src/components/ui/core/i18n.tsx',
      'src/components/ui/Overlay.tsx',
      'src/components/ui/Feedback.tsx',
      'src/components/ui/ConfirmDialog.tsx',
    ]) {
      const p = resolve(workspaceRoot, optProvider);
      if (existsSync(p)) collect(p);
    }
    if (npmSpecsNeeded.size > 0 && npmDistLib && existsSync(resolve(npmDistLib, 'mosaic-ui.js'))) {
      npmSpecsNeeded.add('mosaic-ui-react');
      collect(resolve(npmDistLib, 'mosaic-ui.js'));
    }
  }

  const toModuleId = (absFile: string): string => {
    const normAbs = resolve(absFile);
    if (npmDistLib) {
      const normDist = resolve(npmDistLib);
      if (normAbs.startsWith(normDist)) {
        return `__mosaic_pkg__/${toPosix(relative(normDist, normAbs))}`;
      }
    }
    return toPosix(relative(workspaceRoot, normAbs));
  };

  const modules: Record<string, string> = {};
  let compileError: string | null =
    mode === 'protocol' && !protocolEntryAbs
      ? 'Protocol runtime not found (install @mosaic/ui or run "npx mosaic-ui add protocol").'
      : null;

  for (const absFile of visited) {
    const modId = toModuleId(absFile);
    const source = readWithOverride(absFile, overrides);
    if (absFile.endsWith('.css')) {
      modules[modId] = 'module.exports = {};';
      continue;
    }
    if (absFile.endsWith('.json')) {
      modules[modId] = `module.exports = ${source.trim() || '{}'};`;
      continue;
    }
    try {
      modules[modId] = compileTsxModule(modId, source);
    } catch (err) {
      compileError = `${modId}: ${err instanceof Error ? err.message : String(err)}`;
      const lastGood = transpileCache.get(modId);
      if (lastGood) {
        modules[modId] = lastGood.compiled;
      }
    }
  }

  for (const spec of npmSpecsNeeded) {
    const distFile = MOSAIC_SUBPATH_DIST[spec];
    if (distFile) {
      modules[spec] = `module.exports = require(${JSON.stringify(`__mosaic_pkg__/${distFile}`)});`;
    }
  }

  for (const [aliasSpec, targetAbs] of aliasSpecsNeeded.entries()) {
    modules[aliasSpec] = `module.exports = require(${JSON.stringify(toModuleId(targetAbs))});`;
  }

  const extraCss = [...extraCssFiles]
    .map((cssAbs) => resolveCssImports(cssAbs, overrides))
    .filter(Boolean)
    .join('\n');

  const tokensPath = findFirstExisting(workspaceRoot, [
    'src/styles/tokens.css',
    'styles/tokens.css',
    resolve(dirname(absActive), 'styles/tokens.css'),
    resolve(dirname(absActive), '../../styles/tokens.css'),
    ...(npmDistLib ? [resolve(npmDistLib, 'tokens.css')] : []),
  ]);

  const activeSource = absActive.endsWith('.tsx') ? readWithOverride(absActive, overrides) : '';
  const exportedComponents = absActive.endsWith('.tsx')
    ? extractExportedComponentsMeta(activeSource, posix.basename(relActive), workspaceRoot, relActive)
    : [];

  const baseGlobalCss = readWithOverride(resolve(workspaceRoot, 'src/styles/global.css'), overrides);
  return {
    mode,
    hasCatalog,
    entryModule: toModuleId(entryAbs),
    tokensCss: tokensPath ? readWithOverride(tokensPath, overrides) : '',
    globalCss: extraCss ? `${baseGlobalCss}\n${extraCss}` : baseGlobalCss,
    uiCss: uiCssPath ? resolveCssImports(uiCssPath, overrides) : '',
    workbenchCss: readWithOverride(resolve(workspaceRoot, 'src/workbench/workbench.css'), overrides),
    modules,
    activeCatalogId: resolveCatalogIdForFile(relActive, fallbackCatalogId),
    activeFile: relActive,
    exportedComponents,
    ...(protocolSource !== undefined ? { protocolSource } : {}),
    compileError,
  };
}

export function listPreviewableFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.tsx') && !f.endsWith('.test.tsx'));
}
