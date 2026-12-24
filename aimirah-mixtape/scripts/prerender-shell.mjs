#!/usr/bin/env node
// Writes the crawlable page shell into index.html between the
// <!-- shell:start --> / <!-- shell:end --> markers inside <div id="root">.
//
// The app bundle is a client-rendered external script, so without this the raw
// HTML would have no text for search engines or no-JS readers. The shell is plain semantic HTML
// built from the same data the app uses; React's createRoot() replaces it on mount.
// Run via `npm run prebuild` (or `node scripts/prerender-shell.mjs`).

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const meta = JSON.parse(readFileSync(resolve(root, 'src/data/catalog-meta.json'), 'utf8'));
const research = JSON.parse(readFileSync(resolve(root, 'src/data/researchSide.json'), 'utf8'));
const thirty = JSON.parse(readFileSync(resolve(root, 'src/data/thirtyAgents.json'), 'utf8'));

const counts = meta.counts;
const n = (v) => Number(v).toLocaleString('en-US');
const total = n(counts.total);
const verdict = {};
for (const item of thirty.items) verdict[item.verdictKind] = (verdict[item.verdictKind] ?? 0) + 1;
const [major, minor] = meta.upstream.split('/');

export const HEADLINE = `Mix ${total} Claude Code components into one install command`;

const shell = `<!-- shell:start -->
<header style="max-width:72rem;margin:0 auto;padding:2.5rem 1.25rem 0">
  <p style="font-family:monospace;font-size:12px;letter-spacing:.12em;text-transform:uppercase">aimirah.mixtape</p>
  <h1>${HEADLINE}</h1>
  <p>aimirah.mixtape is a free index of ${total} Claude Code components. Pick what you need. The site writes one command to install your picks.</p>
  <p>It lists ${n(counts.skills)} skills, ${n(counts.agents)} subagents, ${n(counts.commands)} slash commands, ${n(counts.mcps)} MCP servers, ${n(counts.hooks)} hooks, ${n(counts.mods)} mods, ${n(counts.settings)} settings and ${n(counts.loops)} loops.</p>
  <p>Browse the index. Open a component to see what it does. Add picks to the stack and copy the command.</p>
  <p>
    <a href="/catalog.json">Browse all ${total} components (JSON index)</a> ·
    <a href="/llms.txt">Read the plain-text index for AI agents</a> ·
    <a href="https://github.com/strdst7/aimirah-mixtape">View the source on GitHub</a>
  </p>
</header>
<main style="max-width:72rem;margin:0 auto;padding:0 1.25rem 2.5rem">
  <section>
    <h2>How it works</h2>
    <ul>
      <li><strong>Browse.</strong> Filter by type, category or search term.</li>
      <li><strong>Mix.</strong> Add picks to the stack and see the command.</li>
      <li><strong>Install.</strong> Run the command with the official CLI.</li>
      <li><strong>Save.</strong> Keep mixtapes in local storage and load them later.</li>
    </ul>
  </section>
  <section>
    <h2>Side A · Research Kit</h2>
    <p>${research.items.length} research components from Scott Cunningham's MixtapeTools. This is a second way to browse the site. Each one installs the real file at its pinned commit.</p>
    <p><a href="/research-side.json">Open the Research Kit list (${research.items.length} components)</a></p>
  </section>
  <section>
    <h2>Side B · Thirty Agents</h2>
    <p>${thirty.items.length} AI agent architectures by ${thirty.meta.author}. Each one was tested against a simple design. The README verdicts: ${verdict.ahead} ahead, ${verdict['same result']} same result, ${verdict['trade-off']} trade-off and ${verdict.behind} behind. Every card links to the real code at commit ${thirty.meta.commit.slice(0, 7)}.</p>
    <p><a href="/thirty-agents.json">Open the Thirty Agents chapter list (${thirty.items.length} chapters)</a></p>
  </section>
  <section>
    <h2>Data and provenance</h2>
    <p>Rows come from the open-source ${meta.upstream} catalogue by ${meta.author} (${meta.license}). The snapshot is pinned at commit ${meta.commit.slice(0, 7)} and verified on ${meta.verifiedAt}. Download counts come from the ${meta.snapshotDate} snapshot. This site ships metadata only. Every component links to its source file on GitHub.</p>
    <p><a href="/openapi.json">Read the JSON API contract</a> · <a href="/catalog-index.json">Download the compact component index (${total} rows)</a></p>
  </section>
  <footer>
    <p>aimirah.mixtape is an independent index. It is not linked to Anthropic or the catalogue authors. Site code is Apache-2.0.</p>
    <p>
      <a href="/privacy">Privacy policy</a> ·
      <a href="/terms">Terms of use</a> ·
      <a href="/contact">Contact</a> ·
      <a href="/llms.txt">Plain-text index (llms.txt)</a>
    </p>
  </footer>
</main>
<!-- shell:end -->`;

const file = resolve(root, 'index.html');
const html = readFileSync(file, 'utf8');
const start = html.indexOf('<!-- shell:start -->');
const end = html.indexOf('<!-- shell:end -->');
if (start === -1 || end === -1 || end < start) {
  throw new Error('index.html is missing the <!-- shell:start --> / <!-- shell:end --> markers');
}
const next = html.slice(0, start) + shell + html.slice(end + '<!-- shell:end -->'.length);
writeFileSync(file, next);
console.log(`prerender-shell: wrote ${shell.length} bytes of crawlable HTML into index.html (h1: "${HEADLINE}")`);
