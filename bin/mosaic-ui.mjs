#!/usr/bin/env node
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileDtcgFile } from './token-compiler.mjs';

const CSS_DOMAIN_MAP = {
  Button: 'actions.css',
  ActionControls: 'actions.css',
  SplitButton: 'overlays.css',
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
  Form: 'inputs.css',
  DropdownMenu: 'overlays.css',
  Dialog: 'overlays.css',
  CommandPalette: 'overlays.css',
  Overlay: 'overlays.css',
  ContextMenu: 'overlays.css',
  ConfirmDialog: 'overlays.css',
  Alert: 'feedback.css',
  Feedback: 'feedback.css',
  Disclosure: 'feedback.css',
  Progress: 'feedback.css',
  Avatar: 'feedback.css',
  DataTable: 'data.css',
  TreeView: 'data.css',
  ResizableSplit: 'data.css',
  DataVisualization: 'data.css',
  StatCard: 'data.css',
  Layout: 'layout.css',
  Typography: 'layout.css',
  Productivity: 'productivity.css',
  AgentUI: 'productivity.css',
  protocol: 'productivity.css',
  MosaicRenderer: 'productivity.css',
  McpAppHost: 'productivity.css',
  schema: 'productivity.css',
};

const NON_MODULE_DIRS = new Set(['core', 'primitives', 'styles', '__tests__']);

const __dirname = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(__dirname, '..');
const sourceUiDir = resolve(packageRoot, 'src/components/ui');
const sourceTokens = resolve(packageRoot, 'src/styles/tokens.css');
const pkgMeta = JSON.parse(readFileSync(resolve(packageRoot, 'package.json'), 'utf8'));

function resolveModuleEntryFile(name) {
  const flatFile = resolve(sourceUiDir, `${name}.tsx`);
  if (existsSync(flatFile)) return flatFile;
  for (const idxName of ['index.ts', 'index.tsx']) {
    const barrel = resolve(sourceUiDir, name, idxName);
    if (existsSync(barrel)) return barrel;
  }
  return null;
}

function listModules() {
  const entries = readdirSync(sourceUiDir, { withFileTypes: true });
  const mods = [];
  for (const entry of entries) {
    if (
      entry.isFile() &&
      entry.name.endsWith('.tsx') &&
      !entry.name.endsWith('.test.tsx') &&
      !entry.name.endsWith('.preview.tsx')
    ) {
      mods.push(entry.name.replace(/\.tsx$/, ''));
    } else if (
      entry.isDirectory() &&
      !NON_MODULE_DIRS.has(entry.name) &&
      (existsSync(resolve(sourceUiDir, entry.name, 'index.ts')) ||
        existsSync(resolve(sourceUiDir, entry.name, 'index.tsx')))
    ) {
      mods.push(entry.name);
    }
  }
  return mods.sort();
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
      resolve(dir, rel, 'index.ts'),
      resolve(dir, rel, 'index.tsx'),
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

function sha256(text) {
  return createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex').slice(0, 12);
}

function loadProjectConfig(cwd) {
  const cfgPath = resolve(cwd, 'mosaic.json');
  if (!existsSync(cfgPath)) return null;
  try {
    return JSON.parse(readFileSync(cfgPath, 'utf8'));
  } catch {
    return null;
  }
}

function deriveProjectRoot(cwd, destUiDir) {
  const rel = relative(cwd, destUiDir).replace(/\\/g, '/');
  const outsideCwd = !rel || rel.startsWith('..') || /^[A-Za-z]:/.test(rel) || rel.startsWith('/');
  if (!outsideCwd) return cwd;
  const normDest = destUiDir.replace(/\\/g, '/');
  const srcMatch = normDest.match(/^(.*)\/src\/components\/ui$/i);
  if (srcMatch && srcMatch[1]) return resolve(srcMatch[1]);
  const compMatch = normDest.match(/^(.*)\/components\/ui$/i);
  if (compMatch && compMatch[1]) return resolve(compMatch[1]);
  return dirname(destUiDir);
}

function resolvePaths(cwd, args) {
  const cfg = loadProjectConfig(cwd);
  const defaultDestUiDir = resolve(cwd, cfg?.uiDir ?? 'src/components/ui');
  let destUiDir = defaultDestUiDir;
  let explicitDest = false;
  let customTokensDir = cfg?.tokensDir ? resolve(cwd, cfg.tokensDir) : null;
  const positional = [];
  const flags = new Set();

  for (let i = 1; i < args.length; i++) {
    if (args[i] === '--dest' && args[i + 1]) {
      destUiDir = resolve(cwd, args[++i]);
      explicitDest = true;
    } else if (args[i] === '--tokens-dir' && args[i + 1]) {
      customTokensDir = resolve(cwd, args[++i]);
    } else if (args[i].startsWith('--')) {
      flags.add(args[i]);
    } else {
      positional.push(args[i]);
    }
  }

  const projectRoot = deriveProjectRoot(cwd, destUiDir);
  const isDefaultSrcUi = destUiDir === resolve(projectRoot, 'src/components/ui');
  const destTokensDir = customTokensDir
    ? customTokensDir
    : explicitDest && !isDefaultSrcUi
      ? resolve(destUiDir, 'styles')
      : resolve(projectRoot, 'src/styles');

  return { projectRoot, destUiDir, destTokensDir, positional, flags, cfg };
}

function walkFiles(dir, exts, out = []) {
  if (!existsSync(dir)) return out;
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === 'node_modules' || ent.name === 'dist' || ent.name === '.git' || ent.name === '.next') {
      continue;
    }
    const full = join(dir, ent.name);
    if (ent.isDirectory()) walkFiles(full, exts, out);
    else if (exts.some((e) => ent.name.endsWith(e))) out.push(full);
  }
  return out;
}

