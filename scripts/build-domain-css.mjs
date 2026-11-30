import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const distLib = resolve(rootDir, 'dist-lib');
const uiStylesDir = resolve(rootDir, 'src/components/ui/styles');

const tokensCss = readFileSync(resolve(rootDir, 'src/styles/tokens.css'), 'utf8');
const baseCss = readFileSync(resolve(uiStylesDir, 'base.css'), 'utf8');

const layoutCss = readFileSync(resolve(uiStylesDir, 'layout.css'), 'utf8');
const productivityCss = readFileSync(resolve(uiStylesDir, 'productivity.css'), 'utf8');
const actionsCss = readFileSync(resolve(uiStylesDir, 'actions.css'), 'utf8');
const inputsCss = readFileSync(resolve(uiStylesDir, 'inputs.css'), 'utf8');
const navigationCss = readFileSync(resolve(uiStylesDir, 'navigation.css'), 'utf8');
const overlaysCss = readFileSync(resolve(uiStylesDir, 'overlays.css'), 'utf8');
const feedbackCss = readFileSync(resolve(uiStylesDir, 'feedback.css'), 'utf8');
const dataCss = readFileSync(resolve(uiStylesDir, 'data.css'), 'utf8');

const DOMAIN_BUNDLES = {
  'tokens.css': [tokensCss],
  'actions.css': [tokensCss, baseCss, actionsCss],
  'inputs.css': [tokensCss, baseCss, inputsCss],
  'navigation.css': [tokensCss, baseCss, navigationCss],
  'overlays.css': [tokensCss, baseCss, overlaysCss],
  'feedback.css': [tokensCss, baseCss, feedbackCss],
  'data.css': [tokensCss, baseCss, dataCss],
  'agent.css': [tokensCss, baseCss, actionsCss, feedbackCss, dataCss, layoutCss, productivityCss],
  'layout.css': [tokensCss, baseCss, layoutCss],
  'protocol.css': [
    tokensCss,
    baseCss,
    actionsCss,
    inputsCss,
    navigationCss,
    feedbackCss,
    dataCss,
    layoutCss,
    productivityCss,
  ],
};

if (!existsSync(distLib)) mkdirSync(distLib, { recursive: true });

for (const [filename, parts] of Object.entries(DOMAIN_BUNDLES)) {
  const combined = parts.join('\n');
  const minified = esbuild.transformSync(combined, {
    loader: 'css',
    minify: true,
  });
  writeFileSync(resolve(distLib, filename), minified.code, 'utf8');
}

console.log(`Built ${Object.keys(DOMAIN_BUNDLES).length} standalone modular CSS entrypoints in dist-lib/.`);
