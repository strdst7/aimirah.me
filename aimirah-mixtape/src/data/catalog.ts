import rawMeta from './catalog-meta.json';
import rawStats from './catalog-stats.json';
import {
  CatalogItem,
  ComponentTypePlural,
  CountryStat,
  MixtapeCollection,
  PluginMarketplace,
  SavedComponentRef,
  SkillSpectorResult,
  TrendingRankItem,
} from '../types/catalog';
import { TYPE_META } from '../components/Icons';

/**
 * Shell-safe upstream metadata (6 kB): provenance, full-catalogue counts and
 * plugin list. The 2,130 rows live in /catalog-index.json and are fetched at
 * runtime by {CatalogProvider} so the single-file bundle stays small.
 */
export interface CatalogMeta {
  upstream: string;
  license: string;
  author: string;
  commit: string;
  verifiedAt: string;
  snapshotDate: string;
  generatedAt: string;
  counts: Record<ComponentTypePlural | 'total' | 'plugins', number>;
  plugins: Record<
    string,
    { repo: string; commit: string; path: string; license: string; author: string; stars: number; description: string }
  >;
}

export const CATALOG_META = rawMeta as unknown as CatalogMeta;

/**
 * This site is a browser for the open-source claude-code-templates catalogue by
 * Daniel (San) Ávila (MIT). Install commands invoke that project's published CLI.
 * Rows are generated from the upstream git tree by scripts/build-catalog.mjs at
 * UPSTREAM.commit (see UPSTREAM.verifiedAt).
 */
export const UPSTREAM = {
  repo: CATALOG_META.upstream,
  url: `https://github.com/${CATALOG_META.upstream}`,
  rawBase: `https://raw.githubusercontent.com/${CATALOG_META.upstream}/${CATALOG_META.commit}/cli-tool/components`,
  treeBase: `https://github.com/${CATALOG_META.upstream}/tree/${CATALOG_META.commit}/cli-tool/components`,
  author: CATALOG_META.author,
  license: CATALOG_META.license,
  site: 'https://aitmpl.com',
  snapshotDate: CATALOG_META.snapshotDate,
  verifiedAt: CATALOG_META.verifiedAt,
  verifiedCommit: CATALOG_META.commit,
  generatedAt: CATALOG_META.generatedAt,
} as const;

/** Public URL this site is served from. Used for canonical, sitemap and machine-readable files. */
export const SITE_URL = 'https://aimirah-mixtape.vercel.app';

/** This site's own GitHub repository. Site-level GitHub links point here, not at the upstream. */
export const SITE_REPO = 'https://github.com/strdst7/aimirah-mixtape';
export const SITE_REPO_LABEL = 'strdst7/aimirah-mixtape';

export const CLI_PACKAGE = 'npx claude-code-templates@latest';

export const ASCII_BANNER = [
  ' █████╗ ██╗███╗   ███╗██╗██████╗  █████╗ ██╗  ██╗   ███╗   ███╗██╗██╗  ██╗████████╗ █████╗ ██████╗ ███████╗',
  '██╔══██╗██║████╗ ████║██║██╔══██╗██╔══██╗██║  ██║   ████╗ ████║██║╚██╗██╔╝╚══██╔══╝██╔══██╗██╔══██╗██╔════╝',
  '███████║██║██╔████╔██║██║██████╔╝███████║███████║   ██╔████╔██║██║ ╚███╔╝    ██║   ███████║██████╔╝█████╗  ',
  '██╔══██║██║██║╚██╔╝██║██║██╔══██╗██╔══██║██╔══██║   ██║╚██╔╝██║██║ ██╔██╗    ██║   ██╔══██║██╔═══╝ ██╔══╝  ',
  '██║  ██║██║██║ ╚═╝ ██║██║██║  ██║██║  ██║██║  ██║██╗██║ ╚═╝ ██║██║██╔╝ ██╗   ██║   ██║  ██║██║     ███████╗',
  '╚═╝  ╚═╝╚═╝╚═╝     ╚═╝╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝╚═╝     ╚═╝╚═╝╚═╝  ╚═╝   ╚═╝   ╚═╝  ╚═╝╚═╝     ╚══════╝',
].join('\n');

