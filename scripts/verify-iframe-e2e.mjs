import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

function resolveChromiumExecutable() {
  if (process.env.MOSAIC_CHROMIUM_PATH && existsSync(process.env.MOSAIC_CHROMIUM_PATH)) {
    return process.env.MOSAIC_CHROMIUM_PATH;
  }
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ];
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return undefined;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

const CHILD_HTML = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <link rel="stylesheet" href="/dist-lib/styles.css" />
</head>
<body style="margin:0;padding:12px;">
  <div id="root"></div>
  <script type="module" src="/child-bundle.js"></script>
</body>
</html>`;

const CHILD_ENTRY_CODE = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { McpAppHost } from '${resolve(rootDir, 'dist-lib/protocol.js').replace(/\\/g, '/')}';

const root = createRoot(document.getElementById('root'));
root.render(React.createElement(McpAppHost, {
  initialNode: {
    type: 'Stack',
    state: { agreed: false, status: 'Booted' },
    children: [
      { id: 'hdr', type: 'Heading', text: 'Initial View' },
      { type: 'Tag', props: { label: { $bind: '/status' } } },
      { type: 'Checkbox', bind: '/agreed', props: { name: 'agreed', label: 'Accept Sandbox Policy' } },
      { type: 'Button', text: 'Confirm', disabledWhen: { op: 'not', path: '/agreed' }, action: { name: 'confirm_ok' } }
    ]
  }
}));
`;

const HOST_HTML = `<!doctype html>
<html>
<head><meta charset="utf-8" /><title>MCP Apps SEP-1865 Sandbox Host</title></head>
<body>
  <h1>Real Sandbox Host</h1>
  <iframe id="view" sandbox="allow-scripts" src="/child.html" style="width:600px;height:360px;border:1px solid #ccc;"></iframe>
  <script>
    window.__hostLog = [];
    const iframe = document.getElementById('view');
    window.addEventListener('message', (ev) => {
      if (ev.source !== iframe.contentWindow) return;
      window.__hostLog.push(ev.data);
      // Respond to SEP-1865 View-initiated ui/initialize request
      if (ev.data && ev.data.jsonrpc === '2.0' && ev.data.method === 'ui/initialize') {
        iframe.contentWindow.postMessage({
          jsonrpc: '2.0',
          id: ev.data.id,
          result: {
            protocolVersion: '2025-11-21',
            hostInfo: { name: 'e2e-sandbox-host', version: '1.0.0' },
            hostContext: { theme: 'dark', dir: 'ltr' }
          }
        }, '*');
      }
    });
    window.__sendToChild = (msg) => iframe.contentWindow.postMessage(msg, '*');
  </script>
</body>
</html>`;

async function buildChildBundle() {
  const { build } = await import('vite');
  const virtualId = '\0mosaic-iframe-child-entry.js';
  const res = await build({
    configFile: false,
    root: rootDir,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'mosaic-iframe-virtual-entry',
        resolveId(id) {
          if (id === 'mosaic-iframe-child-entry') return virtualId;
          return null;
        },
        load(id) {
          if (id === virtualId) return CHILD_ENTRY_CODE;
          return null;
        },
      },
    ],
    build: {
      write: false,
      minify: false,
      rollupOptions: {
        input: 'mosaic-iframe-child-entry',
        output: { format: 'es', entryFileNames: 'child-bundle.js' },
      },
    },
  });
  const output = Array.isArray(res) ? res[0].output[0] : res.output[0];
  return output.code;
}

