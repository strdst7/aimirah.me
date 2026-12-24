import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';

import {
  CATALOG_TOTAL,
  CLI_PACKAGE,
  PLUGIN_MARKETPLACES,
  SITE_URL,
  UPSTREAM,
  buildSingleInstallCmd,
  groupByType,
  toCatalogItem,
} from '../aimirah-mixtape/src/data/catalog';
import type { CatalogIndexFile } from '../aimirah-mixtape/src/data/catalog';
import { getPagerRange } from '../aimirah-mixtape/src/lib/pager';
import { rankSearchResults } from '../aimirah-mixtape/src/lib/search';

const root = resolve(__dirname, '../aimirah-mixtape');
const publicDir = join(root, 'public');
const srcDir = join(root, 'src');

const UPSTREAM_MANIFEST = JSON.parse(
  readFileSync(join(root, 'src/data/upstream-manifest.json'), 'utf8')
) as {
  upstream: string;
  commit: string;
  verifiedAt: string;
  snapshotDate: string;
  components: Record<string, Record<string, string>>;
  plugins: Record<
    string,
    { repo: string; commit: string; license: string; author: string; stars: number; description: string }
  >;
};

// Runtime rows come from the payload the page actually fetches.
const INDEX_FILE = JSON.parse(
  readFileSync(join(publicDir, 'catalog-index.json'), 'utf8')
) as CatalogIndexFile;
const ALL_CATALOG_ITEMS = INDEX_FILE.rows.map(toCatalogItem);
const CATALOG_BY_TYPE = groupByType(ALL_CATALOG_ITEMS);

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


