import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const distLib = resolve(__dirname, '../dist-lib');

/**
 * Recursively collects an ESM entry and ALL of its local transitive module imports
 * so Rollup code-splitting / preserveModules can never mask real bundle weight.
 */
function collectTransitiveJs(entryAbs, visited = new Set()) {
  const norm = resolve(entryAbs);
  if (visited.has(norm) || !existsSync(norm)) return visited;
  visited.add(norm);

  const src = readFileSync(norm, 'utf8');
  const importRe = /(?:from|import)\s*['"](\.[^'"]+\.js)['"]/g;
  let m;
  while ((m = importRe.exec(src)) !== null) {
    const dep = resolve(dirname(norm), m[1]);
    collectTransitiveJs(dep, visited);
  }
  return visited;
}

const budgets = [
  { file: 'mosaic-ui.js', maxGzipKB: 84 },
  { file: 'button.js', maxGzipKB: 6 },
  { file: 'data-table.js', maxGzipKB: 16 },
  { file: 'agent.js', maxGzipKB: 12 },
  { file: 'primitives.js', maxGzipKB: 10 },
  { file: 'protocol-engine.js', maxGzipKB: 16 },
  { file: 'protocol-core.js', maxGzipKB: 26 },
  { file: 'protocol-host.js', maxGzipKB: 26 },
  { file: 'protocol.js', maxGzipKB: 59 },
  { file: 'components/ui/Form.js', maxGzipKB: 6 },
  { file: 'styles.css', maxGzipKB: 25, singleFile: true },
  { file: 'actions.css', maxGzipKB: 4.5, singleFile: true },
  { file: 'layout.css', maxGzipKB: 3.0, singleFile: true },
  { file: 'agent.css', maxGzipKB: 6.5, singleFile: true },
  { file: 'protocol.css', maxGzipKB: 12, singleFile: true },
];

let failed = false;

for (const { file, maxGzipKB, singleFile } of budgets) {
  const fullPath = resolve(distLib, file);
  if (!existsSync(fullPath)) {
    console.error(`Missing library artifact: dist-lib/${file}`);
    failed = true;
    continue;
  }

  let rawBytes = 0;
  let gzipBytes = 0;
  let moduleCount = 1;

  if (singleFile) {
    const buf = readFileSync(fullPath);
    rawBytes = statSync(fullPath).size;
    gzipBytes = gzipSync(buf).length;
  } else {
    const files = [...collectTransitiveJs(fullPath)];
    moduleCount = files.length;
    const combined = Buffer.concat(files.map((f) => readFileSync(f)));
    rawBytes = combined.length;
    gzipBytes = gzipSync(combined).length;
  }

  const rawKB = (rawBytes / 1024).toFixed(2);
  const gzipKB = Number((gzipBytes / 1024).toFixed(2));
  const ok = gzipKB <= maxGzipKB;
  if (!ok) failed = true;
  console.log(
    `${ok ? 'OK  ' : 'FAIL'} dist-lib/${file.padEnd(22)} modules=${String(moduleCount).padStart(2)} | raw=${rawKB.padStart(6)} KB | transitive-gzip=${String(gzipKB).padStart(5)} KB (budget <= ${maxGzipKB} KB)`,
  );
}

if (failed) {
  process.exit(1);
}
