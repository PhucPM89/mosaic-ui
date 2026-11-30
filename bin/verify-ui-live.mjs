import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

let sharedBrowser = null;
let launchingBrowserPromise = null;
let idleCloseTimer = null;
const BROWSER_IDLE_TTL_MS = 15000;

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

function resolvePackageEntry(distRel, srcRel) {
  const distAbs = resolve(rootDir, 'dist-lib', distRel);
  if (existsSync(distAbs)) return distAbs;
  return resolve(rootDir, srcRel);
}

export function buildMosaicAliasMap() {
  const entries = [
    ['', resolvePackageEntry('mosaic-ui.js', 'src/components/ui/index.ts')],
    ['/button', resolvePackageEntry('button.js', 'src/subpaths/button.ts')],
    ['/data-table', resolvePackageEntry('data-table.js', 'src/subpaths/data-table.ts')],
    ['/agent', resolvePackageEntry('agent.js', 'src/subpaths/agent.ts')],
    ['/actions', resolvePackageEntry('actions.js', 'src/subpaths/actions.ts')],
    ['/inputs', resolvePackageEntry('inputs.js', 'src/subpaths/inputs.ts')],
    ['/navigation', resolvePackageEntry('navigation.js', 'src/subpaths/navigation.ts')],
    ['/overlays', resolvePackageEntry('overlays.js', 'src/subpaths/overlays.ts')],
    ['/feedback', resolvePackageEntry('feedback.js', 'src/subpaths/feedback.ts')],
    ['/data', resolvePackageEntry('data.js', 'src/subpaths/data.ts')],
    ['/layout', resolvePackageEntry('layout.js', 'src/subpaths/layout.ts')],
    ['/primitives', resolvePackageEntry('primitives.js', 'src/subpaths/primitives.ts')],
    ['/protocol', resolvePackageEntry('protocol.js', 'src/subpaths/protocol.ts')],
    ['/protocol/core', resolvePackageEntry('protocol-core.js', 'src/subpaths/protocol-core.ts')],
    ['/protocol/engine', resolvePackageEntry('protocol-engine.js', 'src/subpaths/protocol-engine.ts')],
    ['/protocol/host', resolvePackageEntry('protocol-host.js', 'src/subpaths/protocol-host.ts')],
  ];
  const map = {};
  for (const [sub, target] of entries) {
    map[`mosaic-ui-react${sub}`] = target;
    map[`@mosaic/ui${sub}`] = target;
  }
  return map;
}

function normalizeUserCode(rawCode) {
  const trimmed = rawCode.trim();
  const withoutCssImports = trimmed.replace(
    /^\s*import\s+['"][^'"]+\.css['"]\s*;?\s*$/gm,
    '',
  );

  if (/export\s+default\b/.test(withoutCssImports)) {
    return withoutCssImports;
  }

  const namedMatch = /export\s+(?:function|const)\s+([A-Z][A-Za-z0-9_]*)\b/.exec(withoutCssImports);
  if (namedMatch) {
    return `${withoutCssImports}\nexport default ${namedMatch[1]};\n`;
  }

  return `import * as Mosaic from 'mosaic-ui-react';
const {
  Button, IconButton, CopyButton, SplitButton, ToggleButton, TextField, Textarea, NumberField,
  Select, Combobox, DatePicker, TimePicker, Slider, Checkbox, Switch, RadioGroup, Field, Fieldset,
  FormErrorSummary, Dialog, Alert, Banner, Tabs, SegmentedControl, Stepper, Pagination, Breadcrumbs,
  Accordion, CommandPalette, DropdownMenu, DataTable, StatCard, BarList, CodeBlock, Timeline,
  StreamingMessage, ToolCallCard, PromptComposer, DiffViewer, Stack, Grid, Divider, EmptyState,
  Heading, Text, Tooltip, Popover, Tag, Avatar, Progress, Spinner, Skeleton,
  MosaicRenderer, MosaicCoreRenderer, McpAppHost
} = Mosaic as Record<string, any>;
export default function SnippetPreview() {
  return (${withoutCssImports});
}
`;
}

