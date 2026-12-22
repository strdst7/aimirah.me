import { describe, expect, it } from 'vitest';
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