export function stripExt(pathOrName?: string): string {
  return (pathOrName ?? '').replace(/\.(md|json)$/i, '');
}

export function formatComponentTitle(name?: string): string {
  if (!name) return '';
  return name
    .replace(/\.(md|json)$/i, '')
    .replace(/[-_]/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((w) => {
      const upper = ['mcp', 'api', 'cli', 'ui', 'ux', 'sql', 'pr', 'ci', 'cd', 'aws', 'gcp', 'llm', 'ai', 'ssr', 'tdd', 'qa'];
      if (upper.includes(w.toLowerCase())) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');
}

export function buildSingleInstallCmd(item: { typePlural: ComponentTypePlural; path: string }): string {
  const meta = TYPE_META[item.typePlural] ?? TYPE_META.skills;
  return `${CLI_PACKAGE} ${meta.flag} ${stripExt(item.path)}`;
}

/**
 * Where the real file lives in the upstream repository. This site ships metadata
 * only; it never invents file contents. Skills and mods are folders (path has no
 * extension; SKILL.md / plugin.json inside), all other types are single files
 * whose path already carries its extension.
 */
export function buildUpstreamUrl(typePlural: ComponentTypePlural, relPath: string): string {
  if (typePlural === 'skills' || typePlural === 'mods') {
    return `${UPSTREAM.treeBase}/${typePlural}/${stripExt(relPath)}`;
  }
  return `${UPSTREAM.rawBase}/${typePlural}/${relPath}`;
}

export const ALL_TYPES: ComponentTypePlural[] = [
  'skills',
  'agents',
  'commands',
  'settings',
  'hooks',
  'mcps',
  'mods',
  'loops',
];

/** Slim row shape in public/catalog-index.json (empty/default fields omitted). */
export interface CatalogIndexRow {
  name: string;
  path: string;
  category: string;
  typePlural: ComponentTypePlural;
  description: string;
  author?: string;
  version?: string;
  license?: string;
  downloads?: number;
  skillspector?: SkillSpectorResult;
}

export interface CatalogIndexFile {
  generatedFrom: { commit: string; generatedAt: string };
  counts: Record<string, number>;
  rows: CatalogIndexRow[];
}

export function toCatalogItem(row: CatalogIndexRow): CatalogItem {
  return {
    name: row.name,
    path: row.path,
    category: row.category || 'general',
    type: TYPE_META[row.typePlural]?.singular ?? row.typePlural,
    typePlural: row.typePlural,
    // Description exactly as recorded upstream (frontmatter / JSON); empty when
    // upstream does not provide one — this site never invents component copy.
    description: row.description || '',
    author: row.author && row.author !== 'aimirah' ? row.author : '',
    version: row.version || '',
    license: row.license || 'MIT',
    downloads: Number(row.downloads || 0),
    skillspector: row.skillspector,
    upstreamUrl: buildUpstreamUrl(row.typePlural, row.path),
  };
}

export function catalogIndexUrl(baseUrl = '/'): string {
  return `${baseUrl.replace(/\/$/, '')}/catalog-index.json`;
}

export async function fetchCatalogIndex(baseUrl?: string): Promise<CatalogItem[]> {
  const res = await fetch(catalogIndexUrl(baseUrl));
  if (!res.ok) throw new Error(`catalog-index.json: HTTP ${res.status}`);
  const data = (await res.json()) as CatalogIndexFile;
  if (!Array.isArray(data.rows)) throw new Error('catalog-index.json: missing rows');
  return data.rows.map(toCatalogItem);
}

export function groupByType(items: CatalogItem[]): Record<ComponentTypePlural, CatalogItem[]> {
  const grouped = {} as Record<ComponentTypePlural, CatalogItem[]>;
  for (const t of ALL_TYPES) grouped[t] = [];
  for (const item of items) {
    if (grouped[item.typePlural]) grouped[item.typePlural].push(item);
  }
  return grouped;
}

// Generated by build-catalog.mjs from the full upstream tree at the pinned commit.
export const CATALOG_COUNTS: Record<ComponentTypePlural | 'plugins', number> = {
  skills: CATALOG_META.counts.skills,
  agents: CATALOG_META.counts.agents,
  commands: CATALOG_META.counts.commands,
  settings: CATALOG_META.counts.settings,
  hooks: CATALOG_META.counts.hooks,
  mcps: CATALOG_META.counts.mcps,
  mods: CATALOG_META.counts.mods,
  loops: CATALOG_META.counts.loops,
  plugins: CATALOG_META.counts.plugins,
};

/** Total browsable catalog size. Single source of truth for every UI claim. */
export const CATALOG_TOTAL = CATALOG_META.counts.total;

/** Preformatted for copy such as "2,130 components". */
export const CATALOG_TOTAL_LABEL = CATALOG_TOTAL.toLocaleString('en-US');

/**
 * Real plugins listed in the upstream catalogue (`cli-tool/components/plugins/<category>/<name>/source.json`).
 * Repo, commit, licence and stars were read from GitHub for each entry on UPSTREAM.verifiedAt.
 */
export const PLUGIN_MARKETPLACES: PluginMarketplace[] = Object.entries(CATALOG_META.plugins).map(
  ([name, meta]) => ({
    id: name.replace('/', '-'),
    name,
    repo: `https://github.com/${meta.repo}${meta.path ? `/tree/${meta.commit}/${meta.path}` : ''}`,
    author: meta.author || meta.repo.split('/')[0],
    description: meta.description,
    stars: meta.stars,
    pluginCount: 1,
    tags: [name.split('/')[0], meta.license].filter(Boolean),
    installCmd: `${CLI_PACKAGE} --plugin ${name}`,
    license: meta.license,
    verifiedAt: UPSTREAM.verifiedAt,
  })
);

const toRef = (c: CatalogItem | undefined): SavedComponentRef | null =>
  c
    ? { name: c.name, path: c.path, category: c.category, typePlural: c.typePlural }
    : null;

/** Two starter mixtapes, seeded from the loaded rows (same ids/copy as before). */
export function buildCollections(byType: Record<ComponentTypePlural, CatalogItem[]>): MixtapeCollection[] {
  const pick = (...items: Array<CatalogItem | undefined>) =>
    items.map(toRef).filter((x): x is SavedComponentRef => Boolean(x));
  return [
    {
      id: 'side-a-fullstack',
      name: 'Side A · Full-Stack Shipper',
      sideLabel: 'SIDE A · 90 MIN',
      description: 'A starter mix: see the item list for exactly which four components it contains.',
      accentColor: '#d57455',
      createdAt: '2026-10-01',
      items: pick(
        byType.skills?.[0],
        byType.agents?.[0],
        byType.commands?.[0],
        byType.mcps?.[0]
      ),
    },
    {
      id: 'side-b-secops',
      name: 'Side B · Security & Guardrails',
      sideLabel: 'SIDE B · 60 MIN',
      description: 'A guardrails starter mix: see the item list for exactly which four components it contains.',
      accentColor: '#5e6ad2',
      createdAt: '2026-10-10',
      items: pick(
        byType.agents?.[1],
        byType.hooks?.[0],
        byType.settings?.[0],
        byType.loops?.[0]
      ),
    },
  ];
}

const stats = rawStats as unknown as {
  snapshotDate: string;
  trending: {
    lastUpdated: string;
    globalStats: {
      totalComponents: number;
      totalDownloads: number;
      monthlyDownloads: number;
      weeklyDownloads: number;
      todayDownloads: number;
      totalCountries: number;
    };
    topCountries: CountryStat[];
    trending: Record<string, TrendingRankItem[]>;
    chartData: {
      dates: string[];
      series: Record<string, number[]>;
    };
  } | null;
};

export const TRENDING_DATA = stats.trending;

export function lookupCatalogItem(
  rows: CatalogItem[],
  nameOrPath: string,
  preferredType?: ComponentTypePlural
): CatalogItem | undefined {
  const clean = stripExt(nameOrPath).toLowerCase();
  const match = (item: CatalogItem) =>
    stripExt(item.path).toLowerCase() === clean ||
    stripExt(item.name).toLowerCase() === clean ||
    stripExt(item.path).toLowerCase().endsWith(`/${clean}`);
  if (preferredType) {
    const preferred = rows.find((r) => r.typePlural === preferredType && match(r));
    if (preferred) return preferred;
  }
  return rows.find(match);
}