async function loadOptionalVerifierDeps() {
  let esbuild;
  let playwright;
  try {
    esbuild = await import('esbuild');
  } catch {
    throw new Error(
      'verify_ui_live requires optional dependency "esbuild". Install with: npm install -D esbuild playwright-core axe-core',
    );
  }
  try {
    playwright = await import('playwright-core');
  } catch {
    throw new Error(
      'verify_ui_live requires optional dependency "playwright-core". Install with: npm install -D esbuild playwright-core axe-core',
    );
  }
  const axeCandidates = [
    resolve(rootDir, 'node_modules/axe-core/axe.min.js'),
    resolve(process.cwd(), 'node_modules/axe-core/axe.min.js'),
  ];
  const axePath = axeCandidates.find((p) => existsSync(p));
  if (!axePath) {
    throw new Error(
      'verify_ui_live requires optional dependency "axe-core". Install with: npm install -D esbuild playwright-core axe-core',
    );
  }
  return { esbuild, chromium: playwright.chromium, axeSource: readFileSync(axePath, 'utf8') };
}

async function acquireSharedBrowser(chromium) {
  if (idleCloseTimer) {
    clearTimeout(idleCloseTimer);
    idleCloseTimer = null;
  }
  if (sharedBrowser && sharedBrowser.isConnected()) {
    return { browser: sharedBrowser, warm: true };
  }
  if (!launchingBrowserPromise) {
    const executablePath = resolveBrowserExecutable();
    launchingBrowserPromise = chromium
      .launch({
        headless: true,
        ...(executablePath ? { executablePath } : {}),
      })
      .then((b) => {
        sharedBrowser = b;
        launchingBrowserPromise = null;
        return b;
      })
      .catch((err) => {
        launchingBrowserPromise = null;
        throw err;
      });
  }
  const browser = await launchingBrowserPromise;
  return { browser, warm: false };
}

function scheduleIdleClose() {
  if (idleCloseTimer) clearTimeout(idleCloseTimer);
  idleCloseTimer = setTimeout(async () => {
    if (sharedBrowser) {
      const b = sharedBrowser;
      sharedBrowser = null;
      await b.close().catch(() => { });
    }
  }, BROWSER_IDLE_TTL_MS);
  idleCloseTimer.unref?.();
}

export async function closeVerifyBrowser() {
  if (idleCloseTimer) {
    clearTimeout(idleCloseTimer);
    idleCloseTimer = null;
  }
  if (sharedBrowser) {
    const b = sharedBrowser;
    sharedBrowser = null;
    await b.close().catch(() => { });
  }
}

/**
 * Sandboxed, closed-loop live UI verifier for Coding Agents:
 * - Resolves @mosaic/ui & all subpaths from dist-lib/ (works inside published NPM tarballs)
 * - Blocks 100% of outbound network requests inside Chromium (prevents SSRF/data exfiltration)
 * - Enforces hard execution timeout to guard against infinite loops
 * - Reuses a warm Chromium instance with an unref'd idle TTL for fast repeat calls
 */
export const ALLOWED_SNIPPET_SPECIFIER =
  /^(?:react(?:\/jsx-(?:dev-)?runtime)?|react-dom(?:\/client)?|lucide-react|(?:mosaic-ui-react|@mosaic\/ui)(?:\/(?:button|data-table|agent|actions|inputs|navigation|overlays|feedback|data|layout|primitives|protocol(?:\/(?:core|engine|host))?|(?:styles|tokens|actions|inputs|navigation|overlays|feedback|data|agent|layout|protocol)(?:\.css)?|styles\/.*\.css))?)$/;

