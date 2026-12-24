#!/usr/bin/env node
// Builds the full component catalogue from a pinned checkout of the upstream repo
// (davila7/claude-code-templates, MIT) and rewrites:
//   src/data/catalog-data.json       — every component, with upstream metadata
//   src/data/catalog-stats.json      — snapshot-only stats (trending, jobs)
//   src/data/upstream-manifest.json  — verified paths + plugins for the pinned commit
//
// The upstream repo has no index JSON, so rows are derived from the git tree:
//   cli-tool/components/<type>/...
// Descriptions/authors/versions come from each file's own frontmatter or JSON payload.
// Nothing here invents metadata. Snapshot-only fields (downloads, skillspector) are
// carried over by path from the 2026-10-19 snapshot when a matching row exists.
//
// Usage:
//   git clone --depth 1 https://github.com/davila7/claude-code-templates.git <dir>
//   UPSTREAM_DIR=<dir> node scripts/build-catalog.mjs
// (default UPSTREAM_DIR=/workspace/.boxcompute/upstream/cct)

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const UPSTREAM_DIR = process.env.UPSTREAM_DIR || '/workspace/.boxcompute/upstream/cct';
const UPSTREAM_REPO = 'davila7/claude-code-templates';
const UPSTREAM_AUTHOR = 'Daniel (San) Ávila';
const UPSTREAM_LICENSE = 'MIT';

const TYPES = ['skills', 'agents', 'commands', 'settings', 'hooks', 'mcps', 'mods', 'loops'];
const SINGULAR = {
  skills: 'skill',
  agents: 'agent',
  commands: 'command',
  settings: 'setting',
  hooks: 'hook',
  mcps: 'mcp',
  mods: 'mod',
  loops: 'loop',
};

if (!existsSync(join(UPSTREAM_DIR, 'cli-tool', 'components'))) {
  console.error(`build-catalog: ${UPSTREAM_DIR} is not a claude-code-templates checkout`);
  process.exit(1);
}

const commit = execFileSync('git', ['-C', UPSTREAM_DIR, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (!/^[0-9a-f]{40}$/.test(commit)) {
  console.error('build-catalog: could not read upstream HEAD commit');
  process.exit(1);
}
const dirty = execFileSync('git', ['-C', UPSTREAM_DIR, 'status', '--porcelain'], { encoding: 'utf8' }).trim();
if (dirty) {
  console.error('build-catalog: upstream checkout has uncommitted changes; refusing to pin a mixed tree');
  process.exit(1);
}

const componentsDir = join(UPSTREAM_DIR, 'cli-tool', 'components');
const generatedAt = new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------------------
// Minimal YAML frontmatter reader (top-level keys + one nested block + scalars)
// ---------------------------------------------------------------------------

function unquote(raw) {
  let v = raw.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    const q = v[0];
    v = v.slice(1, -1);
    if (q === '"') v = v.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    else v = v.replace(/''/g, "'");
  }
  return v.trim();
}

function parseFrontmatter(text) {
  if (!text.startsWith('---')) return {};
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const lines = m[1].split(/\r?\n/);
  const out = {};
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const kv = line.match(/^([A-Za-z0-9_.-]+):(.*)$/);
    if (!kv) {
      i += 1;
      continue;
    }
    const key = kv[1];
    let rest = kv[2].trim();
    if (rest === '>' || rest === '|' || rest === '>-' || rest === '|-') {
      const folded = rest.startsWith('>');
      const parts = [];
      i += 1;
      while (i < lines.length && (/^\s+/.test(lines[i]) || lines[i].trim() === '')) {
        parts.push(lines[i].trim());
        i += 1;
      }
      const joined = folded ? parts.join(' ').replace(/\s+/g, ' ').trim() : parts.join('\n').trim();
      out[key] = joined;
      continue;
    }
    if (rest === '') {
      // nested block (e.g. metadata:) or empty value
      const nested = {};
      let j = i + 1;
      while (j < lines.length && (/^\s+/.test(lines[j]) || lines[j].trim() === '')) {
        const nm = lines[j].match(/^\s+([A-Za-z0-9_.-]+):\s*(.*)$/);
        if (nm) nested[nm[1]] = unquote(nm[2]);
        j += 1;
      }
      out[key] = Object.keys(nested).length ? nested : '';
      i = j;
      continue;
    }
    if (rest.startsWith('{') && rest.endsWith('}')) {
      // loose inline map: metadata: { author: foo, version: "1" }
      const nested = {};
      for (const part of rest.slice(1, -1).split(',')) {
        const npm = part.match(/^\s*([A-Za-z0-9_.-]+):\s*(.*)$/);
        if (npm) nested[npm[1]] = unquote(npm[2]);
      }
      out[key] = nested;
    } else {
      out[key] = unquote(rest);
    }
    i += 1;
  }
  return out;
}

