import { existsSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const distLib = resolve(__dirname, '../dist-lib');

const budgets = [
  { file: 'mosaic-ui.js', maxGzipKB: 65 },
  { file: 'button.js', maxGzipKB: 12 },
  { file: 'data-table.js', maxGzipKB: 16 },
  { file: 'agent.js', maxGzipKB: 18 },
  { file: 'styles.css', maxGzipKB: 25 },
];

let failed = false;

for (const { file, maxGzipKB } of budgets) {
  const fullPath = resolve(distLib, file);
  if (!existsSync(fullPath)) {
    console.error(`Missing library artifact: dist-lib/${file}`);
    failed = true;
    continue;
  }
  const buf = readFileSync(fullPath);
  const rawKB = (statSync(fullPath).size / 1024).toFixed(2);
  const gzipKB = Number((gzipSync(buf).length / 1024).toFixed(2));
  const ok = gzipKB <= maxGzipKB;
  if (!ok) failed = true;
  console.log(
    `${ok ? 'OK  ' : 'FAIL'} dist-lib/${file.padEnd(14)} raw=${rawKB} KB | gzip=${gzipKB} KB (budget <= ${maxGzipKB} KB)`,
  );
}

if (failed) {
  process.exit(1);
}