function readConsumerPkg(cwd) {
  const p = resolve(cwd, 'package.json');
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

function printUsage() {
  console.log(`mosaic-ui CLI v${pkgMeta.version}

Usage:
  mosaic-ui init [--dest DIR] [--tokens-dir DIR]    Initialize mosaic.json, tokens.css, base CSS & verify peer deps
  mosaic-ui list                                    List all copy-ownable primitive modules
  mosaic-ui add <name...> [--dest DIR] [--force]    Copy component source, core/primitives hooks, CSS slices & tokens.css
  mosaic-ui diff [name...] [--dest DIR] [--check]   Compare local copy-owned files & tokens.css against upstream mosaic-ui-react
  mosaic-ui update [name...] [--dest DIR] [--merge] Update local modules (or 3-way merge upstream with --merge)
  mosaic-ui doctor [--dest DIR]                     Diagnose setup issues (peer deps, CSS imports, root providers, confirm/alert)
  mosaic-ui tokens build <file.json> [--out-css F] [--out-tailwind F]
                                                    Compile W3C DTCG tokens to @layer mosaic.tokens CSS + Tailwind v4 @theme
  mosaic-ui tokens check [file.json]                Validate W3C DTCG token contrast against WCAG AA (4.5:1)
`);
}

function lcsDiffOps(baseLines, targetLines) {
  const m = baseLines.length;
  const n = targetLines.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] =
        baseLines[i] === targetLines[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const hunks = [];
  let i = 0;
  let j = 0;
  while (i < m || j < n) {
    if (i < m && j < n && baseLines[i] === targetLines[j]) {
      i++;
      j++;
      continue;
    }
    const baseStart = i;
    const targetStart = j;
    while (i < m || j < n) {
      if (i < m && j < n && baseLines[i] === targetLines[j]) break;
      if (i < m && (j === n || dp[i + 1][j] >= dp[i][j + 1])) i++;
      else j++;
    }
    hunks.push({
      baseStart,
      baseEnd: i,
      insert: targetLines.slice(targetStart, j),
    });
  }
  return hunks;
}

function merge3Way(baseText, localText, upstreamText) {
  const norm = (s) => s.replace(/\r\n/g, '\n');
  const bStr = norm(baseText);
  const lStr = norm(localText);
  const uStr = norm(upstreamText);
  if (lStr === bStr || lStr === uStr) return { merged: uStr, status: lStr === uStr ? 'unchanged' : 'updated', conflicts: 0 };
  if (uStr === bStr) return { merged: lStr, status: 'kept-local', conflicts: 0 };

  const bLines = bStr.split('\n');
  const lHunks = lcsDiffOps(bLines, lStr.split('\n'));
  const uHunks = lcsDiffOps(bLines, uStr.split('\n'));

  const out = [];
  let cursor = 0;
  let li = 0;
  let ui = 0;
  let conflicts = 0;

  while (li < lHunks.length || ui < uHunks.length) {
    const lh = lHunks[li];
    const uh = uHunks[ui];
    if (lh && (!uh || lh.baseEnd <= uh.baseStart)) {
      if (lh.baseStart > cursor) out.push(...bLines.slice(cursor, lh.baseStart));
      out.push(...lh.insert);
      cursor = lh.baseEnd;
      li++;
    } else if (uh && (!lh || uh.baseEnd <= lh.baseStart)) {
      if (uh.baseStart > cursor) out.push(...bLines.slice(cursor, uh.baseStart));
      out.push(...uh.insert);
      cursor = uh.baseEnd;
      ui++;
    } else if (lh && uh) {
      const start = Math.min(lh.baseStart, uh.baseStart);
      if (start > cursor) out.push(...bLines.slice(cursor, start));
      if (lh.baseStart === uh.baseStart && lh.baseEnd === uh.baseEnd && lh.insert.join('\n') === uh.insert.join('\n')) {
        out.push(...lh.insert);
      } else {
        conflicts++;
        out.push('<<<<<<< local', ...lh.insert, '=======', ...uh.insert, '>>>>>>> upstream');
      }
      cursor = Math.max(lh.baseEnd, uh.baseEnd);
      li++;
      ui++;
    }
  }
  if (cursor < bLines.length) out.push(...bLines.slice(cursor));
  return { merged: out.join('\n'), status: conflicts > 0 ? 'conflict' : 'merged-3way', conflicts };
}

function sha256Text(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

function readMosaicLock(cwd) {
  const lockPath = resolve(cwd, 'mosaic.lock.json');
  if (!existsSync(lockPath)) return { schemaVersion: 1, files: {} };
  try {
    const parsed = JSON.parse(readFileSync(lockPath, 'utf8'));
    if (parsed && typeof parsed === 'object' && parsed.files && typeof parsed.files === 'object') {
      return { schemaVersion: 1, files: { ...parsed.files } };
    }
  } catch {
    // Ignore malformed lockfile safely
  }
  return { schemaVersion: 1, files: {} };
}

function writeMosaicLock(cwd, lock) {
  const lockPath = resolve(cwd, 'mosaic.lock.json');
  const sortedFiles = Object.fromEntries(
    Object.entries(lock.files).sort(([a], [b]) => a.localeCompare(b)),
  );
  writeFileSync(
    lockPath,
    `${JSON.stringify({ schemaVersion: 1, files: sortedFiles }, null, 2)}\n`,
    'utf8',
  );
}

function writeWithSnapshot({ targetPath, snapshotPath, upstreamText, label, merge, stats, lock }) {
  const dir = dirname(targetPath);
  mkdirSync(dir, { recursive: true });
  mkdirSync(dirname(snapshotPath), { recursive: true });
  const upstreamHash = sha256Text(upstreamText);

  if (!existsSync(targetPath) || !merge) {
    writeFileSync(targetPath, upstreamText, 'utf8');
    writeFileSync(snapshotPath, upstreamText, 'utf8');
    lock.files[label] = upstreamHash;
    console.log(`copied -> ${label}`);
    stats.written++;
    return;
  }

  const localText = readFileSync(targetPath, 'utf8');
  if (!existsSync(snapshotPath)) {
    const localHash = sha256Text(localText);
    if (localHash === upstreamHash) {
      writeFileSync(snapshotPath, upstreamText, 'utf8');
      lock.files[label] = upstreamHash;
      stats.unchanged++;
      return;
    }
    // Safe fast-forward only when mosaic.lock.json proves local file was never edited
    if (lock.files[label] && lock.files[label] === localHash) {
      writeFileSync(targetPath, upstreamText, 'utf8');
      writeFileSync(snapshotPath, upstreamText, 'utf8');
      lock.files[label] = upstreamHash;
      console.log(`updated -> ${label} (clean fast-forward via mosaic.lock.json)`);
      stats.written++;
      return;
    }
    // Never silently clobber local customizations when .mosaic/base snapshot is missing
    const sidecarPath = `${targetPath}.upstream`;
    writeFileSync(sidecarPath, upstreamText, 'utf8');
    console.warn(
      `PROTECTED -> ${label} (local modifications detected without .mosaic/base snapshot; wrote ${label}.upstream — review and merge manually)`,
    );
    stats.protected++;
    return;
  }

  const baseText = readFileSync(snapshotPath, 'utf8');
  const res = merge3Way(baseText, localText, upstreamText);
  if (res.status === 'unchanged') {
    writeFileSync(snapshotPath, upstreamText, 'utf8');
    lock.files[label] = upstreamHash;
    stats.unchanged++;
  } else if (res.status === 'kept-local') {
    writeFileSync(snapshotPath, upstreamText, 'utf8');
    lock.files[label] = upstreamHash;
    console.log(`kept   -> ${label} (local override preserved)`);
    stats.kept++;
  } else if (res.status === 'merged-3way') {
    writeFileSync(targetPath, res.merged, 'utf8');
    writeFileSync(snapshotPath, upstreamText, 'utf8');
    lock.files[label] = upstreamHash;
    console.log(`merged -> ${label} (clean 3-way merge)`);
    stats.merged++;
  } else if (res.status === 'conflict') {
    writeFileSync(targetPath, res.merged, 'utf8');
    writeFileSync(snapshotPath, upstreamText, 'utf8');
    lock.files[label] = upstreamHash;
    console.warn(`CONFLICT -> ${label} (${res.conflicts} conflict block(s) written)`);
    stats.conflicts += res.conflicts;
  } else {
    writeFileSync(targetPath, res.merged, 'utf8');
    writeFileSync(snapshotPath, upstreamText, 'utf8');
    lock.files[label] = upstreamHash;
    console.log(`copied -> ${label}`);
    stats.written++;
  }
}

function normalizeModuleName(raw) {
  return String(raw).toLowerCase().replace(/[-_\s]/g, '');
}

function findAvailableModule(available, rawName) {
  const target = normalizeModuleName(rawName);
  return available.find((m) => normalizeModuleName(m) === target) ?? null;
}

function copyModules({ cwd, names, available, destUiDir, destTokensDir, merge = false }) {
  const allFiles = new Set();
  for (const rawName of names) {
    const normalized = findAvailableModule(available, rawName);
    const entryFile = normalized ? resolveModuleEntryFile(normalized) : null;
    if (!normalized || !entryFile) {
      console.error(`Unknown module "${rawName}". Run \`mosaic-ui list\` to inspect available modules.`);
      process.exit(1);
    }
    collectRelativeUiDeps(entryFile, allFiles);
  }

  mkdirSync(destUiDir, { recursive: true });
  const baseDir = resolve(cwd, '.mosaic/base');
  const lock = readMosaicLock(cwd);
  const stats = { written: 0, merged: 0, kept: 0, unchanged: 0, conflicts: 0, protected: 0 };

  const copiedDomains = new Set(['base.css']);
  for (const srcFile of allFiles) {
    const relFromUi = srcFile.slice(sourceUiDir.length + 1).replace(/\\/g, '/');
    const modName = basename(srcFile).replace(/\.(tsx|ts)$/, '');
    const topDir = relFromUi.split('/')[0];
    if (CSS_DOMAIN_MAP[modName]) {
      copiedDomains.add(CSS_DOMAIN_MAP[modName]);
    } else if (CSS_DOMAIN_MAP[topDir]) {
      copiedDomains.add(CSS_DOMAIN_MAP[topDir]);
    }
    const outPath = resolve(destUiDir, relFromUi);
    const snapPath = resolve(baseDir, 'ui', relFromUi);
    writeWithSnapshot({
      targetPath: outPath,
      snapshotPath: snapPath,
      upstreamText: readFileSync(srcFile, 'utf8'),
      label: relFromUi,
      merge,
      stats,
      lock,
    });
  }

  const destStylesDirUi = resolve(destUiDir, 'styles');
  mkdirSync(destStylesDirUi, { recursive: true });
  for (const domainCss of copiedDomains) {
    const srcSlice = resolve(sourceUiDir, 'styles', domainCss);
    if (existsSync(srcSlice)) {
      writeWithSnapshot({
        targetPath: resolve(destStylesDirUi, domainCss),
        snapshotPath: resolve(baseDir, 'ui/styles', domainCss),
        upstreamText: readFileSync(srcSlice, 'utf8'),
        label: `styles/${domainCss}`,
        merge,
        stats,
        lock,
      });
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
  stats.written++;
  console.log(`updated -> ui.css (${mergedSlices.length} modular slices)`);

  if (existsSync(sourceTokens)) {
    mkdirSync(destTokensDir, { recursive: true });
    const tokensOut = resolve(destTokensDir, basename(sourceTokens));
    writeWithSnapshot({
      targetPath: tokensOut,
      snapshotPath: resolve(baseDir, 'tokens.css'),
      upstreamText: readFileSync(sourceTokens, 'utf8'),
      label: relative(cwd, tokensOut).replace(/\\/g, '/'),
      merge,
      stats,
      lock,
    });
  }

  writeMosaicLock(cwd, lock);

  const tokensImportRel = relative(cwd, resolve(destTokensDir, 'tokens.css')).replace(/\\/g, '/');
  const uiCssImportRel = relative(cwd, destUiCss).replace(/\\/g, '/');
  console.log(
    `\nDone (${stats.written} written, ${stats.merged} 3-way merged, ${stats.kept} local kept, ${stats.protected} protected, ${stats.conflicts} conflict(s)). Import ${tokensImportRel} and ${uiCssImportRel} in your app root.`,
  );
  if (stats.conflicts > 0 || stats.protected > 0) process.exitCode = 1;
}

const args = process.argv.slice(2);
const cmd = args[0];
const cwd = process.cwd();

if (!cmd || cmd === '--help' || cmd === '-h') {
  printUsage();
  process.exit(0);
}

const available = listModules();

if (cmd === 'list') {
  console.log(`Available mosaic-ui-react copy-own modules (${available.length}):`);
  for (const mod of available) {
    console.log(`  - ${mod}`);
  }
  process.exit(0);
}

if (cmd === 'init') {
  const { projectRoot, destUiDir, destTokensDir } = resolvePaths(cwd, args);
  const pkg = readConsumerPkg(projectRoot);
  const allDeps = { ...(pkg?.dependencies ?? {}), ...(pkg?.devDependencies ?? {}) };
  const framework = allDeps.next
    ? 'Next.js'
    : allDeps.vite
      ? 'Vite'
      : 'React';

  mkdirSync(destUiDir, { recursive: true });
  mkdirSync(resolve(destUiDir, 'styles'), { recursive: true });
  mkdirSync(destTokensDir, { recursive: true });

  const tokensOut = resolve(destTokensDir, 'tokens.css');
  const tokensText = readFileSync(sourceTokens, 'utf8');
  const baseCssText = readFileSync(resolve(sourceUiDir, 'styles/base.css'), 'utf8');
  copyFileSync(sourceTokens, tokensOut);
  copyFileSync(resolve(sourceUiDir, 'styles/base.css'), resolve(destUiDir, 'styles/base.css'));
  mkdirSync(resolve(projectRoot, '.mosaic/base/ui/styles'), { recursive: true });
  writeFileSync(resolve(projectRoot, '.mosaic/base/tokens.css'), tokensText, 'utf8');
  writeFileSync(resolve(projectRoot, '.mosaic/base/ui/styles/base.css'), baseCssText, 'utf8');

  const lock = readMosaicLock(projectRoot);
  lock.files['styles/base.css'] = sha256Text(baseCssText);
  lock.files[relative(projectRoot, tokensOut).replace(/\\/g, '/')] = sha256Text(tokensText);
  writeMosaicLock(projectRoot, lock);

  const destUiCss = resolve(destUiDir, 'ui.css');
  if (!existsSync(destUiCss)) {
    writeFileSync(
      destUiCss,
      "/* Mosaic UI modular component stylesheets (generated by mosaic-ui CLI) */\n@import './styles/base.css';\n",
      'utf8',
    );
  }

  const config = {
    $schema: 'https://github.com/PhucPM89/mosaic-ui',
    version: pkgMeta.version,
    framework,
    uiDir: relative(projectRoot, destUiDir).replace(/\\/g, '/') || 'src/components/ui',
    tokensDir: relative(projectRoot, destTokensDir).replace(/\\/g, '/') || 'src/styles',
  };
  writeFileSync(resolve(projectRoot, 'mosaic.json'), `${JSON.stringify(config, null, 2)}\n`, 'utf8');

  console.log(`Initialized mosaic-ui-react v${pkgMeta.version} (${framework}):`);
  console.log(`  - wrote mosaic.json & mosaic.lock.json`);
  console.log(`  - wrote ${config.tokensDir}/tokens.css`);
  console.log(`  - wrote ${config.uiDir}/styles/base.css & ${config.uiDir}/ui.css`);

  const missingPeers = ['react', 'react-dom', 'lucide-react'].filter((d) => !allDeps[d]);
  if (missingPeers.length > 0) {
    console.log(`\nMissing peer dependencies detected: ${missingPeers.join(', ')}`);
    console.log(`  Run: npm install ${missingPeers.join(' ')}`);
  }
  process.exit(0);
}

if (cmd === 'add') {
  const { projectRoot, destUiDir, destTokensDir, positional, flags } = resolvePaths(cwd, args);
  if (positional.length === 0) {
    console.error('Error: Specify at least one module name, or run `mosaic-ui list`.');
    process.exit(1);
  }
  copyModules({
    cwd: projectRoot,
    names: positional,
    available,
    destUiDir,
    destTokensDir,
    merge: flags.has('--merge'),
  });
  process.exit(process.exitCode ?? 0);
}

if (cmd === 'diff') {
  const { destUiDir, destTokensDir, positional, flags } = resolvePaths(cwd, args);
  if (!existsSync(destUiDir)) {
    console.error(`No copy-owned UI directory found at ${relative(cwd, destUiDir) || destUiDir}.`);
    process.exit(1);
  }

  const targetFiles = [];
  if (positional.length > 0) {
    const depSet = new Set();
    for (const rawName of positional) {
      const normalized = findAvailableModule(available, rawName);
      const entryFile = normalized ? resolveModuleEntryFile(normalized) : null;
      if (!normalized || !entryFile) {
        console.error(`Unknown module "${rawName}".`);
        process.exit(1);
      }
      collectRelativeUiDeps(entryFile, depSet);
    }
    for (const srcFile of depSet) {
      targetFiles.push(srcFile.slice(sourceUiDir.length + 1));
    }
  } else {
    const localFiles = walkFiles(destUiDir, ['.ts', '.tsx', '.css']);
    for (const f of localFiles) {
      const rel = relative(destUiDir, f).replace(/\\/g, '/');
      if (rel === 'ui.css') continue;
      if (existsSync(resolve(sourceUiDir, rel))) {
        targetFiles.push(rel);
      }
    }
  }

  let modifiedCount = 0;
  let missingCount = 0;
  let unchangedCount = 0;

  for (const rel of targetFiles.sort()) {
    const normRel = rel.replace(/\\/g, '/');
    const localPath = resolve(destUiDir, rel);
    const upstreamPath = resolve(sourceUiDir, rel);
    if (!existsSync(localPath)) {
      console.log(`MISSING   ${normRel}`);
      missingCount++;
      continue;
    }
    const localText = readFileSync(localPath, 'utf8');
    const upstreamText = readFileSync(upstreamPath, 'utf8');
    if (sha256(localText) === sha256(upstreamText)) {
      unchangedCount++;
    } else {
      const localLines = localText.replace(/\r\n/g, '\n').split('\n');
      const upLines = upstreamText.replace(/\r\n/g, '\n').split('\n');
      const delta = upLines.length - localLines.length;
      const deltaStr = delta >= 0 ? `+${delta}` : `${delta}`;
      console.log(`MODIFIED  ${normRel} (local=${sha256(localText)} vs upstream=${sha256(upstreamText)}, lines ${deltaStr})`);
      modifiedCount++;
    }
  }

  if (existsSync(sourceTokens)) {
    const localTokens = resolve(destTokensDir, 'tokens.css');
    const tokensLabel = relative(cwd, localTokens).replace(/\\/g, '/') || 'tokens.css';
    if (!existsSync(localTokens)) {
      if (positional.length === 0) {
        console.log(`MISSING   ${tokensLabel}`);
        missingCount++;
      }
    } else {
      const localTokText = readFileSync(localTokens, 'utf8');
      const upTokText = readFileSync(sourceTokens, 'utf8');
      if (sha256(localTokText) === sha256(upTokText)) {
        unchangedCount++;
      } else {
        console.log(`MODIFIED  ${tokensLabel} (local=${sha256(localTokText)} vs upstream=${sha256(upTokText)})`);
        modifiedCount++;
      }
    }
  }

  console.log(`\nDiff summary: ${unchangedCount} unchanged, ${modifiedCount} modified, ${missingCount} missing.`);
  if (flags.has('--check') && (modifiedCount > 0 || missingCount > 0)) {
    process.exit(1);
  }
  process.exit(0);
}

if (cmd === 'update') {
  const { projectRoot, destUiDir, destTokensDir, positional, flags } = resolvePaths(cwd, args);
  let targets = positional;
  if (targets.length === 0) {
    if (!existsSync(destUiDir)) {
      console.error(`No copy-owned UI directory found at ${relative(projectRoot, destUiDir) || destUiDir}.`);
      process.exit(1);
    }
    targets = readdirSync(destUiDir, { withFileTypes: true })
      .map((e) => {
        if (e.isFile() && e.name.endsWith('.tsx')) return e.name.replace(/\.tsx$/, '');
        if (e.isDirectory() && available.includes(e.name)) return e.name;
        return null;
      })
      .filter((name) => Boolean(name && available.includes(name)));
    if (targets.length === 0) {
      console.log('No copy-owned mosaic-ui-react components found to update.');
      process.exit(0);
    }
  }
  console.log(`Updating ${targets.length} module(s) to mosaic-ui-react v${pkgMeta.version}: ${targets.join(', ')}`);
  copyModules({
    cwd: projectRoot,
    names: targets,
    available,
    destUiDir,
    destTokensDir,
    merge: flags.has('--merge'),
  });
  process.exit(process.exitCode ?? 0);
}

if (cmd === 'doctor') {
  const { projectRoot, destUiDir, destTokensDir } = resolvePaths(cwd, args);
  const findings = [];
  const pkg = readConsumerPkg(projectRoot);
  const allDeps = { ...(pkg?.dependencies ?? {}), ...(pkg?.devDependencies ?? {}) };

  const upstreamSidecars = [
    ...walkFiles(destUiDir, ['.upstream']),
    ...walkFiles(destTokensDir, ['.upstream']),
  ];
  if (upstreamSidecars.length > 0) {
    findings.push({
      level: 'WARN',
      msg: `Found ${upstreamSidecars.length} unmerged *.upstream sidecar file(s) from \`mosaic-ui update --merge\`: ${upstreamSidecars
        .map((f) => relative(projectRoot, f).replace(/\\/g, '/'))
        .join(', ')}`,
    });
  }

  if (!pkg) {
    findings.push({ level: 'WARN', msg: 'No package.json found in current directory.' });
  } else {
    for (const dep of ['react', 'react-dom', 'lucide-react']) {
      if (!allDeps[dep]) {
        findings.push({ level: 'FAIL', msg: `Missing required peer dependency "${dep}" in package.json.` });
      }
    }
  }

  const hasTokensFile = existsSync(resolve(destTokensDir, 'tokens.css'));
  const hasMosaicPkg = Boolean(allDeps['mosaic-ui-react']);
  if (!hasTokensFile && !hasMosaicPkg) {
    findings.push({
      level: 'FAIL',
      msg: `Neither "mosaic-ui-react" dependency nor local tokens.css (${relative(cwd, resolve(destTokensDir, 'tokens.css')).replace(/\\/g, '/')}) found. Run \`mosaic-ui init\`.`,
    });
  }

  const srcFiles = walkFiles(resolve(cwd, 'src'), ['.ts', '.tsx']).filter(
    (f) => !f.startsWith(destUiDir),
  );
  const allSrc = srcFiles.map((f) => readFileSync(f, 'utf8')).join('\n');

  if (/<Tooltip\b/.test(allSrc) && !/<TooltipProvider\b/.test(allSrc)) {
    findings.push({ level: 'WARN', msg: 'Detected <Tooltip> usage without <TooltipProvider> in src/.' });
  }
  if (/\buseToast\s*\(/.test(allSrc) && !/<ToastProvider\b/.test(allSrc)) {
    findings.push({ level: 'WARN', msg: 'Detected useToast() without <ToastProvider> in src/.' });
  }
  if (/\buseConfirm\s*\(/.test(allSrc) && !/<ConfirmProvider\b/.test(allSrc)) {
    findings.push({ level: 'WARN', msg: 'Detected useConfirm() without <ConfirmProvider> in src/.' });
  }
  if (/\b(?:window\.)?(?:confirm|alert)\s*\(/.test(allSrc)) {
    findings.push({ level: 'WARN', msg: 'Detected blocking confirm()/alert() call; prefer useConfirm() or useToast().' });
  }

  const fails = findings.filter((f) => f.level === 'FAIL').length;
  const warns = findings.filter((f) => f.level === 'WARN').length;

  console.log(`mosaic-ui-react doctor v${pkgMeta.version}`);
  if (findings.length === 0) {
    console.log('  PASS  All checks passed (peer deps, tokens/package, root providers, no blocking confirm/alert).');
  } else {
    for (const f of findings) {
      console.log(`  ${f.level.padEnd(5)} ${f.msg}`);
    }
  }
  console.log(`\nDoctor summary: ${fails} fail(s), ${warns} warning(s).`);
  process.exit(fails > 0 ? 1 : 0);
}

if (cmd === 'tokens') {
  const sub = args[1];
  let inputFile = null;
  let outCss = null;
  let outTailwind = null;
  for (let i = 2; i < args.length; i++) {
    if (args[i] === '--out-css' && args[i + 1]) outCss = resolve(cwd, args[++i]);
    else if (args[i] === '--out-tailwind' && args[i + 1]) outTailwind = resolve(cwd, args[++i]);
    else if (!args[i].startsWith('--') && !inputFile) inputFile = resolve(cwd, args[i]);
  }
  const resolvedInput = inputFile ?? resolve(packageRoot, 'mosaic.tokens.json');
  if (!existsSync(resolvedInput)) {
    console.error(`Token file not found: ${resolvedInput}`);
    process.exit(1);
  }

  const compiled = compileDtcgFile(resolvedInput);

  if (sub === 'check') {
    console.log(`W3C DTCG Token Contrast Check (${compiled.tokens.length} tokens):`);
    for (const c of compiled.contrastReport.checks) {
      console.log(`  ${c.pass ? 'PASS' : 'FAIL'} ${c.pair}: ${c.ratio}:1 (min ${c.min}:1, ${c.fg} on ${c.bg})`);
    }
    process.exit(compiled.contrastReport.ok ? 0 : 1);
  }

  if (sub === 'build') {
    const targetCss = outCss ?? resolve(cwd, 'src/styles/tokens.css');
    mkdirSync(dirname(targetCss), { recursive: true });
    writeFileSync(targetCss, compiled.tokensCss, 'utf8');
    console.log(`compiled -> ${relative(cwd, targetCss).replace(/\\/g, '/')} (${compiled.tokens.length} tokens)`);

    if (outTailwind) {
      mkdirSync(dirname(outTailwind), { recursive: true });
      writeFileSync(outTailwind, compiled.tailwindThemeCss, 'utf8');
      console.log(`compiled -> ${relative(cwd, outTailwind).replace(/\\/g, '/')} (Tailwind v4 @theme)`);
    }

    for (const c of compiled.contrastReport.checks) {
      console.log(`  ${c.pass ? 'PASS' : 'WARN'} ${c.pair}: ${c.ratio}:1`);
    }
    if (!compiled.contrastReport.ok) {
      console.error('Contrast check failed WCAG AA (4.5:1) on one or more semantic pairs.');
      process.exit(1);
    }
    process.exit(0);
  }

  console.error('Usage: mosaic-ui tokens <build|check> [tokens.json] [--out-css PATH] [--out-tailwind PATH]');
  process.exit(1);
}

console.error(`Unknown command "${cmd}".`);
printUsage();
process.exit(1);