function scalar(value) {
  if (value == null) return '';
  if (typeof value === 'object') return '';
  return String(value).trim();
}

function authorOf(obj) {
  if (!obj) return '';
  if (typeof obj.author === 'string') return obj.author.trim();
  if (obj.author && typeof obj.author === 'object') {
    return scalar(obj.author.name || obj.author.url);
  }
  if (Array.isArray(obj.author)) {
    const a = obj.author[0];
    return scalar(typeof a === 'string' ? a : a?.name);
  }
  return '';
}

// ---------------------------------------------------------------------------
// Tree walking
// ---------------------------------------------------------------------------

function toPosix(p) {
  return p.split(sep).join('/');
}

function walkFiles(dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walkFiles(p, out);
    else out.push(p);
  }
  return out;
}

function readText(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return '';
  }
}

function firstSegment(rel) {
  const idx = rel.indexOf('/');
  return idx === -1 ? 'general' : rel.slice(0, idx);
}

// ---------------------------------------------------------------------------
// Per-type component extraction
// ---------------------------------------------------------------------------

const components = {};
const manifestComponents = {};

function addRow(type, row, manifestRel) {
  components[type] = components[type] || [];
  manifestComponents[type] = manifestComponents[type] || {};
  components[type].push(row);
  manifestComponents[type][row.path] = manifestRel;
}

// skills: <category>/<name>/SKILL.md (some nested deeper, a couple at root level)
{
  const base = join(componentsDir, 'skills');
  for (const file of walkFiles(base)) {
    if (posix.basename(toPosix(file)) !== 'SKILL.md') continue;
    const relDir = toPosix(relative(base, dirname(file)));
    const fm = parseFrontmatter(readText(file));
    const meta = fm.metadata && typeof fm.metadata === 'object' ? fm.metadata : {};
    addRow(
      'skills',
      {
        name: scalar(fm.name) || posix.basename(relDir),
        path: relDir,
        category: firstSegment(relDir),
        type: SINGULAR.skills,
        description: scalar(fm.description),
        author: scalar(fm.author) || scalar(meta.author),
        version: scalar(fm.version) || scalar(meta.version),
        license: scalar(fm.license) || scalar(meta.license) || UPSTREAM_LICENSE,
        downloads: 0,
        skillspector: null,
      },
      `${relDir}/SKILL.md`
    );
  }
}

// agents / commands / loops: <category>/<name>.md (skip category READMEs)
for (const type of ['agents', 'commands', 'loops']) {
  const base = join(componentsDir, type);
  for (const file of walkFiles(base)) {
    const rel = toPosix(relative(base, file));
    if (!rel.endsWith('.md')) continue;
    const baseName = posix.basename(rel);
    if (baseName.toLowerCase() === 'readme.md') continue;
    if (!rel.includes('/')) continue; // category-less loose file is not installable by path
    const fm = parseFrontmatter(readText(file));
    const meta = fm.metadata && typeof fm.metadata === 'object' ? fm.metadata : {};
    addRow(
      type,
      {
        name: scalar(fm.name) || baseName.replace(/\.md$/i, ''),
        path: rel,
        category: firstSegment(rel),
        type: SINGULAR[type],
        description: scalar(fm.description),
        author: scalar(fm.author) || scalar(meta.author),
        version: scalar(fm.version) || scalar(meta.version),
        license: scalar(fm.license) || scalar(meta.license) || UPSTREAM_LICENSE,
        downloads: 0,
        skillspector: null,
      },
      rel
    );
  }
}

