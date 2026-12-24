#!/usr/bin/env node
// Generates the static machine-readable files served next to the app:
//   public/catalog.json, public/catalog-index.json, public/research-side.json,
//   public/thirty-agents.json,
//   public/llms.txt, public/openapi.json, public/robots.txt, public/sitemap.xml
// Everything is derived from the same snapshot + verified upstream manifest the
// UI uses, so the files can never disagree with what the page shows.
// Run via `npm run prebuild` (or `node scripts/generate-static.mjs`).

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const catalogData = JSON.parse(readFileSync(resolve(root, 'src/data/catalog-data.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(resolve(root, 'src/data/upstream-manifest.json'), 'utf8'));
const research = JSON.parse(readFileSync(resolve(root, 'src/data/researchSide.json'), 'utf8'));
const thirtyAgents = JSON.parse(readFileSync(resolve(root, 'src/data/thirtyAgents.json'), 'utf8'));

export const SITE_URL = 'https://aimirah-mixtape.vercel.app';
const CLI = 'npx claude-code-templates@latest';
const FLAGS = {
  skills: '--skill',
  agents: '--agent',
  commands: '--command',
  settings: '--setting',
  hooks: '--hook',
  mcps: '--mcp',
  mods: '--mod',
  loops: '--loop',
};
const TYPES = Object.keys(FLAGS);

const stripExt = (p) => String(p || '').replace(/\.(md|json)$/i, '');
const commit = manifest.commit;
const rawBase = `https://raw.githubusercontent.com/${manifest.upstream}/${commit}/cli-tool/components`;
const treeBase = `https://github.com/${manifest.upstream}/tree/${commit}/cli-tool/components`;

function upstreamUrl(type, path) {
  if (type === 'skills' || type === 'mods') return `${treeBase}/${type}/${stripExt(path)}`;
  const rel = manifest.components?.[type]?.[path];
  return rel ? `${rawBase}/${type}/${rel}` : `${treeBase}/${type}`;
}

const items = [];
for (const type of TYPES) {
  for (const raw of catalogData.byType?.[type] ?? []) {
    const path = String(raw.path || raw.name || '');
    items.push({
      type,
      name: String(raw.name || ''),
      path,
      category: String(raw.category || 'general'),
      description: String(raw.description || ''),
      author: raw.author && raw.author !== 'aimirah' ? String(raw.author) : null,
      license: String(raw.license || 'MIT'),
      downloads: Number(raw.downloads || 0),
      upstreamUrl: upstreamUrl(type, path),
      installCommand: `${CLI} ${FLAGS[type]} ${stripExt(path)}`,
    });
  }
}

const plugins = Object.entries(manifest.plugins).map(([name, meta]) => ({
  name,
  repo: `https://github.com/${meta.repo}${meta.path ? `/tree/${meta.commit}/${meta.path}` : ''}`,
  author: meta.author,
  license: meta.license,
  stars: meta.stars,
  description: meta.description,
  installCommand: `${CLI} --plugin ${name}`,
}));

mkdirSync(resolve(root, 'public'), { recursive: true });
const out = (name, text) => writeFileSync(resolve(root, 'public', name), text);

// Slim runtime rows fetched by the app shell (see src/data/catalog.ts). Only
// fields the UI renders/searches are kept; empty/default values are omitted so
// the file stays under the 1.5 MB / 400 kB-gzip budget enforced by check-budget.
const indexRows = [];
for (const type of TYPES) {
  for (const raw of catalogData.byType?.[type] ?? []) {
    const row = {
      name: String(raw.name || ''),
      path: String(raw.path || raw.name || ''),
      category: String(raw.category || 'general'),
      typePlural: type,
      description: String(raw.description || ''),
    };
    if (raw.author && raw.author !== 'aimirah') row.author = String(raw.author);
    if (raw.version) row.version = String(raw.version);
    if (raw.license && raw.license !== 'MIT') row.license = String(raw.license);
    if (Number(raw.downloads || 0) > 0) row.downloads = Number(raw.downloads);
    if (raw.skillspector) row.skillspector = raw.skillspector;
    indexRows.push(row);
  }
}

out(
  'catalog-index.json',
  JSON.stringify(
    {
      generatedFrom: {
        commit,
        generatedAt: catalogData.generatedFrom?.generatedAt ?? manifest.verifiedAt,
      },
      counts: {
        ...Object.fromEntries(TYPES.map((t) => [t, indexRows.filter((r) => r.typePlural === t).length])),
        total: indexRows.length,
      },
      rows: indexRows,
    },
    null,
    0
  ) + '\n'
);

out('research-side.json', JSON.stringify(research, null, 0) + '\n');
out('thirty-agents.json', JSON.stringify(thirtyAgents, null, 0) + '\n');

out(
  'catalog.json',
  JSON.stringify(
    {
      generatedFrom: {
        upstream: manifest.upstream,
        commit,
        generatedAt: catalogData.generatedFrom?.generatedAt ?? manifest.verifiedAt,
        snapshotDate: manifest.snapshotDate,
        verifiedAt: manifest.verifiedAt,
      },
      cli: CLI,
      flags: FLAGS,
      counts: Object.fromEntries(TYPES.map((t) => [t, items.filter((i) => i.type === t).length])),
      components: items,
      plugins,
      researchSide: {
        repo: research.meta.repo,
        commit: research.meta.commit,
        author: research.meta.author,
        license: research.meta.license,
        items: research.items.map((i) => ({
          id: i.id,
          name: i.name,
          kind: i.kind,
          command: i.command,
          tagline: i.tagline,
          sourcePath: i.sourcePath,
          installCommand: i.installCmd,
          files: i.files.map((f) => ({ path: f.path, bytes: f.bytes, url: f.url })),
        })),
      },
      thirtyAgents: {
        repo: thirtyAgents.meta.repo,
        commit: thirtyAgents.meta.commit,
        author: thirtyAgents.meta.author,
        license: thirtyAgents.meta.license,
        readmeUrl: thirtyAgents.meta.readmeUrl,
        items: thirtyAgents.items.map((i) => ({
          n: i.n,
          title: i.title,
          part: i.part,
          verdictKind: i.verdictKind,
          summary: i.summary,
          codeUrl: i.codeUrl,
          runPath: i.runPath,
          data: i.data,
        })),
      },
    },
    null,
    0
  ) + '\n'
);

const VERDICT_TALLY = (data) => {
  const tally = {};
  for (const i of data.items) tally[i.verdictKind] = (tally[i.verdictKind] ?? 0) + 1;
  return Object.entries(tally)
    .map(([k, v]) => `${v} ${k}`)
    .join(', ');
};
const counts = TYPES.map((t) => `- ${t}: ${items.filter((i) => i.type === t).length} (${FLAGS[t]})`).join('\n');
out(
  'llms.txt',
  `# aimirah.mixtape — browsable index of the claude-code-templates catalogue

> ${items.length} components for Claude Code (skills, agents, commands, hooks, MCP
> presets, settings, loops, mods) from https://github.com/${manifest.upstream},
> by Daniel (San) Ávila, licensed ${manifest.license}.
> Component metadata is read from the upstream tree at commit ${commit} (${manifest.verifiedAt}).
> Download counts and security scans come from an earlier upstream snapshot dated ${manifest.snapshotDate}.

## What this site is
aimirah.mixtape is a browser. It ships metadata only and does not host or reproduce
component files. Use upstreamUrl to read the real file before installing.

## How an agent should use it
1. Fetch ${SITE_URL}/catalog.json for every component (type, path, description, upstreamUrl, installCommand).
2. Fetch ${SITE_URL}/openapi.json for the contract of these files.
3. Install with the upstream CLI: ${CLI} <flag> <category>/<name>

## Counts (commit ${commit.slice(0, 7)})
${counts}

## Plugins (${plugins.length})
${plugins.map((p) => `- ${p.name} — ${p.repo} (${p.license || 'see repo'})`).join('\n')}

## Side A · Research Kit (${research.items.length} real components, ${research.items.reduce((n, i) => n + i.files.length, 0)} files)
Verbatim files from ${research.meta.repo}@${research.meta.commit.slice(0, 7)}
by ${research.meta.author} — ${research.meta.license}.
${research.items.map((i) => `- ${i.command} (${i.kind}) — ${i.tagline} [${i.files.map((f) => f.path).join(', ')}]`).join('\n')}
Included in ${SITE_URL}/catalog.json under "researchSide" (paths and install commands; the file text is displayed on the site).

## Side B · Thirty Agents (${thirtyAgents.items.length} architectures)
Course by ${thirtyAgents.meta.author} — ${thirtyAgents.meta.license}.
Chapters read from the README of ${thirtyAgents.meta.repo}@${thirtyAgents.meta.commit.slice(0, 7)}
(${VERDICT_TALLY(thirtyAgents)}). Each entry links to the real code; the course files are not hosted here.
${thirtyAgents.items.map((i) => `- ${i.n}. ${i.title} (${i.verdictKind}) — ${i.codeUrl}`).join('\n')}
Served as ${SITE_URL}/thirty-agents.json and under "thirtyAgents" in ${SITE_URL}/catalog.json.

## Upstream project
- Repository: https://github.com/${manifest.upstream}
- CLI package: https://www.npmjs.com/package/claude-code-templates
- Site: https://aitmpl.com

## This site
- Source: https://github.com/strdst7/aimirah-mixtape
`
);

out(
  'openapi.json',
  JSON.stringify(
    {
      openapi: '3.1.0',
      info: {
        title: 'aimirah.mixtape static catalog',
        version: '1.0.0',
        description: `Static JSON index of components from ${manifest.upstream} (${manifest.license}). Metadata only; files live upstream.`,
      },
      servers: [{ url: SITE_URL }],
      paths: {
        '/catalog.json': {
          get: {
            summary: 'All browsable components and plugins',
            description: 'Metadata plus upstreamUrl and installCommand for each component.',
            responses: { '200': { description: 'Catalog', content: { 'application/json': { schema: { type: 'object' } } } } },
          },
        },
        '/thirty-agents.json': {
          get: {
            summary: 'Side B · Thirty Agents chapter list',
            description:
              '30 architectures read from the FareedKhan-dev/thirty-agents README at its pinned commit, with links to the real code files.',
            responses: { '200': { description: 'Thirty Agents', content: { 'application/json': { schema: { type: 'object' } } } } },
          },
        },
        '/llms.txt': {
          get: {
            summary: 'Plain-text index for agents',
            responses: { '200': { description: 'Index', content: { 'text/plain': { schema: { type: 'string' } } } } },
          },
        },
      },
    },
    null,
    2
  ) + '\n'
);

out(
  'robots.txt',
  `User-agent: *
Allow: /
Sitemap: ${SITE_URL}/sitemap.xml
`
);

out(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${SITE_URL}/privacy</loc>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
  <url>
    <loc>${SITE_URL}/terms</loc>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
  <url>
    <loc>${SITE_URL}/contact</loc>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
</urlset>
`
);

console.log(`generate-static: wrote catalog.json (${items.length} components, ${plugins.length} plugins), catalog-index.json (${indexRows.length} rows), research-side.json, thirty-agents.json, llms.txt, openapi.json, robots.txt, sitemap.xml`);
