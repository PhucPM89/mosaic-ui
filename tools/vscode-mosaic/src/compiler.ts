import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix, relative, resolve } from 'node:path';
import { transform } from 'sucrase';

export interface LivePreviewPayload {
  tokensCss: string;
  globalCss: string;
  uiCss: string;
  workbenchCss: string;
  modules: Record<string, string>;
  activeCatalogId: string;
  activeFile: string;
  compileError: string | null;
}

const FILE_TO_CATALOG_ID: Record<string, string> = {
  'Button.tsx': 'button',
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
  'Feedback.tsx': 'feedback',
  'DataTable.tsx': 'data-table',
  'Pagination.tsx': 'pagination',
  'Avatar.tsx': 'avatar-tag',
  'Disclosure.tsx': 'disclosure',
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
  'ExtraInputs.tsx': 'extra-inputs',
  'TimePicker.tsx': 'extra-inputs',
  'Layout.tsx': 'layout-typography',
  'Typography.tsx': 'layout-typography',
  'Productivity.tsx': 'productivity-ai',
  'AgentUI.tsx': 'productivity-ai',
};

const WORKBENCH_FILES = [
  'src/workbench/catalog.tsx',
  'src/workbench/guides.ts',
  'src/workbench/i18n.ts',
  'src/workbench/types.ts',
];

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

function collectUiFiles(dir: string, rootDir: string, out: string[]): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      collectUiFiles(full, rootDir, out);
    } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
      out.push(toPosix(relative(rootDir, full)));
    }
  }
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
    transforms: ['typescript', 'jsx', 'imports'],
    jsxRuntime: 'automatic',
    production: true,
    filePath: relPath,
  });
  transpileCache.set(relPath, { source, compiled: result.code });
  return result.code;
}

function resolveCssImports(cssFilePath: string, overrides?: Map<string, string>, seen = new Set<string>()): string {
  const norm = resolve(cssFilePath);
  if (seen.has(norm)) return '';
  seen.add(norm);
  const raw = readWithOverride(norm, overrides);
  return raw.replace(/@import\s+['"](\.[^'"]+)['"]\s*;/g, (_match, relPath: string) => {
    const target = resolve(norm, '..', relPath);
    return resolveCssImports(target, overrides, seen);
  });
}

export function buildLivePreviewPayload(
  workspaceRoot: string,
  activeFilePath?: string,
  overrides?: Map<string, string>,
  fallbackCatalogId = 'button',
): LivePreviewPayload {
  const relFiles: string[] = [];
  collectUiFiles(resolve(workspaceRoot, 'src/components/ui'), workspaceRoot, relFiles);
  for (const wbFile of WORKBENCH_FILES) {
    if (existsSync(resolve(workspaceRoot, wbFile))) {
      relFiles.push(wbFile);
    }
  }

  const modules: Record<string, string> = {};
  let compileError: string | null = null;

  for (const relPath of relFiles) {
    const absPath = resolve(workspaceRoot, relPath);
    const source = readWithOverride(absPath, overrides);
    try {
      modules[relPath] = compileTsxModule(relPath, source);
    } catch (err) {
      compileError = `${relPath}: ${err instanceof Error ? err.message : String(err)}`;
      const lastGood = transpileCache.get(relPath);
      if (lastGood) {
        modules[relPath] = lastGood.compiled;
      }
    }
  }

  const activeFile = activeFilePath ? toPosix(relative(workspaceRoot, activeFilePath)) : 'src/components/ui/Button.tsx';

  return {
    tokensCss: readWithOverride(resolve(workspaceRoot, 'src/styles/tokens.css'), overrides),
    globalCss: readWithOverride(resolve(workspaceRoot, 'src/styles/global.css'), overrides),
    uiCss: resolveCssImports(resolve(workspaceRoot, 'src/components/ui/ui.css'), overrides),
    workbenchCss: readWithOverride(resolve(workspaceRoot, 'src/workbench/workbench.css'), overrides),
    modules,
    activeCatalogId: resolveCatalogIdForFile(activeFile, fallbackCatalogId),
    activeFile,
    compileError,
  };
}