// hooks / mcps / settings: <category>/<name>.json (skip loose root files like pattern dumps)
for (const type of ['hooks', 'mcps', 'settings']) {
  const base = join(componentsDir, type);
  for (const file of walkFiles(base)) {
    const rel = toPosix(relative(base, file));
    if (!rel.endsWith('.json') || !rel.includes('/')) continue;
    let data = {};
    try {
      data = JSON.parse(readText(file));
    } catch {
      console.warn(`build-catalog: skipping unreadable JSON ${type}/${rel}`);
      continue;
    }
    let description = scalar(data.description);
    if (!description && type === 'mcps' && data.mcpServers && typeof data.mcpServers === 'object') {
      const first = Object.values(data.mcpServers)[0];
      if (first && typeof first === 'object') description = scalar(first.description);
    }
    const baseName = posix.basename(rel).replace(/\.json$/i, '');
    addRow(
      type,
      {
        name: scalar(data.name) || baseName,
        path: rel,
        category: firstSegment(rel),
        type: SINGULAR[type],
        description,
        author: authorOf(data),
        version: scalar(data.version),
        license: scalar(data.license) || UPSTREAM_LICENSE,
        downloads: 0,
        skillspector: null,
      },
      rel
    );
  }
}

// mods: <category>/<name>/.claude-plugin/plugin.json
{
  const base = join(componentsDir, 'mods');
  for (const file of walkFiles(base)) {
    if (!toPosix(file).endsWith('/.claude-plugin/plugin.json')) continue;
    const relDir = toPosix(relative(base, dirname(dirname(file))));
    let plugin = {};
    try {
      plugin = JSON.parse(readText(file));
    } catch {
      console.warn(`build-catalog: skipping unreadable plugin.json for ${relDir}`);
      continue;
    }
    addRow(
      'mods',
      {
        name: scalar(plugin.name) || posix.basename(relDir),
        path: relDir,
        category: firstSegment(relDir),
        type: SINGULAR.mods,
        description: scalar(plugin.description),
        author: authorOf(plugin),
        version: scalar(plugin.version),
        license: scalar(plugin.license) || UPSTREAM_LICENSE,
        downloads: 0,
        skillspector: null,
      },
      relDir
    );
  }
}

// plugins: <category>/<name>/source.json — repo/commit/path/licence/author come from
// the file itself; description/stars are carried over from the previous verified
// manifest entry (they are not present in source.json).
const previousManifest = existsSync(resolve(root, 'src/data/upstream-manifest.json'))
  ? JSON.parse(readFileSync(resolve(root, 'src/data/upstream-manifest.json'), 'utf8'))
  : { plugins: {} };
const plugins = {};
{
  const base = join(componentsDir, 'plugins');
  for (const file of walkFiles(base)) {
    if (posix.basename(toPosix(file)) !== 'source.json') continue;
    const relDir = toPosix(relative(base, dirname(file)));
    let src = {};
    try {
      src = JSON.parse(readText(file));
    } catch {
      console.warn(`build-catalog: skipping unreadable source.json for ${relDir}`);
      continue;
    }
    const prev = previousManifest.plugins?.[relDir] ?? {};
    plugins[relDir] = {
      repo: scalar(src.repo) || prev.repo || '',
      commit: scalar(src.commit) || prev.commit || '',
      path: scalar(src.path) || prev.path || '',
      license: scalar(src.license) || prev.license || '',
      author: scalar(src.author) || prev.author || '',
      stars: Number.isFinite(prev.stars) ? prev.stars : 0,
      description: scalar(prev.description),
    };
  }
}

// ---------------------------------------------------------------------------
// Snapshot stats: keep trending/jobs; join downloads/skillspector by path
// ---------------------------------------------------------------------------

