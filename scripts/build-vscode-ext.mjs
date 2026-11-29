import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const extRoot = resolve(rootDir, 'tools/vscode-mosaic');

mkdirSync(resolve(extRoot, 'dist'), { recursive: true });
mkdirSync(resolve(extRoot, 'media'), { recursive: true });

await esbuild.build({
  entryPoints: [resolve(extRoot, 'src/extension.ts')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: ['node18'],
  external: ['vscode'],
  outfile: resolve(extRoot, 'dist/extension.js'),
  minify: true,
});

await esbuild.build({
  entryPoints: [resolve(extRoot, 'src/vendor-entry.ts')],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: ['es2020'],
  outfile: resolve(extRoot, 'media/vendor.js'),
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  minify: true,
});

console.log('Built tools/vscode-mosaic/dist/extension.js and media/vendor.js');
