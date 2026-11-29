import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

function resolveBrowserExecutable() {
  const candidates = [
    process.env.MOSAIC_CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return undefined;
}

function loadMosaicStylesCss() {
  const built = resolve(rootDir, 'dist-lib/styles.css');
  if (existsSync(built)) return readFileSync(built, 'utf8');
  const tokens = readFileSync(resolve(rootDir, 'src/styles/tokens.css'), 'utf8');
  const stylesDir = resolve(rootDir, 'src/components/ui/styles');
  const slices = readdirSync(stylesDir)
    .filter((f) => f.endsWith('.css'))
    .sort()
    .map((f) => readFileSync(resolve(stylesDir, f), 'utf8'));
  return [tokens, ...slices].join('\n');
}

function normalizeUserCode(rawCode) {
  const trimmed = rawCode.trim();
  // Strip any CSS side-effect imports because styles are already injected into the harness
  const withoutCssImports = trimmed.replace(
    /^\s*import\s+['"][^'"]+\.css['"]\s*;?\s*$/gm,
    '',
  );

  if (/export\s+default\b/.test(withoutCssImports)) {
    return withoutCssImports;
  }

  // Named exported component fallback or bare JSX expression
  const namedMatch = /export\s+(?:function|const)\s+([A-Z][A-Za-z0-9_]*)\b/.exec(withoutCssImports);
  if (namedMatch) {
    return `${withoutCssImports}\nexport default ${namedMatch[1]};\n`;
  }

  // Bare JSX snippet: auto-import all @mosaic/ui exports for convenience
  return `import * as Mosaic from '@mosaic/ui';
const {
  Button, IconButton, CopyButton, TextField, Textarea, NumberField, Select, Combobox,
  DatePicker, TimePicker, Slider, Checkbox, Switch, RadioGroup, Field, Fieldset,
  FormErrorSummary, Dialog, Alert, Banner, Tabs, SegmentedControl, DataTable, StatCard,
  StreamingMessage, ToolCallCard, PromptComposer, DiffViewer, Stack, Grid, Heading, Text,
  Tooltip, Popover, Badge, Tag, Avatar, Progress, Spinner, Skeleton
} = Mosaic as Record<string, any>;
export default function SnippetPreview() {
  return (${withoutCssImports});
}
`;
}

/**
 * Live closed-loop UI verifier for Coding Agents:
 * Compiles arbitrary React TSX/JSX with esbuild, mounts inside real headless Chromium
 * with @mosaic/ui CSS layers, and runs axe-core WCAG 2.1 AA + color-contrast + viewport overflow checks.
 */
export async function verifyUiLive({
  code,
  surface = 'light',
  dir = 'ltr',
  locale = 'en',
  viewportWidth = 1280,
  viewportHeight = 800,
} = {}) {
  if (typeof code !== 'string' || !code.trim()) {
    throw new Error('Parameter "code" (non-empty TSX/JSX string) is required.');
  }

  const startedAt = Date.now();
  const esbuild = await import('esbuild');
  const { chromium } = await import('playwright-core');

  const normalizedUser = normalizeUserCode(code);

  const harnessCode = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { MosaicI18nProvider, TooltipProvider, ToastProvider, ConfirmProvider } from '@mosaic/ui';
import Preview from '__mosaic_user_snippet__';

const rootEl = document.getElementById('stage')!;
try {
  createRoot(rootEl).render(
    <MosaicI18nProvider locale={${JSON.stringify(locale)}}>
      <TooltipProvider>
        <ToastProvider>
          <ConfirmProvider>
            <Preview />
          </ConfirmProvider>
        </ToastProvider>
      </TooltipProvider>
    </MosaicI18nProvider>
  );
  (window as any).__MOSAIC_MOUNTED__ = true;
} catch (err) {
  (window as any).__MOSAIC_MOUNT_ERROR__ = err instanceof Error ? err.message : String(err);
}
`;

  let bundledJs = '';
  try {
    const virtualPlugin = {
      name: 'mosaic-virtual-snippet',
      setup(build) {
        build.onResolve({ filter: /^__mosaic_user_snippet__$/ }, () => ({
          path: '__mosaic_user_snippet__',
          namespace: 'mosaic-snippet',
        }));
        build.onLoad({ filter: /.*/, namespace: 'mosaic-snippet' }, () => ({
          contents: normalizedUser,
          loader: 'tsx',
          resolveDir: rootDir,
        }));
        build.onResolve({ filter: /^@mosaic\/ui\/styles.*\.css$/ }, () => ({
          path: 'noop.css',
          namespace: 'mosaic-noop',
        }));
        build.onLoad({ filter: /.*/, namespace: 'mosaic-noop' }, () => ({
          contents: '',
          loader: 'js',
        }));
      },
    };

    const result = await esbuild.build({
      stdin: {
        contents: harnessCode,
        resolveDir: rootDir,
        loader: 'tsx',
      },
      bundle: true,
      format: 'iife',
      jsx: 'automatic',
      write: false,
      define: { 'process.env.NODE_ENV': '"production"' },
      alias: {
        '@mosaic/ui': resolve(rootDir, 'src/components/ui/index.ts'),
        '@mosaic/ui/button': resolve(rootDir, 'src/subpaths/button.ts'),
        '@mosaic/ui/data-table': resolve(rootDir, 'src/subpaths/data-table.ts'),
        '@mosaic/ui/agent': resolve(rootDir, 'src/subpaths/agent.ts'),
        '@mosaic/ui/actions': resolve(rootDir, 'src/subpaths/actions.ts'),
        '@mosaic/ui/inputs': resolve(rootDir, 'src/subpaths/inputs.ts'),
        '@mosaic/ui/navigation': resolve(rootDir, 'src/subpaths/navigation.ts'),
        '@mosaic/ui/overlays': resolve(rootDir, 'src/subpaths/overlays.ts'),
        '@mosaic/ui/feedback': resolve(rootDir, 'src/subpaths/feedback.ts'),
        '@mosaic/ui/data': resolve(rootDir, 'src/subpaths/data.ts'),
        '@mosaic/ui/layout': resolve(rootDir, 'src/subpaths/layout.ts'),
        '@mosaic/ui/primitives': resolve(rootDir, 'src/subpaths/primitives.ts'),
      },
      plugins: [virtualPlugin],
    });
    bundledJs = result.outputFiles[0].text;
  } catch (err) {
    return {
      ok: false,
      stage: 'compile',
      surface,
      dir,
      viewportWidth,
      compileError: err instanceof Error ? err.message : String(err),
      runtimeErrors: [],
      overflowPx: 0,
      violations: [],
      durationMs: Date.now() - startedAt,
    };
  }

  const stylesCss = loadMosaicStylesCss();
  const axeSource = readFileSync(resolve(rootDir, 'node_modules/axe-core/axe.min.js'), 'utf8');
  const executablePath = resolveBrowserExecutable();

  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });

  const runtimeErrors = [];

  try {
    const page = await browser.newPage({
      viewport: { width: viewportWidth, height: viewportHeight },
    });
    page.on('pageerror', (err) => runtimeErrors.push(err.message));

    const html = `<!doctype html>
<html lang="${locale}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <style>${stylesCss}</style>
  <style>
    *, *::before, *::after { transition: none !important; animation: none !important; }
    body {
      margin: 0;
      padding: 20px;
      background-color: var(--bg-page);
      color: var(--text-primary);
      font-family: var(--font-sans);
    }
  </style>
</head>
<body data-surface="${surface}" dir="${dir}">
  <main id="stage" data-surface="${surface}" dir="${dir}"></main>
</body>
</html>`;

    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    await page.addScriptTag({ content: bundledJs });
    await page.addScriptTag({ content: axeSource });
    await page.waitForTimeout(40);

    const mountError = await page.evaluate(() => window.__MOSAIC_MOUNT_ERROR__ || null);
    if (mountError) runtimeErrors.push(mountError);

    const metrics = await page.evaluate(async () => {
      const stage = document.getElementById('stage');
      const overflowPx = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
      // @ts-expect-error axe injected globally
      const axeReport = await window.axe.run(document.body, {
        runOnly: ['wcag2a', 'wcag2aa'],
      });
      return {
        renderedHtmlLength: stage?.innerHTML.length ?? 0,
        overflowPx,
        violations: axeReport.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          nodeCount: v.nodes.length,
          targets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
          summary: v.nodes[0]?.failureSummary,
        })),
      };
    });

    const ok =
      runtimeErrors.length === 0 &&
      metrics.violations.length === 0 &&
      metrics.overflowPx <= 2 &&
      metrics.renderedHtmlLength > 0;

    return {
      ok,
      stage: 'browser-verified',
      surface,
      dir,
      viewportWidth,
      runtimeErrors,
      overflowPx: metrics.overflowPx,
      violationCount: metrics.violations.length,
      violations: metrics.violations,
      durationMs: Date.now() - startedAt,
    };
  } finally {
    await browser.close();
  }
}