describe('Phase 2: the shell fetches the catalogue at runtime inside the bundle budget', () => {
  it('no file under src/ imports the heavy generated datasets statically', () => {
    const forbidden = ['catalog-data.json', 'upstream-manifest.json', 'researchSide.json'];
    for (const file of walk(srcDir)) {
      const text = readFileSync(file, 'utf8');
      for (const token of forbidden) {
        expect(text.includes(token), `${file} imports ${token}`).toBe(false);
      }
    }
  });

  it('public/catalog-index.json carries all 2,130 slim rows without content or upstreamUrl', () => {
    expect(INDEX_FILE.rows.length).toBe(CATALOG_TOTAL);
    expect(INDEX_FILE.rows.length).toBe(2130);
    for (const row of INDEX_FILE.rows) {
      expect(typeof row.name).toBe('string');
      expect(typeof row.path).toBe('string');
      expect(typeof row.description).toBe('string');
      expect(FLAG_BY_TYPE[row.typePlural]).toBeTruthy();
      const asAny = row as unknown as Record<string, unknown>;
      expect(asAny.content).toBeUndefined();
      expect(asAny.upstreamUrl).toBeUndefined();
    }
  });

  it('public/research-side.json exposes the 9 hashed Research Kit items', () => {
    const side = JSON.parse(readFileSync(join(publicDir, 'research-side.json'), 'utf8')) as {
      meta: { repo: string; commit: string };
      items: Array<{ files: Array<{ path: string; bytes: number; url: string }> }>;
    };
    expect(side.items.length).toBe(9);
    expect(side.items.reduce((n, i) => n + i.files.length, 0)).toBe(19);
    expect(side.meta.repo).toBe('scunning1975/MixtapeTools');
    expect(side.meta.commit).toBe('9163a2e791db841870571598a70aaf6accd816f1');
  });

  it('built shell and runtime catalogue stay within budget', () => {
    const idx = statSync(join(publicDir, 'catalog-index.json')).size;
    expect(idx).toBeLessThanOrEqual(1.5 * 1024 * 1024);
    const distIndex = join(root, 'dist/index.html');
    if (existsSync(distIndex)) {
      // HTML payload size audit: the document itself stays tiny; JS and CSS are
      // content-hashed external files under dist/assets/.
      expect(statSync(distIndex).size).toBeLessThanOrEqual(24 * 1024);
      const built = readFileSync(distIndex, 'utf8');
      expect(built).toMatch(/<script type="module"[^>]*src="\/assets\/[^"]+\.js"/);
      expect(built).toMatch(/<link rel="stylesheet"[^>]*href="\/assets\/[^"]+\.css"/);
      const inline = [...built.matchAll(/<script\b(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/gi)];
      expect(Math.max(0, ...inline.map((m) => m[1].length))).toBeLessThanOrEqual(2 * 1024);
      expect([...built.matchAll(/<style\b/g)].length).toBe(0);
    }
  });

    it('App shows loading and error states and ResearchView loads its own payload', () => {
    const app = readFileSync(join(srcDir, 'App.tsx'), 'utf8');
    expect(app).toContain('Loading');
    expect(app).toContain('Could not load the catalogue.');
    expect(app).toContain('reloadCatalog');
    const research = readFileSync(join(srcDir, 'components/ResearchView.tsx'), 'utf8');
    expect(research).not.toContain("from '../data/researchSide.json'");
    expect(research).toContain("fetch('/research-side.json')");
    expect(research).toContain('Loading Research Kit');
    expect(research).toContain('Could not load the Research Kit.');
  });
});

describe('Phase 2 UI: snapshot honesty, windowed pager, ranked search', () => {
  it('removes the snapshot-only min-downloads filter and defaults to name sort', () => {
    const grid = readFileSync(join(srcDir, 'components/ComponentGrid.tsx'), 'utf8');
    expect(grid.includes('minDownloads')).toBe(false);
    expect(grid).toContain("useState<'downloads' | 'name'>('name')");
    expect(grid).toContain('Top downloads (snapshot)');
    expect(grid).toContain('Name (A–Z)');
  });

  it('labels snapshot-only numbers visibly in every affected view', () => {
    for (const file of [
      'components/HomeStats.tsx',
      'components/SkillSpectorBadge.tsx',
      'components/ComponentDetailView.tsx',
      'components/SecondaryViews.tsx',
      'components/ComponentGrid.tsx',
    ]) {
      expect(readFileSync(join(srcDir, file), 'utf8'), file).toContain('Snapshot ·');
    }
    const badge = readFileSync(join(srcDir, 'components/SkillSpectorBadge.tsx'), 'utf8');
    expect(badge).toContain('if (!result) return null;');
  });

  it('windowed pager keeps at most five page buttons around the current page', () => {
    expect(getPagerRange(1, 89)).toEqual([1, 2, 3, 4, 5]);
    expect(getPagerRange(45, 89)).toEqual([43, 44, 45, 46, 47]);
    expect(getPagerRange(89, 89)).toEqual([85, 86, 87, 88, 89]);
    expect(getPagerRange(3, 4)).toEqual([1, 2, 3, 4]);
    const grid = readFileSync(join(srcDir, 'components/ComponentGrid.tsx'), 'utf8');
    expect(grid).toContain('const PAGE_SIZE = 24;');
    expect(grid).toContain('Page {page} of {totalPages}');
    expect(grid.includes('Array.from({ length: totalPages }')).toBe(false);
    expect(grid).toContain('Filter by category');
    expect(grid.includes('categories.slice(0, 12)')).toBe(false);
  });

  it('ranks name-prefix matches above description-only matches and caps at 24', () => {
    const mk = (name: string, description: string, path: string, downloads = 0) => ({
      name,
      path,
      category: 'general',
      type: 'skill',
      typePlural: 'skills' as const,
      description,
      downloads,
      upstreamUrl: 'https://github.com/x/y',
    });
    const rows = [
      mk('zeta', 'mentions linter deep in the description', 'zeta/SKILL.md', 9999),
      mk('linter-pro', 'name prefix match', 'linter-pro/SKILL.md', 1),
      mk('my-linter', 'name include match', 'my-linter/SKILL.md', 500),
    ];
    const ranked = rankSearchResults(rows, 'lint');
    expect(ranked.map((r) => r.name)).toEqual(['linter-pro', 'my-linter', 'zeta']);
    const many = Array.from({ length: 40 }, (_, i) =>
      mk(`agent-${i}`, 'test agent', `a/agent-${i}.md`)
    );
    expect(rankSearchResults(many, 'agent').length).toBe(24);
    expect(rankSearchResults(rows, 'LINT').length).toBe(3);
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

describe('Side B · Thirty Agents', () => {
  interface ThirtyChapter {
    n: number;
    title: string;
    part: string;
    summary: string;
    simplest: string;
    result: string;
    verdictKind: string;
    verdictNote: string;
    codeName: string;
    codePath: string;
    codeUrl: string;
    runPath: string | null;
    runNote: string | null;
    data: string | null;
    spent: string | null;
    figure: string | null;
    figureUrl: string | null;
  }
  interface ThirtyFile {
    meta: {
      repo: string;
      url: string;
      commit: string;
      author: string;
      license: string;
      readmeBlob: string;
      readmeUrl: string;
      builtAt: string;
      note: string;
      atGlance: Record<string, string>;
    };
    items: ThirtyChapter[];
  }

  const COMMIT = '8e681bacb117101d347eee69de1596be0e5c2b76';
  const BLOB_BASE = `https://github.com/FareedKhan-dev/thirty-agents/blob/${COMMIT}`;
  const thirty = JSON.parse(
    readFileSync(join(root, 'src/data/thirtyAgents.json'), 'utf8')
  ) as ThirtyFile;

  it('holds the 30 chapters in order from the pinned README commit', () => {
    expect(thirty.items.length).toBe(30);
    expect(thirty.items.map((i) => i.n)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(thirty.meta.repo).toBe('FareedKhan-dev/thirty-agents');
    expect(thirty.meta.commit).toBe(COMMIT);
    expect(thirty.meta.readmeUrl).toBe(`${BLOB_BASE}/README.md`);
    expect(thirty.meta.license).toContain('MIT');
    expect(thirty.meta.author).toBe('Fareed Khan');
    for (const item of thirty.items) {
      expect(item.title.length, `chapter ${item.n}`).toBeGreaterThan(3);
      expect(item.part, `chapter ${item.n}`).toMatch(/^Part [A-Z] · /);
      expect(item.summary.length, `chapter ${item.n}`).toBeGreaterThan(20);
      expect(item.simplest.length, `chapter ${item.n}`).toBeGreaterThan(3);
      expect(item.result.length, `chapter ${item.n}`).toBeGreaterThan(3);
      expect(item.verdictNote.length, `chapter ${item.n}`).toBeGreaterThan(10);
      expect(item.data, `chapter ${item.n}`).toBeTruthy();
      expect(item.spent, `chapter ${item.n}`).toMatch(/\$/);
    }
  });

  it('reproduces the README verdict tally and invents no verdicts', () => {
    const tally: Record<string, number> = {};
    for (const item of thirty.items) tally[item.verdictKind] = (tally[item.verdictKind] ?? 0) + 1;
    // README "At a glance" table: 10 ahead, 13 same result, 6 trade-off, 1 behind.
    expect(tally).toEqual({ ahead: 10, 'same result': 13, 'trade-off': 6, behind: 1 });
    for (const item of thirty.items) {
      expect(['ahead', 'same result', 'trade-off', 'behind']).toContain(item.verdictKind);
    }
  });

  it('links every chapter to the real file at the pinned commit, never to a copy on this site', () => {
    for (const item of thirty.items) {
      expect(item.codePath, `chapter ${item.n}`).toMatch(/^agents30\/agents\/a\d\d_[a-z0-9_]+\.py$/);
      expect(item.codeUrl).toBe(`${BLOB_BASE}/${item.codePath}`);
      expect(item.codeName).toBe(item.codePath.split('/').pop());
      if (item.runPath) {
        expect(item.runPath, `chapter ${item.n}`).toMatch(/^scripts\/run_ch\d\d\.py$/);
      } else {
        expect(item.runNote, `chapter ${item.n}`).toBeTruthy();
      }
      if (item.figure) {
        expect(item.figureUrl).toBe(`${BLOB_BASE}/${item.figure}`);
      }
      expect(item.codeUrl.includes('aimirah')).toBe(false);
    }
  });

  it('ships the same data as /thirty-agents.json and embeds no course source text', () => {
    expect(JSON.parse(readFileSync(join(publicDir, 'thirty-agents.json'), 'utf8'))).toEqual(thirty);
    // The dataset carries README metadata only; no Python source is inlined.
    const raw = readFileSync(join(root, 'src/data/thirtyAgents.json'), 'utf8');
    expect(raw).not.toMatch(/\bimport (os|sys|json|asyncio)\b/);
    expect(raw).not.toContain('def main(');
  });

  it('exposes Side B in catalog.json, llms.txt and openapi.json, and routes it in the app', () => {
    const catalog = JSON.parse(readFileSync(join(publicDir, 'catalog.json'), 'utf8'));
    expect(catalog.thirtyAgents.repo).toBe(thirty.meta.repo);
    expect(catalog.thirtyAgents.commit).toBe(COMMIT);
    expect(catalog.thirtyAgents.items.length).toBe(30);
    expect(catalog.thirtyAgents.items[0].codeUrl).toBe(thirty.items[0].codeUrl);

    const llms = readFileSync(join(publicDir, 'llms.txt'), 'utf8');
    expect(llms).toContain('Side B · Thirty Agents (30 architectures)');
    expect(llms).toContain('FareedKhan-dev/thirty-agents@8e681ba');

    const openapi = JSON.parse(readFileSync(join(publicDir, 'openapi.json'), 'utf8'));
    expect(Object.keys(openapi.paths)).toContain('/thirty-agents.json');

    const app = readFileSync(join(srcDir, 'App.tsx'), 'utf8');
    expect(app).toContain("route.view === 'agents30' && <ThirtyAgentsView");
    expect(app).toContain("route.view !== 'agents30'");
    expect(readFileSync(join(srcDir, 'types/catalog.ts'), 'utf8')).toContain("| { view: 'agents30' }");
    expect(readFileSync(join(srcDir, 'components/ThirtyAgentsView.tsx'), 'utf8')).toContain(
      "fetch('/thirty-agents.json')"
    );
  });

  it('the generator refuses to build from a README that drifted from the pinned blob', () => {
    const dir = mkdtempSync(join(tmpdir(), 'thirty-agents-'));
    try {
      const drifted = join(dir, 'README.md');
      writeFileSync(drifted, readFileSync(join(root, 'scripts/build-thirty-agents.mjs'), 'utf8'));
      let failed = false;
      try {
        execFileSync(process.execPath, [join(root, 'scripts/build-thirty-agents.mjs')], {
          cwd: root,
          env: { ...process.env, THIRTY_AGENTS_README: drifted },
          stdio: 'pipe',
        });
      } catch {
        failed = true;
      }
      expect(failed).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('Jobs view removed and source link points at this repo', () => {
  const read = (rel: string) => readFileSync(join(srcDir, rel), 'utf8');

  it('nothing routes to or renders a jobs view', () => {
    const app = read('App.tsx');
    expect(app).not.toContain("view: 'jobs'");
    expect(app).not.toContain('JobsView');
    expect(app).not.toContain('JobsSidebar');
    expect(app).not.toContain('selectedJob');
    expect(read('types/catalog.ts')).not.toContain("view: 'jobs'");
    expect(read('components/SecondaryViews.tsx')).not.toContain('JobsView');
    expect(read('components/SecondaryViews.tsx')).not.toContain('JobsSidebar');
    expect(read('components/HomeStats.tsx')).not.toContain('Open Roles');
    expect(read('components/HomeStats.tsx')).not.toContain('JOBS_DATA');
    expect(read('data/catalog.ts')).not.toContain('JOBS_DATA');
  });

  it('every site-level GitHub link points at strdst7/aimirah-mixtape, not the upstream or aimirah.me', () => {
    const data = read('data/catalog.ts');
    expect(data).toContain("export const SITE_REPO = 'https://github.com/strdst7/aimirah-mixtape'");
    // The sidebar GitHub item, the top-bar GitHub button and the footer source link all use SITE_REPO.
    const app = read('App.tsx');
    expect(app.match(/href=\{SITE_REPO\}/g)?.length).toBe(2);
    expect(app).not.toContain('href={UPSTREAM.url}');
    const grid = read('components/ComponentGrid.tsx');
    expect(grid).toContain('href={SITE_REPO}');
    // The old 'GitHub (upstream)' footer link is gone; App.tsx links to no other repo.
    expect(app).not.toContain('GitHub (upstream)');
    expect(app).not.toContain('UPSTREAM.url');
    // No source file may still send people to the old monorepo path.
    const files = ['App.tsx', 'components/ComponentGrid.tsx', 'components/SecondaryViews.tsx'];
    for (const f of files) expect(read(f), f).not.toContain('aimirah.me');
  });
});

describe('Crawlable page shell in index.html', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const visibleText = (doc: string) =>
    doc
      .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  it('renders a single benefit-led H1 of 20–90 characters inside the shell', () => {
    expect(html).toContain('<!-- shell:start -->');
    expect(html).toContain('<!-- shell:end -->');
    const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => m[1].trim());
    expect(h1s).toEqual(['Mix 2,130 Claude Code components into one install command']);
    expect(h1s[0].length).toBeGreaterThanOrEqual(20);
    expect(h1s[0].length).toBeLessThanOrEqual(90);
  });

  it('puts real copy in the raw HTML for crawlers and no-JS readers', () => {
    const text = visibleText(html);
    const words = text.match(/[A-Za-z0-9][A-Za-z0-9'.,/%:-]*/g) ?? [];
    expect(words.length).toBeGreaterThanOrEqual(600);
    for (const phrase of ['2,130', '931 skills', 'How it works', 'What you can browse', 'Who it is for', 'How the install command works', 'Research Kit', 'Thirty Agents', 'Data and provenance', 'Common questions', 'claude-code-templates', '.claude/skills', '.mcp.json']) {
      expect(text, phrase).toContain(phrase);
    }
    // Short sentences: no sentence runs past 30 words.
    for (const s of text.split(/[.!?]+/).filter((x) => x.trim())) {
      expect(s.trim().split(/\s+/).length, s).toBeLessThanOrEqual(30);
    }
  });

    it('describes the page in head metadata', () => {
    const desc = html.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1] ?? '';
    expect(desc.length).toBeGreaterThanOrEqual(70);
    expect(desc.length).toBeLessThanOrEqual(180);
    expect(desc).toContain('2,130');
    expect(html).toMatch(/<title>[^<]*aimirah\.mixtape[^<]*<\/title>/);
    expect(html).toContain('<link rel="canonical" href="https://aimirah-mixtape.vercel.app/" />');
  });

  it('uses specific CTA link text, never generic filler', () => {
    const labels = [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({
      href: m[1],
      label: m[2].replace(/<[^>]+>/g, '').trim(),
    }));
    expect(labels.length).toBeGreaterThanOrEqual(7);
    for (const { label } of labels) {
      expect(label.length, label).toBeGreaterThan(6);
      expect(label.toLowerCase(), label).not.toMatch(/^(click here|learn more|read more|more|here)$/);
    }
    const hrefs = labels.map((l) => l.href);
    for (const h of ['/catalog.json', '/llms.txt', '/research-side.json', '/thirty-agents.json', '/openapi.json', '/catalog-index.json', 'https://github.com/strdst7/aimirah-mixtape']) {
      expect(hrefs, h).toContain(h);
    }
  });

  it('matches the H1 shown by the app', () => {
    const app = readFileSync(join(srcDir, 'App.tsx'), 'utf8');
    expect(app).toContain('Mix {CATALOG_TOTAL_LABEL} Claude Code components into one install command.');
  });

  it('the shell generator is idempotent', () => {
    execFileSync(process.execPath, [join(root, 'scripts/prerender-shell.mjs')], { cwd: root, stdio: 'pipe' });
    expect(readFileSync(join(root, 'index.html'), 'utf8')).toBe(html);
  });
});

describe('Trust signals and security headers', () => {
  const readPage = (name: string) => readFileSync(join(publicDir, name), 'utf8');

  it('ships standalone privacy, terms and contact pages with real content', () => {
    const expectPage = (file: string, title: string, canonical: string, mustMention: string[]) => {
      const html = readPage(file);
      expect(html).toMatch(new RegExp(`<h1>${title}</h1>`));
      expect(html).toContain(`<link rel="canonical" href="${canonical}" />`);
      expect(html).toMatch(/<meta name="description" content="[^"]{60,180}" \/>/);
      expect(html).toContain('href="/"');
      for (const href of ['/privacy', '/terms', '/contact']) expect(html).toContain(`href="${href}"`);
      for (const phrase of mustMention) expect(html).toContain(phrase);
    };
    expectPage('privacy.html', 'Privacy policy', 'https://aimirah-mixtape.vercel.app/privacy', ['localStorage', 'Vercel', 'analytics', 'Google Fonts']);
    expectPage('terms.html', 'Terms of use', 'https://aimirah-mixtape.vercel.app/terms', ['no warranty', 'not affiliated', 'Apache-2.0', 'Third-party code']);
    expectPage('contact.html', 'Contact', 'https://aimirah-mixtape.vercel.app/contact', ['https://github.com/strdst7/aimirah-mixtape/issues', 'issue tracker']);
  });

  it('links privacy, terms and contact from the HTML shell footer', () => {
    const html = readFileSync(join(root, 'index.html'), 'utf8');
    const footer = html.slice(html.indexOf('<footer>'), html.indexOf('</footer>'));
    for (const [href, label] of [['/privacy', 'Privacy policy'], ['/terms', 'Terms of use'], ['/contact', 'Contact']]) {
      expect(footer).toContain(`<a href="${href}">${label}</a>`);
    }
    const grid = readFileSync(join(srcDir, 'components/ComponentGrid.tsx'), 'utf8');
    for (const href of ['/privacy', '/terms', '/contact']) expect(grid).toContain(`href="${href}"`);
  });

  it('lists the trust pages in the generated sitemap', () => {
    const sitemap = readPage('sitemap.xml');
    for (const path of ['/privacy', '/terms', '/contact']) {
      expect(sitemap).toContain(`<loc>https://aimirah-mixtape.vercel.app${path}</loc>`);
    }
  });

  it('sets Referrer-Policy, Permissions-Policy and frame protections in vercel.json', () => {
    const cfg = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8')) as {
      cleanUrls: boolean;
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
    expect(cfg.cleanUrls).toBe(true);
    const all = cfg.headers.filter((h) => h.source === '/(.*)').flatMap((h) => h.headers);
    const get = (key: string) => all.find((h) => h.key === key)?.value ?? '';
    expect(get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    const pp = get('Permissions-Policy');
    for (const feature of ['camera=()', 'microphone=()', 'geolocation=()', 'payment=()', 'usb=()']) {
      expect(pp).toContain(feature);
    }
    expect(get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(get('Content-Security-Policy')).toContain("frame-ancestors 'self'");
    expect(get('X-Content-Type-Options')).toBe('nosniff');
    expect(cfg.headers.some((h) => h.source === '/assets/(.*)' && h.headers.some((x) => x.key === 'Cache-Control' && x.value.includes('immutable')))).toBe(true);
  });
});

describe('Skip-to-content link', () => {
  it('is the first focusable element in the raw HTML shell and targets main', () => {
    const html = readFileSync(join(root, 'index.html'), 'utf8');
    expect(html).toContain('<a class="skip-link" href="#main-content">Skip to main content</a>');
    expect(html).toContain('<main id="main-content"');
    const firstAnchor = html.match(/<a\b[^>]*href="([^"]+)"/);
    expect(firstAnchor?.[1]).toBe('#main-content');
    // skip link comes before the header and the first heading
    expect(html.indexOf('href="#main-content"')).toBeLessThan(html.indexOf('<h1'));
  });

  it('is rendered by the app and revealed by keyboard focus styles', () => {
    const app = readFileSync(join(srcDir, 'App.tsx'), 'utf8');
    expect(app).toContain('<a className="skip-link" href="#main-content">Skip to main content</a>');
    expect(app).toContain('id="main-content"');
    const css = readFileSync(join(srcDir, 'index.css'), 'utf8');
    expect(css).toMatch(/\.skip-link\s*\{[^}]*position:\s*fixed/s);
    expect(css).toMatch(/\.skip-link:focus[^{]*\{[^}]*transform:\s*none/s);
    expect(css).toMatch(/\.skip-link:focus[^{]*\{[^}]*opacity:\s*1/s);
    expect(css).not.toMatch(/\.skip-link\s*\{[^}]*display:\s*none/s);
  });
});

describe('Structured data (JSON-LD)', () => {
  it('index.html carries valid Organization, WebSite and FAQPage JSON-LD matching visible copy', () => {
    const html = readFileSync(join(root, 'index.html'), 'utf8');
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    expect(blocks.length).toBe(1);
    const data = JSON.parse(blocks[0][1]) as {
      '@context': string;
      '@graph': Array<Record<string, unknown>>;
    };
    expect(data['@context']).toBe('https://schema.org');
    const types = data['@graph'].map((g) => g['@type']);
    expect(types).toEqual(['Organization', 'WebSite', 'FAQPage']);
    const org = data['@graph'][0] as { name: string; url: string; sameAs: string[] };
    expect(org.name).toBe('aimirah.mixtape');
    expect(org.url).toBe('https://aimirah-mixtape.vercel.app/');
    expect(org.sameAs).toContain('https://github.com/strdst7/aimirah-mixtape');
    const site = data['@graph'][1] as { name: string; description: string; inLanguage: string };
    expect(site.description).toBe('Mix 2,130 Claude Code components into one install command.');
    expect(site.inLanguage).toBe('en');
    const faq = data['@graph'][2] as {
      mainEntity: Array<{ '@type': string; name: string; acceptedAnswer: { '@type': string; text: string } }>;
    };
    expect(faq.mainEntity.length).toBe(5);
    for (const q of faq.mainEntity) {
      expect(q['@type']).toBe('Question');
      expect(q.acceptedAnswer['@type']).toBe('Answer');
      // Each question and answer is visible in the HTML shell as well.
      expect(html).toContain(q.name);
      expect(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).toContain(q.acceptedAnswer.text.slice(0, 40));
    }
  });

  it('privacy, terms and contact pages carry WebPage JSON-LD with canonical URLs', () => {
    for (const slug of ['privacy', 'terms', 'contact']) {
      const html = readFileSync(join(publicDir, `${slug}.html`), 'utf8');
      const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
      expect(m, slug).toBeTruthy();
      const data = JSON.parse(m![1]) as { '@graph': Array<Record<string, unknown>> };
      const page = data['@graph'].find((g) => g['@type'] === 'WebPage')!;
      expect(page.url).toBe(`https://aimirah-mixtape.vercel.app/${slug}`);
      expect(data['@graph'].some((g) => g['@type'] === 'Organization' && g.name === 'aimirah.mixtape')).toBe(true);
    }
  });
});
