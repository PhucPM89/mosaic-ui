import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const outHtml = resolve(rootDir, 'docs/workbench-offline.html');

const result = await esbuild.build({
  entryPoints: [resolve(rootDir, 'src/main.tsx')],
  bundle: true,
  minify: true,
  write: false,
  outdir: resolve(rootDir, 'docs'),
  format: 'iife',
  jsx: 'automatic',
  target: ['es2020'],
  loader: {
    '.css': 'css',
    '.svg': 'dataurl',
    '.png': 'dataurl',
  },
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});

const jsFile = result.outputFiles.find((f) => f.path.endsWith('.js'));
const cssFile = result.outputFiles.find((f) => f.path.endsWith('.css'));

if (!jsFile || !cssFile) {
  throw new Error('Expected both main.js and main.css outputs from esbuild.');
}

const safeCss = cssFile.text.replace(/<\/style/gi, '<\\/style');
const safeJs = jsFile.text.replace(/<\/script/gi, '<\\/script');

const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>mosaic-ui-react — Zero-Server Interactive Workbench (Offline)</title>
  <style>${safeCss}</style>
</head>
<body>
  <div id="root"></div>
  <script>${safeJs}</script>
</body>
</html>
`;

mkdirSync(dirname(outHtml), { recursive: true });
writeFileSync(outHtml, html, 'utf8');
console.log(`Built docs/workbench-offline.html (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB, zero-server file:// IIFE bundle)`);
