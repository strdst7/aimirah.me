#!/usr/bin/env node
// Fails the build when the HTML shell, its external assets or the runtime
// catalogue payload exceed the agreed budget.
//
// The page is audited on HTML payload size, so dist/index.html must stay tiny:
// the app bundle and stylesheet are content-hashed files under dist/assets/
// loaded by reference (module scripts defer by default), and the HTML keeps
// only the crawlable shell plus a small theme-init script.
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const KB = 1024;
const MAX_INLINE_SCRIPT = 2 * KB;

const fileLimits = [
  { file: 'dist/index.html', raw: 24 * KB, gzip: 6 * KB },
  { file: 'public/catalog-index.json', raw: 1.5 * 1024 * KB, gzip: 400 * KB },
];
const assetLimits = [
  { ext: '.js', label: 'dist/assets/*.js', raw: 450 * KB, gzip: 120 * KB },
  { ext: '.css', label: 'dist/assets/*.css', raw: 80 * KB, gzip: 16 * KB },
];

let failed = false;
const fail = (msg) => {
  console.error(msg);
  failed = true;
};

for (const { file, raw, gzip } of fileLimits) {
  const p = resolve(root, file);
  if (!existsSync(p)) {
    fail(`check-budget: missing ${file}`);
    continue;
  }
  const bytes = statSync(p).size;
  const gz = gzipSync(readFileSync(p)).length;
  const ok = bytes <= raw && gz <= gzip;
  const line = `${file}: ${(bytes / KB).toFixed(1)} kB (gzip ${(gz / KB).toFixed(1)} kB) — limit ${(raw / KB).toFixed(0)} kB (gzip ${(gzip / KB).toFixed(0)} kB)`;
  if (ok) console.log(`check-budget: ok ${line}`);
  else fail(`check-budget: OVER BUDGET ${line}`);
}

const assetsDir = resolve(root, 'dist/assets');
if (!existsSync(assetsDir)) {
  fail('check-budget: missing dist/assets (app bundle and stylesheet must be external files)');
} else {
  const files = readdirSync(assetsDir);
  for (const { ext, label, raw, gzip } of assetLimits) {
    const matching = files.filter((f) => f.endsWith(ext));
    if (matching.length === 0) {
      fail(`check-budget: no ${label} emitted`);
      continue;
    }
    let bytes = 0;
    let gz = 0;
    for (const f of matching) {
      const buf = readFileSync(resolve(assetsDir, f));
      bytes += buf.length;
      gz += gzipSync(buf).length;
    }
    const ok = bytes <= raw && gz <= gzip;
    const line = `${label}: ${(bytes / KB).toFixed(1)} kB (gzip ${(gz / KB).toFixed(1)} kB) — limit ${(raw / KB).toFixed(0)} kB (gzip ${(gzip / KB).toFixed(0)} kB)`;
    if (ok) console.log(`check-budget: ok ${line}`);
    else fail(`check-budget: OVER BUDGET ${line}`);
  }
}

const html = readFileSync(resolve(root, 'dist/index.html'), 'utf8');
const inlineScripts = [...html.matchAll(/<script\b(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/gi)];
const biggestInline = Math.max(0, ...inlineScripts.map((m) => m[1].length));
if (biggestInline > MAX_INLINE_SCRIPT) {
  fail(`check-budget: OVER BUDGET inline <script> in index.html is ${(biggestInline / KB).toFixed(1)} kB — limit ${(MAX_INLINE_SCRIPT / KB).toFixed(0)} kB`);
} else {
  console.log(`check-budget: ok largest inline <script> in index.html: ${(biggestInline / KB).toFixed(1)} kB — limit ${(MAX_INLINE_SCRIPT / KB).toFixed(0)} kB`);
}
const inlineStyles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)];
if (inlineStyles.length > 0) {
  fail(`check-budget: index.html inlines ${inlineStyles.length} <style> block(s); keep CSS in dist/assets/*.css`);
}

for (const m of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
  if (!existsSync(resolve(root, 'dist', m[1].replace(/^\//, '')))) {
    fail(`check-budget: index.html references missing asset ${m[1]}`);
  }
}

process.exit(failed ? 1 : 0);
