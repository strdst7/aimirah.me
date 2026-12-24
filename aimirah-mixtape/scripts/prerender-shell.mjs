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
const SITE = 'https://aimirah-mixtape.vercel.app';
const SITE_REPO = 'https://github.com/strdst7/aimirah-mixtape';

export const HEADLINE = `Mix ${total} Claude Code components into one install command`;

const FAQ = [
  { q: 'Is it free?', a: 'Yes. The index is free and needs no account.' },
  {
    q: 'Does the site track me?',
    a: 'No. There are no analytics scripts. App state stays in your browser\'s local storage. See the <a href="/privacy">privacy policy</a>.',
  },
  {
    q: 'How fresh is the data?',
    a: `Rows come from the pinned ${meta.snapshotDate} snapshot. Upstream may have changed since then, so check the linked file.`,
  },
  {
    q: 'Can I install one component only?',
    a: 'Yes. Copy that component\'s command from its page, or build a small stack with only the picks you want.',
  },
  {
    q: 'Where do bugs go?',
    a: 'Report site issues through the <a href="/contact">contact page</a>. Report component bugs in the project that owns the code.',
  },
];

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: 'aimirah.mixtape',
      url: `${SITE}/`,
      description:
        'Independent free index of Claude Code components: skills, subagents, slash commands, MCP servers, hooks, mods, settings and loops.',
      sameAs: [SITE_REPO],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      url: `${SITE}/`,
      name: 'aimirah.mixtape',
      description: `Mix ${total} Claude Code components into one install command.`,
      inLanguage: 'en',
      publisher: { '@id': `${SITE}/#organization` },
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE}/#faq`,
      url: `${SITE}/`,
      isPartOf: { '@id': `${SITE}/#website` },
      mainEntity: FAQ.map(({ q, a: html }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: html.replace(/<[^>]+>/g, '') },
      })),
    },
  ],
};
const jsonLdBlock = `<script type="application/ld+json">\n${JSON.stringify(jsonLd, null, 2).replace(/</g, '\\u003c')}\n    </script>`;

