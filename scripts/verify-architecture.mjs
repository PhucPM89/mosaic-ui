import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const uiDir = resolve(rootDir, 'src/components/ui');

const failures = [];

function checkCssPurity(filePath) {
  const rel = filePath.slice(rootDir.length + 1).replace(/\\/g, '/');
  const lines = readFileSync(filePath, 'utf8').split(/\r?\n/);
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('/*') || trimmed.startsWith('*')) return;
    if (/#[0-9a-fA-F]{3,8}\b/.test(line) || /\brgba?\s*\(/i.test(line)) {
      failures.push(`${rel}:${idx + 1} contains hardcoded color literal (use semantic tokens from tokens.css)`);
    }
    if (/transition\s*:\s*all\b/i.test(line)) {
      failures.push(`${rel}:${idx + 1} uses "transition: all" (list explicit properties instead)`);
    }
    if (
      !line.includes('rtl-physical-ok') &&
      (/\b(margin-left|margin-right|padding-left|padding-right|border-left|border-right|border-top-left-radius|border-top-right-radius|border-bottom-left-radius|border-bottom-right-radius|text-align:\s*(left|right)|transform-origin:\s*(left|right))\b/.test(
        line,
      ) ||
        /(?:^|[;{\s])(left|right)\s*:/.test(line))
    ) {
      failures.push(`${rel}:${idx + 1} uses physical directional CSS (use logical inline-start/end for RTL)`);
    }
    if (/\bz-index\s*:\s*\d+/.test(line)) {
      failures.push(`${rel}:${idx + 1} uses hardcoded numeric z-index (consume --z-* tokens from tokens.css)`);
    }
  });
}

checkCssPurity(resolve(uiDir, 'ui.css'));
const baseCssPath = resolve(uiDir, 'styles/base.css');
if (!existsSync(baseCssPath) || !readFileSync(baseCssPath, 'utf8').includes('prefers-reduced-motion: reduce')) {
  failures.push('src/components/ui/styles/base.css must declare @media (prefers-reduced-motion: reduce) for NPM consumers');
}
const stylesDir = resolve(uiDir, 'styles');
if (existsSync(stylesDir)) {
  for (const file of readdirSync(stylesDir)) {
    if (file.endsWith('.css')) checkCssPurity(join(stylesDir, file));
  }
}

for (const file of readdirSync(uiDir)) {
  if (!file.endsWith('.tsx') || file.endsWith('.preview.tsx')) continue;
  const full = join(uiDir, file);
  const content = readFileSync(full, 'utf8');
  if (!content.startsWith("'use client';") && !content.startsWith('"use client";')) {
    failures.push(`src/components/ui/${file} is missing top-level 'use client'; directive`);
  }
  if (/from\s+['"][^'"]*workbench/.test(content)) {
    failures.push(`src/components/ui/${file} imports workbench code (breaks dual distribution)`);
  }
}

const distLibDir = resolve(rootDir, 'dist-lib');
if (existsSync(distLibDir)) {
  for (const bundle of [
    'mosaic-ui.js',
    'button.js',
    'data-table.js',
    'agent.js',
    'actions.js',
    'inputs.js',
    'navigation.js',
    'overlays.js',
    'feedback.js',
    'data.js',
    'layout.js',
    'primitives.js',
    'protocol.js',
    'protocol-core.js',
  ]) {
    const p = join(distLibDir, bundle);
    if (!existsSync(p)) {
      failures.push(`Missing dist-lib/${bundle}`);
      continue;
    }
    const text = readFileSync(p, 'utf8').trimStart();
    if (!text.startsWith('"use client";') && !text.startsWith("'use client';")) {
      failures.push(`dist-lib/${bundle} is missing 'use client'; banner`);
    }
  }
  const stylesBundle = join(distLibDir, 'styles.css');
  if (existsSync(stylesBundle)) {
    const cssText = readFileSync(stylesBundle, 'utf8');
    if (cssText.startsWith('"use client"') || cssText.startsWith("'use client'")) {
      failures.push('dist-lib/styles.css accidentally received JS "use client" banner');
    }
  }
}

if (failures.length > 0) {
  console.error(`Architecture check failed (${failures.length}):`);
  for (const err of failures) console.error(`  - ${err}`);
  process.exit(1);
}

console.log('Architecture gate OK: 0 hardcoded colors, 0 transition:all, 0 physical RTL CSS, 0 hardcoded z-index, RSC "use client" verified, 0 workbench leaks.');
