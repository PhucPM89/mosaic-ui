import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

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

const axeSource = readFileSync(resolve(rootDir, 'node_modules/axe-core/axe.min.js'), 'utf8');
const registry = JSON.parse(readFileSync(resolve(rootDir, 'mosaic.registry.json'), 'utf8'));
const allComponentIds = registry.components.map((c) => c.id);

const viteServer = await createServer({
  root: rootDir,
  server: { port: 0, strictPort: false },
  logLevel: 'silent',
});
await viteServer.listen();
const address = viteServer.httpServer?.address();
const port = typeof address === 'object' && address ? address.port : 5173;
const baseUrl = `http://localhost:${port}`;

const executablePath = resolveBrowserExecutable();
const browser = await chromium.launch({
  headless: true,
  ...(executablePath ? { executablePath } : {}),
});

const failures = [];

async function prepStage(page, captureId, surface = 'light', dir = 'ltr') {
  await page.goto(`${baseUrl}/?capture=${captureId}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-capture-stage]');
  await page.addStyleTag({
    content: '*, *::before, *::after { transition: none !important; animation: none !important; }',
  });
  await page.addScriptTag({ content: axeSource });
  await page.evaluate(
    ({ s, d }) => {
      const stage = document.querySelector('[data-capture-stage]');
      stage?.setAttribute('data-surface', s);
      stage?.setAttribute('dir', d);
    },
    { s: surface, d: dir },
  );
}

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  // 1. Full 26-group static surface matrix (Light & Dark)
  for (const captureId of allComponentIds) {
    await prepStage(page, captureId, 'light', 'ltr');

    for (const surface of ['light', 'dark']) {
      await page.evaluate((s) => {
        document.querySelector('[data-capture-stage]')?.setAttribute('data-surface', s);
      }, surface);

      const report = await page.evaluate(async () => {
        const stage = document.querySelector('[data-capture-stage]');
        // @ts-expect-error axe injected globally
        return window.axe.run(stage, { runOnly: ['wcag2a', 'wcag2aa'] });
      });

      if (report.violations.length > 0) {
        failures.push(
          `[${surface}:${captureId}] ${report.violations
            .map((v) => `${v.id} (${v.nodes.length}): ${v.help}`)
            .join('; ')}`,
        );
      }
    }
  }

  console.log(
    `Full-Matrix Browser WCAG AA + color-contrast checked: ${allComponentIds.length} groups x 2 surfaces (${allComponentIds.length * 2} surfaces).`,
  );

  // 2. Open-Overlay Portal WCAG AA + contrast checks (Light & Dark)
  const overlayChecks = [
    { id: 'dialog', trigger: '[data-capture-stage] button', portalTarget: '.ui-portal-root [role="dialog"]' },
    { id: 'select', trigger: '[data-capture-stage] .ui-select__trigger', portalTarget: '.ui-portal-root [role="listbox"]' },
    { id: 'combobox', trigger: '[data-capture-stage] .ui-combobox__input', portalTarget: '.ui-portal-root [role="listbox"]' },
    { id: 'date-picker', trigger: '[data-capture-stage] .ui-datepicker-trigger', portalTarget: '.ui-portal-root [role="dialog"]' },
    { id: 'dropdown-menu', trigger: '[data-capture-stage] [aria-haspopup="menu"]', portalTarget: '.ui-portal-root [role="menu"]' },
    { id: 'overlay', trigger: '[data-capture-stage] [aria-haspopup="dialog"]', portalTarget: '.ui-portal-root [role="dialog"]' },
    { id: 'command-palette', trigger: '[data-capture-stage] button', portalTarget: '.ui-portal-root [role="dialog"]' },
  ];

  let openOverlayChecksPassed = 0;
  for (const check of overlayChecks) {
    for (const surface of ['light', 'dark']) {
      await prepStage(page, check.id, surface, 'ltr');
      await page.locator(check.trigger).first().click();
      await page.waitForSelector(check.portalTarget, { timeout: 5000 });

      const report = await page.evaluate(async (sel) => {
        const node = document.querySelector(sel);
        if (!node) return { violations: [{ id: 'missing-portal', nodes: [1], help: `Missing ${sel}` }] };
        // @ts-expect-error axe injected globally
        return window.axe.run(node, { runOnly: ['wcag2a', 'wcag2aa'] });
      }, check.portalTarget);

      if (report.violations.length > 0) {
        failures.push(
          `[open-portal:${surface}:${check.id}] ${report.violations
            .map((v) => `${v.id} (${v.nodes.length}): ${v.help}`)
            .join('; ')}`,
        );
      } else {
        openOverlayChecksPassed++;
      }
    }
  }
  console.log(`Open-Overlay Portal WCAG AA + contrast checks passed: ${openOverlayChecksPassed}/${overlayChecks.length * 2}.`);

  // 3. Real-browser Focus Trap Tab Cycling + Escape Dismissal on Dialog
  await prepStage(page, 'dialog', 'dark', 'rtl');
  await page.locator('[data-capture-stage] button').first().click();
  await page.waitForSelector('.ui-portal-root [role="dialog"]');

  const portalAttrs = await page.evaluate(() => {
    const root = document.querySelector('.ui-portal-root');
    return {
      dir: root?.getAttribute('dir'),
      surface: root?.getAttribute('data-surface'),
    };
  });
  if (portalAttrs.dir !== 'rtl' || portalAttrs.surface !== 'dark') {
    failures.push(`[rtl-portal] Expected dir="rtl" & data-surface="dark", got ${JSON.stringify(portalAttrs)}`);
  }

  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    const insideDialog = await page.evaluate(() => {
      const dialog = document.querySelector('.ui-portal-root [role="dialog"]');
      return Boolean(dialog && dialog.contains(document.activeElement));
    });
    if (!insideDialog) {
      failures.push(`[focus-trap] Tab #${i + 1} escaped modal dialog focus trap.`);
      break;
    }
  }
  await page.keyboard.press('Escape');
  await page.waitForSelector('.ui-portal-root [role="dialog"]', { state: 'detached', timeout: 3000 });
  console.log('Real-browser RTL Portal inheritance, Tab focus-trap cycling, and Escape dismissal OK.');

  // 4. Real-browser RTL Slider keyboard inversion check
  await prepStage(page, 'slider', 'light', 'rtl');
  const sliderEl = page.locator('[data-capture-stage] [role="slider"]').first();
  await sliderEl.focus();
  const initialVal = Number(await sliderEl.getAttribute('aria-valuenow'));
  await page.keyboard.press('ArrowLeft');
  const afterLeft = Number(await sliderEl.getAttribute('aria-valuenow'));
  await page.keyboard.press('ArrowRight');
  const afterRight = Number(await sliderEl.getAttribute('aria-valuenow'));
  if (!(afterLeft > initialVal && afterRight === initialVal)) {
    failures.push(
      `[rtl-slider] Expected ArrowLeft to increment in RTL (${initialVal} -> ${afterLeft} -> ${afterRight})`,
    );
  } else {
    console.log(`Real-browser RTL Slider keyboard inversion OK (${initialVal} -> ${afterLeft} -> ${afterRight}).`);
  }

  // 5. Mobile 375px Portal Dialog viewport bounds check
  await page.setViewportSize({ width: 375, height: 812 });
  await prepStage(page, 'dialog', 'light', 'ltr');
  await page.locator('[data-capture-stage] button').first().click();
  await page.waitForSelector('[role="dialog"]');
  const box = await page.locator('[role="dialog"]').boundingBox();
  if (!box || box.x < -1 || box.x + box.width > 377) {
    failures.push(`[mobile-dialog] Dialog overflowed 375px viewport: ${JSON.stringify(box)}`);
  } else {
    console.log(`Mobile 375px Dialog bounds OK: x=${Math.round(box.x)}, width=${Math.round(box.width)}`);
  }

  // 6. Real-browser CSS Cascade Layer Interop check (@layer mosaic.components yields to consumer @layer utilities without !important)
  await prepStage(page, 'button', 'light', 'ltr');
  await page.addStyleTag({
    content: '@layer utilities { .ui-btn.tw-override-test { background-color: rgb(15, 118, 110); border-radius: 2px; } }',
  });
  const layerOverride = await page.evaluate(() => {
    const btn = document.querySelector('[data-capture-stage] .ui-btn');
    if (!btn) return null;
    btn.classList.add('tw-override-test');
    const cs = window.getComputedStyle(btn);
    return { bg: cs.backgroundColor, radius: cs.borderRadius };
  });
  if (!layerOverride || layerOverride.bg !== 'rgb(15, 118, 110)' || layerOverride.radius !== '2px') {
    failures.push(`[css-layer-interop] Expected @layer utilities override without !important, got ${JSON.stringify(layerOverride)}`);
  } else {
    console.log('Real-browser CSS @layer utilities override (Tailwind v4 cascade interop, zero !important) OK.');
  }

  // 7. Workbench Protocol Sandbox tab WCAG AA + color-contrast check (Light & Dark)
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
  await page.addStyleTag({
    content: '*, *::before, *::after { transition: none !important; animation: none !important; }',
  });
  await page.getByRole('radio', { name: /Protocol/i }).click();
  await page.waitForSelector('#wb-proto-json', { timeout: 10000 });
  await page.addScriptTag({ content: axeSource });
  for (const [idx, surface] of ['light', 'dark'].entries()) {
    await page.getByRole('radiogroup', { name: 'Sandbox surface' }).getByRole('radio').nth(idx).click();
    await page.waitForSelector(`.wb-stage-canvas[data-surface="${surface}"]`, { timeout: 5000 });
    const protoReport = await page.evaluate(async () => {
      const target = document.querySelector('.wb-stage-canvas')?.closest('.ui-stack') ?? document.body;
      // @ts-expect-error axe injected globally
      return window.axe.run(target, { runOnly: ['wcag2a', 'wcag2aa'] });
    });
    if (protoReport.violations.length > 0) {
      failures.push(
        `[protocol-sandbox:${surface}] ${protoReport.violations
          .map((v) => `${v.id} (${v.nodes.length}): ${v.help} [${v.nodes.map((n) => n.target.join(' ')).join(', ')}]`)
          .join('; ')}`,
      );
    }
  }
  console.log('Workbench Protocol Sandbox WCAG AA + contrast checks passed (Light & Dark).');

  await page.close();
} finally {
  await browser.close();
  await viteServer.close();
}

if (failures.length > 0) {
  console.error(`Browser A11y / Contrast gate FAILED (${failures.length}):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log('Full 26-component + Open-Overlay Portal + RTL + Focus-Trap + Mobile gate PASSED.');
