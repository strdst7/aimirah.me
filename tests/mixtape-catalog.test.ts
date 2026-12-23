import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

import {
  ALL_CATALOG_ITEMS,
  CATALOG_BY_TYPE,
  CATALOG_TOTAL,
  CLI_PACKAGE,
  PLUGIN_MARKETPLACES,
  SITE_URL,
  UPSTREAM,
  UPSTREAM_MANIFEST,
  buildSingleInstallCmd,
} from '../aimirah-mixtape/src/data/catalog';

const root = resolve(__dirname, '../aimirah-mixtape');
const publicDir = join(root, 'public');
const srcDir = join(root, 'src');

const FLAG_BY_TYPE: Record<string, string> = {
  skills: '--skill',
  agents: '--agent',
  commands: '--command',
  settings: '--setting',
  hooks: '--hook',
  mcps: '--mcp',
  mods: '--mod',
  loops: '--loop',
};

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|html)$/.test(name)) out.push(p);
  }
  return out;
}

describe('mixtape catalogue is honest about its upstream', () => {
  it('install commands call the published upstream CLI, never a dead package', () => {
    expect(CLI_PACKAGE).toBe('npx claude-code-templates@latest');
    for (const item of ALL_CATALOG_ITEMS) {
      const cmd = buildSingleInstallCmd(item);
      expect(cmd.startsWith(`${CLI_PACKAGE} ${FLAG_BY_TYPE[item.typePlural]} `)).toBe(true);
    }
  });

  it('every component path was verified against the upstream repository tree', () => {
    expect(UPSTREAM_MANIFEST.upstream).toBe('davila7/claude-code-templates');
    expect(UPSTREAM_MANIFEST.commit).toMatch(/^[0-9a-f]{40}$/);
    for (const item of ALL_CATALOG_ITEMS) {
      const rel = UPSTREAM_MANIFEST.components?.[item.typePlural]?.[item.path];
      expect(rel, `${item.typePlural} ${item.path}`).toBeTruthy();
    }
    // the manifest itself covers exactly the snapshot rows
    const manifestCount = Object.values(UPSTREAM_MANIFEST.components).reduce(
      (n, byPath) => n + Object.keys(byPath).length,
      0
    );
    expect(manifestCount).toBe(CATALOG_TOTAL);
  });

  it('every component links to its real file upstream, and this site ships no fabricated content', () => {
    for (const item of ALL_CATALOG_ITEMS) {
      expect(item.upstreamUrl.startsWith(`https://github.com/${UPSTREAM_MANIFEST.upstream}/`) ||
        item.upstreamUrl.startsWith(`https://raw.githubusercontent.com/${UPSTREAM_MANIFEST.upstream}/`)).toBe(
        true
      );
      expect(item.content).toBeUndefined();
    }
  });

  it('does not re-attribute third-party components or ship the dead brand/package names', () => {
    expect(ALL_CATALOG_ITEMS.some((i) => i.author === 'aimirah')).toBe(false);
    const forbidden = ['aimirah-mixtape@', '@aimirah-mcp', 'https://aimirah.mixtape', 'github.com/aimirah/'];
    for (const file of walk(srcDir)) {
      const text = readFileSync(file, 'utf8');
      for (const token of forbidden) {
        expect(text.includes(token), `${file} contains ${token}`).toBe(false);
      }
    }
  });

  it('plugins point at repositories verified in the manifest and install with the upstream CLI', () => {
    expect(PLUGIN_MARKETPLACES.length).toBe(Object.keys(UPSTREAM_MANIFEST.plugins).length);
    expect(PLUGIN_MARKETPLACES.length).toBeGreaterThan(0);
    for (const plugin of PLUGIN_MARKETPLACES) {
      expect(plugin.installCmd).toBe(`${CLI_PACKAGE} --plugin ${plugin.name}`);
      expect(PLUGIN_MANIFEST_OK(plugin.name)).toBe(true);
      expect(plugin.repo).toMatch(/^https:\/\/github\.com\//);
    }
  });
});

function PLUGIN_MANIFEST_OK(name: string): boolean {
  const m = UPSTREAM_MANIFEST.plugins[name];
  return Boolean(m && m.repo && m.commit && m.description);
}

describe('the catalogue covers the full upstream tree at the pinned commit', () => {
  const data = JSON.parse(readFileSync(join(root, 'src/data/catalog-data.json'), 'utf8')) as {
    generatedFrom: { upstream: string; commit: string; generatedAt: string };
    counts: Record<string, number>;
    byType: Record<string, Array<Record<string, unknown>>>;
  };

  it('is generated from the same pinned upstream commit as the manifest', () => {
    expect(data.generatedFrom.upstream).toBe('davila7/claude-code-templates');
    expect(data.generatedFrom.commit).toBe(UPSTREAM_MANIFEST.commit);
    expect(data.generatedFrom.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(data.generatedFrom.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(existsSync(join(root, 'scripts/build-catalog.mjs'))).toBe(true);
  });

  it('has no 48-per-type cap: every type carries the full upstream component count', () => {
    expect(data.counts.skills).toBeGreaterThan(900);
    expect(data.counts.agents).toBeGreaterThan(400);
    expect(data.counts.commands).toBeGreaterThan(300);
    expect(data.counts.mcps).toBeGreaterThan(190);
    expect(data.counts.settings).toBeGreaterThan(80);
    expect(data.counts.hooks).toBeGreaterThan(60);
    expect(data.counts.mods).toBeGreaterThan(50);
    expect(data.counts.loops).toBe(18);
    const total = Object.values(data.counts).reduce((n, v) => n + v, 0);
    expect(total).toBeGreaterThan(2000);
    expect(CATALOG_TOTAL).toBe(total);
    for (const [type, rows] of Object.entries(data.byType)) {
      expect(rows.length, type).toBe(data.counts[type]);
      const paths = rows.map((r) => String(r.path));
      expect(new Set(paths).size, `${type} duplicate paths`).toBe(paths.length);
    }
  });

  it('descriptions, authors and versions are either upstream values or empty — never invented', () => {
    let missing = 0;
    for (const item of ALL_CATALOG_ITEMS) {
      expect(typeof item.description).toBe('string');
      expect(item.description.includes('from the claude-code-templates catalogue.')).toBe(false);
      if (!item.description) missing += 1;
    }
    // upstream leaves a handful of components without a description field
    expect(missing).toBeLessThan(12);
    const source = readFileSync(join(root, 'src/data/catalog.ts'), 'utf8');
    expect(source).not.toContain('from the claude-code-templates catalogue.');
    const generated = readFileSync(join(root, 'src/data/catalog-data.json'), 'utf8');
    expect(generated).not.toContain('from the claude-code-templates catalogue.');
    expect(generated.includes('"aimirah"')).toBe(false);
  });

  it('every manifest entry points at a real upstream relative path for its type', () => {
    const expectation: Record<string, RegExp> = {
      skills: /\/SKILL\.md$/,
      agents: /\.md$/,
      commands: /\.md$/,
      loops: /\.md$/,
      hooks: /\.json$/,
      mcps: /\.json$/,
      settings: /\.json$/,
      mods: /^[^/]+\/[^/]+$/,
    };
    for (const item of ALL_CATALOG_ITEMS) {
      const rel = UPSTREAM_MANIFEST.components[item.typePlural]?.[item.path];
      expect(rel, `${item.typePlural}/${item.path}`).toBeTruthy();
      expect(rel, `${item.typePlural}/${item.path}`).toMatch(expectation[item.typePlural]);
      if (item.typePlural !== 'mods') {
        expect(rel.startsWith(`${item.path}/`) || rel === item.path || item.typePlural === 'skills', `${item.typePlural}/${item.path} → ${rel}`).toBe(true);
      }
      expect(item.upstreamUrl.includes(UPSTREAM_MANIFEST.commit)).toBe(true);
    }
  });
});

describe('canonical URLs and machine-readable files use the live deployment address', () => {
  it('index.html canonical and og:url point at the Vercel deployment', () => {
    const html = readFileSync(join(root, 'index.html'), 'utf8');
    expect(html).toContain(`rel="canonical" href="${SITE_URL}/"`);
    expect(html).toContain(`property="og:url" content="${SITE_URL}/"`);
    expect(html.includes('https://aimirah.mixtape')).toBe(false);
  });

  it('public files exist, are generated from the same snapshot, and reference SITE_URL', () => {
    for (const f of ['catalog.json', 'llms.txt', 'openapi.json', 'robots.txt', 'sitemap.xml']) {
      expect(existsSync(join(publicDir, f)), f).toBe(true);
    }
    const catalog = JSON.parse(readFileSync(join(publicDir, 'catalog.json'), 'utf8'));
    expect(catalog.components.length).toBe(CATALOG_TOTAL);
    expect(catalog.plugins.length).toBe(PLUGIN_MARKETPLACES.length);
    expect(catalog.generatedFrom.commit).toBe(UPSTREAM_MANIFEST.commit);
    for (const c of catalog.components as Array<{ installCommand: string; upstreamUrl: string }>) {
      expect(c.installCommand.startsWith(`${CLI_PACKAGE} --`)).toBe(true);
      expect(c.upstreamUrl).toMatch(/^https:\/\/(github\.com|raw\.githubusercontent\.com)\/davila7\/claude-code-templates\//);
    }
    expect(readFileSync(join(publicDir, 'robots.txt'), 'utf8')).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
    expect(readFileSync(join(publicDir, 'sitemap.xml'), 'utf8')).toContain(`<loc>${SITE_URL}/</loc>`);
    const llms = readFileSync(join(publicDir, 'llms.txt'), 'utf8');
    expect(llms).toContain(UPSTREAM.url);
    expect(llms).toContain(`${CATALOG_TOTAL} components`);
    expect(JSON.parse(readFileSync(join(publicDir, 'openapi.json'), 'utf8')).servers[0].url).toBe(SITE_URL);
  });

  it('counts shown on the page match the rows actually shipped', () => {
    expect(CATALOG_TOTAL).toBe(
      Object.values(CATALOG_BY_TYPE).reduce((n, list) => n + list.length, 0)
    );
    expect(UPSTREAM.verifiedCommit).toBe(UPSTREAM_MANIFEST.commit);
  });
});


describe('Research side ships real MixtapeTools files, not descriptions of them', () => {
  const research = JSON.parse(readFileSync(join(root, 'src/data/researchSide.json'), 'utf8')) as {
    meta: { repo: string; url: string; commit: string; author: string; license: string };
    items: Array<{
      id: string;
      kind: string;
      command: string;
      installCmd: string;
      sourcePath: string;
      files: Array<{ path: string; bytes: number; url: string; content: string }>;
    }>;
  };
  const script = readFileSync(join(root, 'scripts/build-research-side.mjs'), 'utf8');
  const pinned = new Map<string, string>();
  for (const m of script.matchAll(/'([^']+\.(?:md|sh|py))': '([0-9a-f]{40})'/g)) pinned.set(m[1], m[2]);

  it('is pinned to the MixtapeTools commit and credits its author', () => {
    expect(research.meta.repo).toBe('scunning1975/MixtapeTools');
    expect(research.meta.commit).toBe('9163a2e791db841870571598a70aaf6accd816f1');
    expect(research.meta.author).toBe('Scott Cunningham');
    expect(research.items.length).toBe(9);
  });

  it('every shipped file is byte-identical to the pinned upstream blob', () => {
    let files = 0;
    for (const item of research.items) {
      expect(item.files.length, item.id).toBeGreaterThan(0);
      expect(item.files.some((f) => f.path === item.sourcePath)).toBe(true);
      for (const f of item.files) {
        files += 1;
        const buf = Buffer.from(f.content, 'utf8');
        expect(buf.length, `${item.id} ${f.path}`).toBe(f.bytes);
        expect(f.bytes, f.path).toBeGreaterThan(200);
        const sha = createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
        expect(sha, `${f.path} does not match the pinned blob hash`).toBe(pinned.get(f.path));
        expect(f.url).toBe(`https://github.com/${research.meta.repo}/blob/${research.meta.commit}/${f.path}`);
      }
    }
    expect(files).toBe(19);
    expect(pinned.size).toBe(files);
  });

  it('install commands clone the real repository, not a package that does not exist', () => {
    for (const item of research.items) {
      expect(item.installCmd).toContain('git clone --depth 1 https://github.com/scunning1975/MixtapeTools.git');
      expect(item.installCmd.includes('aimirah')).toBe(false);
    }
  });

  it('the static catalog exposes the research side metadata', () => {
    const catalog = JSON.parse(readFileSync(join(publicDir, 'catalog.json'), 'utf8'));
    expect(catalog.researchSide.repo).toBe(research.meta.repo);
    expect(catalog.researchSide.commit).toBe(research.meta.commit);
    expect(catalog.researchSide.items.length).toBe(research.items.length);
    expect(readFileSync(join(publicDir, 'llms.txt'), 'utf8')).toContain('Side A · Research Kit');
  });
});