async function run() {
  if (!existsSync(resolve(rootDir, 'dist-lib/protocol.js'))) {
    throw new Error('dist-lib/protocol.js not found. Run `npm run build:lib` first.');
  }

  const childBundleCode = await buildChildBundle();
  const server = createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    const cors = { 'Access-Control-Allow-Origin': '*' };
    if (urlPath === '/' || urlPath === '/host.html') {
      res.writeHead(200, { ...cors, 'Content-Type': 'text/html; charset=utf-8' });
      res.end(HOST_HTML);
      return;
    }
    if (urlPath === '/child.html') {
      res.writeHead(200, { ...cors, 'Content-Type': 'text/html; charset=utf-8' });
      res.end(CHILD_HTML);
      return;
    }
    if (urlPath === '/child-bundle.js') {
      res.writeHead(200, { ...cors, 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(childBundleCode);
      return;
    }
    if (urlPath.startsWith('/dist-lib/')) {
      const abs = resolve(rootDir, urlPath.slice(1));
      if (existsSync(abs)) {
        res.writeHead(200, { ...cors, 'Content-Type': MIME[extname(abs)] || 'application/octet-stream' });
        res.end(readFileSync(abs));
        return;
      }
    }
    res.writeHead(404);
    res.end('Not found');
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({ executablePath, headless: true });

  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto(`${baseUrl}/host.html`, { waitUntil: 'networkidle' });

    const frame = page.frameLocator('#view');
    await frame.getByText('Initial View').waitFor({ timeout: 10000 });

    // 1. Verify SEP-1865 handshake completed inside opaque "null" origin sandbox iframe
    await page.waitForFunction(
      () =>
        window.__hostLog.some((m) => m?.method === 'ui/initialize') &&
        window.__hostLog.some((m) => m?.method === 'ui/notifications/initialized') &&
        window.__hostLog.some((m) => m?.method === 'ui/notifications/size-changed'),
      null,
      { timeout: 10000 },
    );

    // Verify Host theme applied inside sandboxed iframe
    const surface = await frame.locator('[data-mosaic-mcp-host="true"]').getAttribute('data-surface');
    if (surface !== 'dark') throw new Error(`Expected dark surface from SEP-1865 hostContext, got ${surface}`);

    // 2. User ticks checkbox inside sandboxed iframe -> Confirm button enables
    const checkbox = frame.getByRole('checkbox', { name: 'Accept Sandbox Policy' });
    await checkbox.click();
    const confirmBtn = frame.getByRole('button', { name: 'Confirm' });
    if (await confirmBtn.isDisabled()) throw new Error('Expected Confirm button enabled after checkbox click');

    // 3. Host sends unrelated mosaic:patch -> Heading updates, checkbox MUST STAY CHECKED
    await page.evaluate(() => {
      window.__sendToChild({
        type: 'mosaic:patch',
        ops: [{ op: 'replace', path: '@id/hdr/text', value: 'Patched Live In Sandbox' }],
      });
    });
    await frame.getByText('Patched Live In Sandbox').waitFor({ timeout: 5000 });
    if (!(await checkbox.isChecked())) {
      throw new Error('BUG: Unrelated mosaic:patch clobbered user checkbox state inside sandboxed iframe!');
    }

    // 4. Host sends AG-UI STATE_DELTA (test + replace) -> Tag updates
    await page.evaluate(() => {
      window.__sendToChild({
        type: 'STATE_DELTA',
        delta: [
          { op: 'test', path: '/status', value: 'Booted' },
          { op: 'replace', path: '/status', value: 'DeltaSynced' },
        ],
      });
    });
    await frame.getByText('DeltaSynced').waitFor({ timeout: 5000 });

    // 5. Clicking Confirm dispatches BOTH mosaic:action AND SEP-1865 ui/message to Host
    await confirmBtn.click();
    await page.waitForFunction(
      () =>
        window.__hostLog.some((m) => m?.type === 'mosaic:action' && m?.detail?.action === 'confirm_ok') &&
        window.__hostLog.some((m) => m?.jsonrpc === '2.0' && m?.method === 'ui/message'),
      null,
      { timeout: 5000 },
    );

    if (pageErrors.length > 0) {
      throw new Error(`Unexpected runtime page errors: ${pageErrors.join(' | ')}`);
    }

    console.log(
      'Real Sandboxed Iframe E2E (<iframe sandbox="allow-scripts"> opaque origin, SEP-1865 handshake + ResizeObserver + patch state preservation + AG-UI delta) PASSED.',
    );
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error('Iframe E2E failed:', err);
  process.exit(1);
});