const snapshotPath = resolve(root, 'src/data/catalogSnapshot.json');
const snapshot = existsSync(snapshotPath) ? JSON.parse(readFileSync(snapshotPath, 'utf8')) : null;
const snapshotStats = snapshot
  ? {
      snapshotDate: String(snapshot.trending?.lastUpdated || '2026-10-19').slice(0, 10),
      counts: snapshot.counts || {},
      trending: snapshot.trending || null,
      jobs: snapshot.jobs || null,
    }
  : { snapshotDate: '2026-10-19', counts: {}, trending: null, jobs: null };

let statsJoined = 0;
if (snapshot?.byType) {
  for (const type of TYPES) {
    const byPath = new Map((snapshot.byType[type] || []).map((r) => [String(r.path || ''), r]));
    for (const row of components[type] || []) {
      const old = byPath.get(row.path);
      if (!old) continue;
      statsJoined += 1;
      row.downloads = Number(old.downloads || 0);
      row.skillspector = old.skillspector ?? null;
      // Fields the old snapshot had that upstream frontmatter may not expose.
      if (!row.author && old.author && old.author !== 'aimirah') row.author = String(old.author);
    }
  }
}

// Sort each type stably by path for reproducible output.
for (const type of TYPES) {
  components[type].sort((a, b) => a.path.localeCompare(b.path));
  const sorted = {};
  for (const k of Object.keys(manifestComponents[type]).sort()) sorted[k] = manifestComponents[type][k];
  manifestComponents[type] = sorted;
}

const manifest = {
  upstream: UPSTREAM_REPO,
  license: UPSTREAM_LICENSE,
  author: UPSTREAM_AUTHOR,
  commit,
  verifiedAt: generatedAt,
  snapshotDate: snapshotStats.snapshotDate,
  components: manifestComponents,
  plugins,
};

const data = {
  generatedFrom: {
    upstream: UPSTREAM_REPO,
    commit,
    generatedAt,
    snapshotDate: snapshotStats.snapshotDate,
  },
  counts: Object.fromEntries(TYPES.map((t) => [t, components[t]?.length ?? 0])),
  byType: Object.fromEntries(TYPES.map((t) => [t, components[t] ?? []])),
};

const out = (rel, obj, pretty = true) => {
  const p = resolve(root, rel);
  writeFileSync(p, JSON.stringify(obj, null, pretty ? 2 : 0) + '\n');
  console.log(`build-catalog: wrote ${rel} (${(statSync(p).size / 1024).toFixed(1)} kB)`);
};

// Rows are compact: 2,130 descriptions make the pretty form >2 MB, which is both a
// web-payload and a repo-host limit problem. Manifest stays pretty (it is under 200 kB).
// Shell-safe metadata: upstream provenance, full-catalogue counts and the 17
// plugins, so the app bundle never needs the 1.5 MB rows or the 180 kB manifest.
const catalogMeta = {
  upstream: manifest.upstream,
  license: manifest.license,
  author: manifest.author,
  commit,
  verifiedAt: generatedAt,
  snapshotDate: snapshotStats.snapshotDate,
  generatedAt,
  counts: {
    ...data.counts,
    total: TYPES.reduce((n, t) => n + (data.counts[t] || 0), 0),
    plugins: Object.keys(plugins).length,
  },
  plugins,
};

out('src/data/catalog-data.json', data, false);
out('src/data/catalog-stats.json', snapshotStats, false);
out('src/data/catalog-meta.json', catalogMeta, false);
out('src/data/upstream-manifest.json', manifest);

const emptyDesc = TYPES.map((t) => `${t}:${(components[t] || []).filter((r) => !r.description).length}`).join(' ');
console.log(`build-catalog: commit ${commit} (${generatedAt})`);
console.log(`build-catalog: counts ${JSON.stringify(data.counts)} total=${TYPES.reduce((n, t) => n + data.counts[t], 0)} plugins=${Object.keys(plugins).length}`);
console.log(`build-catalog: snapshot stats joined by path: ${statsJoined}`);
console.log(`build-catalog: rows without upstream description — ${emptyDesc}`);
