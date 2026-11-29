#!/usr/bin/env node
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const CSS_DOMAIN_MAP = {
  Button: 'actions.css',
  SegmentedControl: 'navigation.css',
  Tabs: 'navigation.css',
  Pagination: 'navigation.css',
  Stepper: 'navigation.css',
  TextField: 'inputs.css',
  Select: 'inputs.css',
  SelectionControls: 'inputs.css',
  Slider: 'inputs.css',
  DatePicker: 'inputs.css',
  Combobox: 'inputs.css',
  FileDropzone: 'inputs.css',
  PinInput: 'inputs.css',
  ExtraInputs: 'inputs.css',
  TimePicker: 'inputs.css',
  DropdownMenu: 'overlays.css',
  Dialog: 'overlays.css',
  CommandPalette: 'overlays.css',
  Overlay: 'overlays.css',
  ContextMenu: 'overlays.css',
  ConfirmDialog: 'overlays.css',
  Feedback: 'feedback.css',
  Disclosure: 'feedback.css',
  Avatar: 'feedback.css',
  DataTable: 'data.css',
  TreeView: 'data.css',
  ResizableSplit: 'data.css',
  DataVisualization: 'data.css',
  Layout: 'productivity.css',
  Typography: 'productivity.css',
  Productivity: 'productivity.css',
  AgentUI: 'productivity.css',
};

const __dirname = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(__dirname, '..');
const sourceUiDir = resolve(packageRoot, 'src/components/ui');
const sourceTokens = resolve(packageRoot, 'src/styles/tokens.css');

function listModules() {
  return readdirSync(sourceUiDir, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.endsWith('.tsx') &&
        !entry.name.endsWith('.test.tsx') &&
        !entry.name.endsWith('.preview.tsx'),
    )
    .map((entry) => entry.name.replace(/\.tsx$/, ''));
}

function collectRelativeUiDeps(filePath, visited = new Set()) {
  if (visited.has(filePath) || !existsSync(filePath)) return visited;
  visited.add(filePath);

  const code = readFileSync(filePath, 'utf8');
  const importRegex = /from\s+['"](\.[^'"]+)['"]/g;
  let match;
  while ((match = importRegex.exec(code)) !== null) {
    const rel = match[1];
    const dir = dirname(filePath);
    const candidates = [
      resolve(dir, rel),
      resolve(dir, `${rel}.ts`),
      resolve(dir, `${rel}.tsx`),
    ];
    for (const candidate of candidates) {
      if (existsSync(candidate) && (candidate.endsWith('.ts') || candidate.endsWith('.tsx'))) {
        collectRelativeUiDeps(candidate, visited);
        break;
      }
    }
  }
  return visited;
}

function printUsage() {
  console.log(`mosaic-ui CLI

Usage:
  mosaic-ui list                  List all copy-ownable primitive modules
  mosaic-ui add <name...>         Copy component source, relative core/ hooks, ui.css, and tokens.css
  mosaic-ui add <name> --dest DIR Target UI directory (default: src/components/ui)
`);
}

const args = process.argv.slice(2);
const cmd = args[0];

if (!cmd || cmd === '--help' || cmd === '-h') {
  printUsage();
  process.exit(0);
}

const available = listModules();

if (cmd === 'list') {
  console.log(`Available @mosaic/ui copy-own modules (${available.length}):`);
  for (const mod of available) {
    console.log(`  - ${mod}`);
  }
  process.exit(0);
}

if (cmd === 'add') {
  const destFlagIndex = args.indexOf('--dest');
  let destUiDir = resolve(process.cwd(), 'src/components/ui');
  const names = [];
  for (let i = 1; i < args.length; i++) {
    if (i === destFlagIndex) {
      const next = args[i + 1];
      if (next) {
        destUiDir = resolve(process.cwd(), next);
        i++;
      }
      continue;
    }
    names.push(args[i]);
  }

  if (names.length === 0) {
    console.error('Error: Specify at least one module name, or run `mosaic-ui list`.');
    process.exit(1);
  }

  const allFiles = new Set();
  for (const rawName of names) {
    const normalized = available.find((m) => m.toLowerCase() === rawName.toLowerCase());
    if (!normalized) {
      console.error(`Unknown module "${rawName}". Run \`mosaic-ui list\` to inspect available modules.`);
      process.exit(1);
    }
    collectRelativeUiDeps(resolve(sourceUiDir, `${normalized}.tsx`), allFiles);
  }

  mkdirSync(destUiDir, { recursive: true });
  let copiedCount = 0;

  const copiedDomains = new Set(['base.css']);
  for (const srcFile of allFiles) {
    const relFromUi = srcFile.slice(sourceUiDir.length + 1);
    const modName = basename(srcFile, '.tsx');
    if (CSS_DOMAIN_MAP[modName]) {
      copiedDomains.add(CSS_DOMAIN_MAP[modName]);
    }
    const outPath = resolve(destUiDir, relFromUi);
    mkdirSync(dirname(outPath), { recursive: true });
    copyFileSync(srcFile, outPath);
    copiedCount++;
    console.log(`copied -> ${relFromUi.replace(/\\/g, '/')}`);
  }

  const destStylesDirUi = resolve(destUiDir, 'styles');
  mkdirSync(destStylesDirUi, { recursive: true });
  for (const domainCss of copiedDomains) {
    const srcSlice = resolve(sourceUiDir, 'styles', domainCss);
    if (existsSync(srcSlice)) {
      copyFileSync(srcSlice, resolve(destStylesDirUi, domainCss));
      copiedCount++;
      console.log(`copied -> styles/${domainCss}`);
    }
  }

  const destUiCss = resolve(destUiDir, 'ui.css');
  const existingImports = existsSync(destUiCss)
    ? [...readFileSync(destUiCss, 'utf8').matchAll(/@import\s+['"]\.\/styles\/([^'"]+)['"]/g)].map((m) => m[1])
    : [];
  const mergedSlices = ['base.css', ...new Set([...existingImports, ...copiedDomains].filter((x) => x !== 'base.css'))];
  const aggregator = `/* Mosaic UI modular component stylesheets (generated by mosaic-ui CLI) */\n${mergedSlices
    .map((s) => `@import './styles/${s}';`)
    .join('\n')}\n`;
  writeFileSync(destUiCss, aggregator, 'utf8');
  copiedCount++;
  console.log(`updated -> ui.css (${mergedSlices.length} modular slices)`);

  const destStylesDir = resolve(destUiDir, '../../styles');
  if (existsSync(sourceTokens)) {
    mkdirSync(destStylesDir, { recursive: true });
    copyFileSync(sourceTokens, resolve(destStylesDir, basename(sourceTokens)));
    copiedCount++;
    console.log('copied -> ../../styles/tokens.css');
  }

  console.log(`\nDone (${copiedCount} files written). Import styles/tokens.css and ui.css in your app root.`);
  process.exit(0);
}

console.error(`Unknown command "${cmd}".`);
printUsage();
process.exit(1);
