#!/usr/bin/env node
// Fails the build when the single-file shell or the runtime catalogue payload
// exceed the agreed Phase 2 budget (see 02-CONTEXT.md D-03 and 02-RESEARCH.md).
import { readFileSync, existsSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const KB = 1024;
const LIMITS = [
  { file: 'dist/index.html', raw: 550 * KB, gzip: 150 * KB },
  { file: 'public/catalog-index.json', raw: 1.5 * 1024 * KB, gzip: 400 * KB },
];

let failed = false;
for (const { file, raw, gzip } of LIMITS) {
  const p = resolve(root, file);
  if (!existsSync(p)) {
    console.error(`check-budget: missing ${file}`);
    failed = true;
    continue;
  }
  const bytes = statSync(p).size;
  const gz = gzipSync(readFileSync(p)).length;
  const ok = bytes <= raw && gz <= gzip;
  const line = `${file}: ${(bytes / KB).toFixed(1)} kB (gzip ${(gz / KB).toFixed(1)} kB) — limit ${(raw / KB).toFixed(0)} kB (gzip ${(gzip / KB).toFixed(0)} kB)`;
  if (ok) console.log(`check-budget: ok ${line}`);
  else {
    console.error(`check-budget: OVER BUDGET ${line}`);
    failed = true;
  }
}
process.exit(failed ? 1 : 0);
