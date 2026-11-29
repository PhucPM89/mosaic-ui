import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const outDir = resolve(rootDir, 'docs/previews');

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

  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return undefined;
}

const registry = JSON.parse(readFileSync(resolve(rootDir, 'mosaic.registry.json'), 'utf8'));
const componentIds = registry.components.map((c) => c.id);
const recipeIds = ['recipe-operations', 'recipe-workspace', 'recipe-release', 'recipe-settings'];

const OPEN_OVERLAY_STEPS = {
  'dropdown-menu': async (page) => {
    await page.locator('[data-capture-stage] button').first().click();
    await page.waitForTimeout(180);
  },
  dialog: async (page) => {
    await page.locator('[data-capture-stage] button').first().click();
    await page.waitForTimeout(220);
  },
  'command-palette': async (page) => {
    await page.locator('[data-capture-stage] button').first().click();
    await page.waitForTimeout(220);
  },
  select: async (page) => {
    await page.locator('[data-capture-stage] button[aria-haspopup="listbox"]').first().click();
    await page.waitForTimeout(180);
  },
  'date-picker': async (page) => {
    await page.locator('[data-capture-stage] button[aria-haspopup="dialog"]').first().click();
    await page.waitForTimeout(200);
  },
  combobox: async (page) => {
    await page.locator('[data-capture-stage] input[role="combobox"]').first().click();
    await page.waitForTimeout(180);
  },
};

mkdirSync(outDir, { recursive: true });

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

try {
  const context = await browser.newContext({
    viewport: { width: 1024, height: 760 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  for (const id of [...componentIds, ...recipeIds]) {
    const isRecipe = id.startsWith('recipe-');
    await page.setViewportSize(
      isRecipe ? { width: 1080, height: 820 } : { width: 960, height: 640 },
    );
    await page.goto(`${baseUrl}/?capture=${encodeURIComponent(id)}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-capture-stage]');
    await page.waitForTimeout(150);

    const openOverlay = OPEN_OVERLAY_STEPS[id];
    const targetPath = resolve(outDir, `${id}.png`);

    if (openOverlay) {
      await openOverlay(page);
      if (id === 'dialog' || id === 'command-palette') {
        await page.screenshot({ path: targetPath });
      } else {
        await page.screenshot({ path: targetPath, clip: { x: 0, y: 0, width: 960, height: 480 } });
      }
    } else {
      const stage = page.locator('[data-capture-stage]');
      await stage.screenshot({ path: targetPath });
    }
    console.log(`Captured docs/previews/${id}.png`);
  }

  await context.close();
} finally {
  await browser.close();
  await viteServer.close();
}
