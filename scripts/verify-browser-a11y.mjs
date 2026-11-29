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

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  for (const captureId of ['button', 'data-table', 'productivity-ai', 'extra-inputs']) {
    await page.goto(`${baseUrl}/?capture=${captureId}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-capture-stage]');
    await page.addScriptTag({ content: axeSource });

    const lightReport = await page.evaluate(async () => {
      const stage = document.querySelector('[data-capture-stage]');
      // @ts-expect-error axe injected globally
      return window.axe.run(stage, { runOnly: ['wcag2a', 'wcag2aa'] });
    });

    if (lightReport.violations.length > 0) {
      failures.push(
        `[light:${captureId}] ${lightReport.violations
          .map((v) => `${v.id} (${v.nodes.length}): ${v.help}`)
          .join('; ')}`,
      );
    }

    // Switch stage to dark surface and run full real-browser contrast check
    await page.evaluate(() => {
      const stage = document.querySelector('[data-capture-stage]');
      stage?.setAttribute('data-surface', 'dark');
    });
    await page.waitForTimeout(80);

    const darkReport = await page.evaluate(async () => {
      const stage = document.querySelector('[data-capture-stage]');
      // @ts-expect-error axe injected globally
      return window.axe.run(stage, { runOnly: ['wcag2a', 'wcag2aa'] });
    });

    if (darkReport.violations.length > 0) {
      failures.push(
        `[dark:${captureId}] ${darkReport.violations
          .map((v) => `${v.id} (${v.nodes.length}): ${v.help}`)
          .join('; ')}`,
      );
    }

    console.log(
      `Browser WCAG AA + color-contrast OK (${captureId}): light=${lightReport.violations.length} violations, dark=${darkReport.violations.length} violations`,
    );
  }

  // Mobile 375px Portal Dialog viewport bounds check
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${baseUrl}/?capture=dialog`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-capture-stage] button');
  await page.locator('[data-capture-stage] button').first().click();
  await page.waitForSelector('[role="dialog"]');
  const box = await page.locator('[role="dialog"]').boundingBox();
  if (!box || box.x < -1 || box.x + box.width > 377) {
    failures.push(`[mobile-dialog] Dialog overflowed 375px viewport: ${JSON.stringify(box)}`);
  } else {
    console.log(`Mobile 375px Dialog bounds OK: x=${Math.round(box.x)}, width=${Math.round(box.width)}`);
  }

  await page.close();
} finally {
  await browser.close();
  await viteServer.close();
}

if (failures.length > 0) {
  console.error('Browser A11y / Contrast gate FAILED:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log('Real-browser WCAG AA contrast + mobile viewport gate PASSED.');