const shell = `<!-- shell:start -->
<a class="skip-link" href="#main-content">Skip to main content</a>
<header style="max-width:72rem;margin:0 auto;padding:2.5rem 1.25rem 0">
  <p style="font-family:monospace;font-size:12px;letter-spacing:.12em;text-transform:uppercase">aimirah.mixtape</p>
  <h1>${HEADLINE}</h1>
  <p>aimirah.mixtape is a free index of ${total} Claude Code components. Pick what you need. The site writes one command to install your picks.</p>
  <p>It lists ${n(counts.skills)} skills, ${n(counts.agents)} subagents, ${n(counts.commands)} slash commands, ${n(counts.mcps)} MCP servers, ${n(counts.hooks)} hooks, ${n(counts.mods)} mods, ${n(counts.settings)} settings, ${n(counts.loops)} loops and ${counts.plugins} plugin marketplaces.</p>
  <p>Every listing links to the real file at the pinned upstream commit. This site ships metadata only. It never copies component code.</p>
  <p>Browse the index. Open a component to see what it does. Add picks to the stack and copy the command.</p>
  <p>
    <a href="/catalog.json">Browse all ${total} components (JSON index)</a> ·
    <a href="/llms.txt">Read the plain-text index for AI agents</a> ·
    <a href="https://github.com/strdst7/aimirah-mixtape">View the source on GitHub</a>
  </p>
</header>
<main id="main-content" style="max-width:72rem;margin:0 auto;padding:0 1.25rem 2.5rem">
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
    <h2>What you can browse</h2>
    <p>The index groups components by the job they do in Claude Code.</p>
    <dl>
      <dt><strong>Skills (${n(counts.skills)})</strong></dt>
      <dd>Instruction packs that Claude loads on demand from <code>.claude/skills</code>.</dd>
      <dt><strong>Subagents (${n(counts.agents)})</strong></dt>
      <dd>Focused helpers in <code>.claude/agents</code> with their own prompt and tools.</dd>
      <dt><strong>Slash commands (${n(counts.commands)})</strong></dt>
      <dd>Reusable prompts in <code>.claude/commands</code> that you run by typing <code>/name</code>.</dd>
      <dt><strong>MCP servers (${n(counts.mcps)})</strong></dt>
      <dd>Model Context Protocol entries for <code>.mcp.json</code> that connect outside tools and data.</dd>
      <dt><strong>Hooks (${n(counts.hooks)})</strong></dt>
      <dd>Scripts in <code>.claude/settings.json</code> that run on Claude Code events.</dd>
      <dt><strong>Mods (${n(counts.mods)})</strong></dt>
      <dd>Small add-ons that adjust how a skill behaves.</dd>
      <dt><strong>Settings (${n(counts.settings)})</strong></dt>
      <dd>Ready-made <code>.claude/settings.json</code> presets for permissions and tools.</dd>
      <dt><strong>Loops (${n(counts.loops)})</strong></dt>
      <dd>Reusable recurring prompts stored in <code>.claude/loops</code>.</dd>
    </dl>
    <p>${counts.plugins} plugin marketplaces bundle several components that install together.</p>
  </section>
  <section>
    <h2>Who it is for</h2>
    <ul>
      <li><strong>Claude Code users</strong> who want a vetted starting point instead of writing prompts from scratch.</li>
      <li><strong>Teams</strong> that standardise agents, commands and hooks across repositories.</li>
      <li><strong>Tool authors</strong> who compare their work with the wider ecosystem.</li>
      <li><strong>Researchers and readers</strong> who want numbers on the catalogue without cloning it.</li>
    </ul>
  </section>
  <section>
    <h2>How the install command works</h2>
    <p>Each component page shows its own command. A mixed stack joins several flags into one call. For example, to add one skill and one subagent, run this in your project:</p>
    <pre><code>npx claude-code-templates@latest --skill &lt;skill-name&gt; --agent &lt;agent-name&gt;</code></pre>
    <p>The CLI comes from the upstream claude-code-templates project. The command writes files into your project's <code>.claude</code> folder or <code>.mcp.json</code>. This site never runs code in your browser or on your machine. Review a component before you install it.</p>
  </section>
  <section>
    <h2>Side A · Research Kit</h2>
    <p>Side A is a second way to browse the site. It holds ${research.items.length} research components from Scott Cunningham's MixtapeTools repository.</p>
    <p>Each item installs the real file at its pinned commit. Open the list to see all ${research.items.length} components and their files.</p>
    <p><a href="/research-side.json">Open the Research Kit list (${research.items.length} components)</a></p>
  </section>
  <section>
    <h2>Side B · Thirty Agents</h2>
    <p>Side B summarises ${thirty.items.length} AI agent architectures from the ${thirty.meta.repo} course by ${thirty.meta.author}. The course builds each design in plain Python.</p>
    <p>Each chapter was tested against a simple design. The README verdicts are ${verdict.ahead} ahead, ${verdict['same result']} same result, ${verdict['trade-off']} trade-off and ${verdict.behind} behind.</p>
    <p>Every card links to the real code at commit ${thirty.meta.commit.slice(0, 7)}. The site never vendors the course source.</p>
    <p><a href="/thirty-agents.json">Open the Thirty Agents chapter list (${thirty.items.length} chapters)</a></p>
  </section>
  <section>
    <h2>Data and provenance</h2>
    <p>Rows come from the open-source ${meta.upstream} catalogue by ${meta.author} (${meta.license}). The snapshot is pinned at commit ${meta.commit.slice(0, 7)} and verified on ${meta.verifiedAt}.</p>
    <p>Download counts and category totals come from the ${meta.snapshotDate} snapshot. Counts describe that snapshot, not live upstream numbers.</p>
    <p>This site ships metadata only. Every component links to its source file on GitHub at the pinned commit. Component code and datasets keep their own licences.</p>
    <p><a href="/openapi.json">Read the JSON API contract</a> · <a href="/catalog-index.json">Download the compact component index (${total} rows)</a></p>
  </section>
  <section>
    <h2>Common questions</h2>
    <dl>
${FAQ.map(({ q, a: html }) => `      <dt>${q}</dt>\n      <dd>${html}</dd>`).join('\n')}
    </dl>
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
let next = html.slice(0, start) + shell + html.slice(end + '<!-- shell:end -->'.length);

const jStart = next.indexOf('<!-- jsonld:start -->');
const jEnd = next.indexOf('<!-- jsonld:end -->');
if (jStart === -1 || jEnd === -1 || jEnd < jStart) {
  throw new Error('index.html is missing the <!-- jsonld:start --> / <!-- jsonld:end --> markers');
}
next =
  next.slice(0, jStart) +
  `<!-- jsonld:start -->\n    ${jsonLdBlock}\n    <!-- jsonld:end -->` +
  next.slice(jEnd + '<!-- jsonld:end -->'.length);
writeFileSync(file, next);
console.log(`prerender-shell: wrote ${shell.length} bytes of crawlable HTML and ${jsonLdBlock.length} bytes of JSON-LD into index.html (h1: "${HEADLINE}")`);
