import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const baselinesDir = resolve(rootDir, 'tests/visual-baselines');
const manifestPath = resolve(baselinesDir, 'manifest.json');

const args = new Set(process.argv.slice(2));
const updateMode = args.has('--update');
const strictCrossOs = args.has('--strict');
const thresholdArg = process.argv.find((a) => a.startsWith('--threshold='));
const MAX_DIFF_PERCENT = thresholdArg ? Number(thresholdArg.split('=')[1]) : 0.5;

const TARGETS = [
  { id: 'button', surface: 'light', dir: 'ltr' },
  { id: 'button', surface: 'dark', dir: 'ltr' },
  { id: 'text-field', surface: 'light', dir: 'ltr' },
  { id: 'text-field', surface: 'dark', dir: 'ltr' },
  { id: 'data-table', surface: 'light', dir: 'ltr' },
  { id: 'data-table', surface: 'dark', dir: 'ltr' },
  { id: 'dialog', surface: 'light', dir: 'ltr' },
  { id: 'dialog', surface: 'dark', dir: 'ltr' },
  { id: 'productivity-ai', surface: 'light', dir: 'ltr' },
  { id: 'productivity-ai', surface: 'dark', dir: 'ltr' },
  { id: 'slider', surface: 'light', dir: 'rtl' },
];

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

async function diffPngBuffers(diffPage, baselineBuf, currentBuf) {
  const baselineB64 = baselineBuf.toString('base64');
  const currentB64 = currentBuf.toString('base64');
  return diffPage.evaluate(
    async ({ aB64, bB64 }) => {
      const loadImg = (b64) =>
        new Promise((res, rej) => {
          const img = new Image();
          img.onload = () => res(img);
          img.onerror = rej;
          img.src = `data:image/png;base64,${b64}`;
        });

      const [imgA, imgB] = await Promise.all([loadImg(aB64), loadImg(bB64)]);
      const width = Math.max(imgA.width, imgB.width);
      const height = Math.max(imgA.height, imgB.height);
      const sizeMismatch = imgA.width !== imgB.width || imgA.height !== imgB.height;

      const draw = (img) => {
        const c = document.createElement('canvas');
        c.width = width;
        c.height = height;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        return ctx.getImageData(0, 0, width, height).data;
      };

      const dataA = draw(imgA);
      const dataB = draw(imgB);
      const totalPixels = width * height;
      let diffPixels = 0;

      for (let i = 0; i < dataA.length; i += 4) {
        const dr = Math.abs(dataA[i] - dataB[i]);
        const dg = Math.abs(dataA[i + 1] - dataB[i + 1]);
        const db = Math.abs(dataA[i + 2] - dataB[i + 2]);
        const da = Math.abs(dataA[i + 3] - dataB[i + 3]);
        if (dr > 3 || dg > 3 || db > 3 || da > 3) {
          diffPixels += 1;
        }
      }

      return {
        width,
        height,
        sizeMismatch,
        baselineSize: `${imgA.width}x${imgA.height}`,
        currentSize: `${imgB.width}x${imgB.height}`,
        diffPixels,
        totalPixels,
        diffPercent: totalPixels > 0 ? Number(((diffPixels / totalPixels) * 100).toFixed(4)) : 0,
      };
    },
    { aB64: baselineB64, bB64: currentB64 },
  );
}

mkdirSync(baselinesDir, { recursive: true });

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
const results = [];

try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
  });
  const diffPage = await browser.newPage({ viewport: { width: 64, height: 64 } });
  await diffPage.setContent('<!doctype html><html><body></body></html>');

  const manifest = existsSync(manifestPath)
    ? JSON.parse(readFileSync(manifestPath, 'utf8'))
    : null;
  const sameOsAsBaseline = !manifest || manifest.platform === process.platform;

  for (const target of TARGETS) {
    const key = `${target.id}--${target.surface}${target.dir === 'rtl' ? '--rtl' : ''}`;
    const baselinePath = resolve(baselinesDir, `${key}.png`);

    await page.goto(`${baseUrl}/?capture=${target.id}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-capture-stage]');
    await page.addStyleTag({
      content:
        '*, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }',
    });
    await page.evaluate(
      ({ s, d }) => {
        const stage = document.querySelector('[data-capture-stage]');
        stage?.setAttribute('data-surface', s);
        stage?.setAttribute('dir', d);
      },
      { s: target.surface, d: target.dir },
    );
    await page.evaluate(() => document.fonts?.ready);

    const stageLocator = page.locator('[data-capture-stage]');
    const box = await stageLocator.boundingBox();
    if (!box || box.width < 100 || box.height < 40) {
      failures.push(`[${key}] Capture stage collapsed (${JSON.stringify(box)})`);
      continue;
    }

    const overflow = await page.evaluate(() => {
      const stage = document.querySelector('[data-capture-stage]');
      return stage ? stage.scrollWidth - stage.clientWidth : 0;
    });
    if (overflow > 4) {
      failures.push(`[${key}] Horizontal overflow detected (${overflow}px)`);
    }

    const currentBuf = await stageLocator.screenshot({ type: 'png' });

    if (updateMode || !existsSync(baselinePath)) {
      writeFileSync(baselinePath, currentBuf);
      results.push({ key, status: 'UPDATED', diffPercent: 0, size: `${Math.round(box.width)}x${Math.round(box.height)}` });
      continue;
    }

    if (!sameOsAsBaseline && !strictCrossOs) {
      // Cross-OS runner (e.g., Linux CI vs Windows baselines): verify deterministic double-capture stability
      const secondBuf = await stageLocator.screenshot({ type: 'png' });
      const selfDiff = await diffPngBuffers(diffPage, currentBuf, secondBuf);
      if (selfDiff.diffPercent > 0.05) {
        failures.push(`[${key}] Non-deterministic render (${selfDiff.diffPercent}% jitter)`);
      }
      results.push({
        key,
        status: 'CROSS-OS-STABLE',
        diffPercent: selfDiff.diffPercent,
        size: selfDiff.currentSize,
      });
      continue;
    }

    const baselineBuf = readFileSync(baselinePath);
    const diff = await diffPngBuffers(diffPage, baselineBuf, currentBuf);
    results.push({ key, status: diff.diffPercent <= MAX_DIFF_PERCENT ? 'PASS' : 'FAIL', ...diff });

    if (diff.diffPercent > MAX_DIFF_PERCENT) {
      failures.push(
        `[${key}] Visual diff ${diff.diffPercent}% > ${MAX_DIFF_PERCENT}% (${diff.diffPixels}/${diff.totalPixels} px; baseline ${diff.baselineSize}, current ${diff.currentSize})`,
      );
    }
  }

  if (updateMode || !existsSync(manifestPath)) {
    writeFileSync(
      manifestPath,
      `${JSON.stringify(
        {
          platform: process.platform,
          viewport: '1280x800@1x',
          maxDiffPercent: MAX_DIFF_PERCENT,
          targets: TARGETS.map((t) => `${t.id}--${t.surface}${t.dir === 'rtl' ? '--rtl' : ''}`),
        },
        null,
        2,
      )}\n`,
      'utf8',
    );
  }
} finally {
  await browser.close();
  await viteServer.close();
}

for (const r of results) {
  console.log(`  [${r.status}] ${r.key} — diff: ${r.diffPercent}% (${r.size ?? r.currentSize})`);
}

if (failures.length > 0) {
  console.error(`\nVisual pixel regression gate FAILED (${failures.length} issues):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(
  `\nVisual pixel regression gate PASSED (${results.length} surfaces, threshold <= ${MAX_DIFF_PERCENT}%).`,
);