export async function verifyUiLive({
  code,
  surface: rawSurface = 'light',
  dir: rawDir = 'ltr',
  locale: rawLocale = 'en',
  viewportWidth: rawViewportWidth = 1280,
  viewportHeight: rawViewportHeight = 800,
  timeoutMs: rawTimeoutMs = 8000,
  interactions = [],
  assertions = [],
} = {}) {
  if (typeof code !== 'string' || !code.trim()) {
    throw new Error('Parameter "code" (non-empty TSX/JSX string) is required.');
  }

  // Strictly sanitize untrusted MCP tool arguments before interpolating into HTML/harness
  const surface = rawSurface === 'dark' ? 'dark' : 'light';
  const dir = rawDir === 'rtl' ? 'rtl' : 'ltr';
  const locale = rawLocale === 'vi' ? 'vi' : 'en';
  const viewportWidth = Number.isFinite(rawViewportWidth)
    ? Math.min(3840, Math.max(320, Math.round(rawViewportWidth)))
    : 1280;
  const viewportHeight = Number.isFinite(rawViewportHeight)
    ? Math.min(2160, Math.max(320, Math.round(rawViewportHeight)))
    : 800;
  const timeoutMs = Number.isFinite(rawTimeoutMs)
    ? Math.min(30000, Math.max(500, Math.round(rawTimeoutMs)))
    : 8000;

  const startedAt = Date.now();
  const { esbuild, chromium, axeSource } = await loadOptionalVerifierDeps();
  const normalizedUser = normalizeUserCode(code);

  const harnessCode = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { MosaicI18nProvider, TooltipProvider, ToastProvider, ConfirmProvider } from 'mosaic-ui-react';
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
        build.onResolve({ filter: /.*/ }, (args) => {
          if (args.importer === '__mosaic_user_snippet__' && !ALLOWED_SNIPPET_SPECIFIER.test(args.path)) {
            return {
              errors: [
                {
                  text: `Blocked untrusted import "${args.path}" in verify_ui_live sandbox (only react, react-dom, lucide-react, and @mosaic/ui* are permitted).`,
                },
              ],
            };
          }
          return null;
        });
        build.onLoad({ filter: /.*/, namespace: 'mosaic-snippet' }, () => ({
          contents: normalizedUser,
          loader: 'tsx',
          resolveDir: rootDir,
        }));
        build.onResolve({ filter: /^(?:mosaic-ui-react|@mosaic\/ui)\/.*\.css$/ }, () => ({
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
      alias: buildMosaicAliasMap(),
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
      blockedNetworkRequests: [],
      overflowPx: 0,
      violations: [],
      durationMs: Date.now() - startedAt,
    };
  }

  const stylesCss = loadMosaicStylesCss();
  const { browser, warm } = await acquireSharedBrowser(chromium);
  const context = await browser.newContext({
    viewport: { width: viewportWidth, height: viewportHeight },
    offline: true,
  });
  const page = await context.newPage();

  const runtimeErrors = [];
  const blockedNetworkRequests = [];

  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith('about:') || url.startsWith('data:')) {
      return route.continue();
    }
    blockedNetworkRequests.push(url);
    return route.abort('blockedbyclient');
  });

  page.on('pageerror', (err) => runtimeErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      // Network aborts explicitly requested by our offline firewall are tracked in blockedNetworkRequests
      if (!txt.includes('ERR_FAILED')) {
        runtimeErrors.push(txt);
      }
    }
  });

  const runVerification = async () => {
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

    if (Array.isArray(interactions)) {
      for (const step of interactions) {
        if (!step || typeof step !== 'object') continue;
        if (typeof step.focus === 'string') {
          await page.locator(step.focus).first().focus({ timeout: 2000 });
        } else if (typeof step.click === 'string') {
          await page.locator(step.click).first().click({ timeout: 2000 });
        } else if (typeof step.fill === 'string' && typeof step.value === 'string') {
          await page.locator(step.fill).first().fill(step.value, { timeout: 2000 });
        } else if (typeof step.press === 'string') {
          await page.keyboard.press(step.press);
        } else if (typeof step.waitMs === 'number' && Number.isFinite(step.waitMs)) {
          await page.waitForTimeout(Math.min(2000, Math.max(0, step.waitMs)));
        }
        await page.waitForTimeout(50);
      }
    }

    const assertionFailures = [];
    if (Array.isArray(assertions) && assertions.length > 0) {
      const evalResults = await page.evaluate((checks) => {
        const errors = [];
        for (const c of checks) {
          if (!c || typeof c !== 'object') continue;
          if (typeof c.focusedSelector === 'string') {
            const expected = document.querySelector(c.focusedSelector);
            if (!expected || document.activeElement !== expected) {
              errors.push(`Expected active focus on "${c.focusedSelector}", got ${document.activeElement?.tagName ?? 'none'}`);
            }
          }
          if (typeof c.selector === 'string') {
            const matches = document.querySelectorAll(c.selector);
            if (typeof c.countEquals === 'number' && matches.length !== c.countEquals) {
              errors.push(`Selector "${c.selector}" expected count ${c.countEquals}, got ${matches.length}`);
            } else if (matches.length === 0) {
              errors.push(`Expected selector "${c.selector}" to match in DOM`);
            } else if (typeof c.textContains === 'string') {
              const txt = matches[0].textContent ?? '';
              if (!txt.includes(c.textContains)) {
                errors.push(`Selector "${c.selector}" text "${txt.trim()}" did not contain "${c.textContains}"`);
              }
            }
          }
          if (typeof c.hiddenSelector === 'string') {
            const el = document.querySelector(c.hiddenSelector);
            if (el) {
              errors.push(`Expected "${c.hiddenSelector}" to be hidden/unmounted`);
            }
          }
        }
        return errors;
      }, assertions);
      assertionFailures.push(...evalResults);
    }

    const mountError = await page.evaluate(() => window.__MOSAIC_MOUNT_ERROR__ || null);
    if (mountError) runtimeErrors.push(mountError);

    const metrics = await page.evaluate(async () => {
      const stage = document.getElementById('stage');
      const overflowPx = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
      const portalCount = document.querySelectorAll('.ui-portal-root > *').length;
      // @ts-expect-error axe injected globally
      const axeReport = await window.axe.run(document.body, {
        runOnly: ['wcag2a', 'wcag2aa'],
      });
      return {
        renderedHtmlLength: stage?.innerHTML.length ?? 0,
        portalCount,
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
      metrics.renderedHtmlLength > 0 &&
      assertionFailures.length === 0;

    return {
      ok,
      stage: 'browser-verified',
      warmBrowser: warm,
      surface,
      dir,
      viewportWidth,
      portalCount: metrics.portalCount,
      runtimeErrors,
      assertionFailures,
      blockedNetworkRequests,
      overflowPx: metrics.overflowPx,
      violationCount: metrics.violations.length,
      violations: metrics.violations,
      durationMs: Date.now() - startedAt,
    };
  };

  let timerId;
  const verificationPromise = runVerification();
  // Prevent late Playwright rejections after timeout + context.close() from crashing Node 24 MCP server
  verificationPromise.catch(() => { });
  try {
    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => reject(new Error(`verify_ui_live exceeded timeout (${timeoutMs}ms)`)), timeoutMs);
    });
    return await Promise.race([verificationPromise, timeoutPromise]);
  } catch (err) {
    return {
      ok: false,
      stage: 'timeout-or-runtime',
      warmBrowser: warm,
      surface,
      dir,
      viewportWidth,
      runtimeErrors: [...runtimeErrors, err instanceof Error ? err.message : String(err)],
      blockedNetworkRequests,
      overflowPx: 0,
      violationCount: 0,
      violations: [],
      durationMs: Date.now() - startedAt,
    };
  } finally {
    if (timerId) clearTimeout(timerId);
    await context.close().catch(() => { });
    scheduleIdleClose();
  }
}
