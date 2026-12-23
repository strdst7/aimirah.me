import rawData from './catalog-data.json';
import rawStats from './catalog-stats.json';
import rawManifest from './upstream-manifest.json';
import {
  CatalogItem,
  ComponentTypePlural,
  CountryStat,
  JobPosting,
  MixtapeCollection,
  PluginMarketplace,
  TrendingRankItem,
  UpstreamManifest,
} from '../types/catalog';
import { TYPE_META } from '../components/Icons';

export const UPSTREAM_MANIFEST = rawManifest as unknown as UpstreamManifest;

/**
 * This site is a browser for the open-source claude-code-templates catalogue by
 * Daniel (San) Ávila (MIT). Install commands invoke that project's published CLI.
 * Rows are generated from the upstream git tree by scripts/build-catalog.mjs at
 * UPSTREAM.commit (see UPSTREAM.verifiedAt).
 */
export const UPSTREAM = {
  repo: UPSTREAM_MANIFEST.upstream,
  url: `https://github.com/${UPSTREAM_MANIFEST.upstream}`,
  rawBase: `https://raw.githubusercontent.com/${UPSTREAM_MANIFEST.upstream}/${UPSTREAM_MANIFEST.commit}/cli-tool/components`,
  treeBase: `https://github.com/${UPSTREAM_MANIFEST.upstream}/tree/${UPSTREAM_MANIFEST.commit}/cli-tool/components`,
  author: 'Daniel (San) Ávila',
  license: 'MIT',
  site: 'https://aitmpl.com',
  snapshotDate: UPSTREAM_MANIFEST.snapshotDate,
  verifiedAt: UPSTREAM_MANIFEST.verifiedAt,
  verifiedCommit: UPSTREAM_MANIFEST.commit,
  generatedAt: (rawData as unknown as { generatedFrom?: { generatedAt?: string } }).generatedFrom?.generatedAt ?? UPSTREAM_MANIFEST.verifiedAt,
} as const;

/** Public URL this site is served from. Used for canonical, sitemap and machine-readable files. */
export const SITE_URL = 'https://aimirah-mixtape.vercel.app';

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
 * only; it never invents file contents. Skills are folders (SKILL.md inside),
 * most other types are single .md / .json files.
 */
export function buildUpstreamUrl(typePlural: ComponentTypePlural, relPath: string): string {
  if (typePlural === 'skills' || typePlural === 'mods') {
    return `${UPSTREAM.treeBase}/${typePlural}/${stripExt(relPath)}`;
  }
  const manifestPath = UPSTREAM_MANIFEST.components?.[typePlural]?.[relPath];
  if (!manifestPath) return `${UPSTREAM.treeBase}/${typePlural}`;
  return `${UPSTREAM.rawBase}/${typePlural}/${manifestPath}`;
}

const ALL_TYPES: ComponentTypePlural[] = [
  'skills',
  'agents',
  'commands',
  'settings',
  'hooks',
  'mcps',
  'mods',
  'loops',
];

const data = rawData as unknown as {
  counts: Record<string, number>;
  byType: Record<ComponentTypePlural, Array<Record<string, unknown>>>;
};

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
  jobs: {
    totalJobs: number;
    jobs: JobPosting[];
  } | null;
};

export const CATALOG_BY_TYPE: Record<ComponentTypePlural, CatalogItem[]> = {} as Record<
  ComponentTypePlural,
  CatalogItem[]
>;

for (const t of ALL_TYPES) {
  const rawList = data.byType?.[t] ?? [];
  CATALOG_BY_TYPE[t] = rawList.map((raw) => {
    const path = String(raw.path || raw.name || '');
    const rawContent = raw.content ? String(raw.content) : undefined;
    return {
      name: String(raw.name || ''),
      path,
      category: String(raw.category || 'general'),
      type: String(raw.type || TYPE_META[t].singular),
      typePlural: t,
      // Description exactly as recorded upstream (frontmatter / JSON); empty when
      // upstream does not provide one — this site never invents component copy.
      description: String(raw.description || ''),
      // Author as recorded upstream (frontmatter / JSON). The inherited snapshot
      // pre-labelled rows with this site's own name; those labels were discarded
      // rather than passed off as authorship. Empty string means "see the upstream file".
      author: raw.author && raw.author !== 'aimirah' ? String(raw.author) : '',
      version: String(raw.version || ''),
      license: String(raw.license || 'MIT'),
      downloads: Number(raw.downloads || 0),
      skillspector: raw.skillspector as CatalogItem['skillspector'],
      upstreamUrl: buildUpstreamUrl(t, path),
      content: rawContent,
    };
  });
}

export const ALL_CATALOG_ITEMS: CatalogItem[] = ALL_TYPES.flatMap((t) => CATALOG_BY_TYPE[t]);

// Derived from the generated rows in catalog-data.json, so on-page counts can
// never drift from what the catalog can really browse/search.
export const CATALOG_COUNTS: Record<ComponentTypePlural | 'plugins', number> = {
  skills: CATALOG_BY_TYPE.skills.length,
  agents: CATALOG_BY_TYPE.agents.length,
  commands: CATALOG_BY_TYPE.commands.length,
  settings: CATALOG_BY_TYPE.settings.length,
  hooks: CATALOG_BY_TYPE.hooks.length,
  mcps: CATALOG_BY_TYPE.mcps.length,
  mods: CATALOG_BY_TYPE.mods.length,
  loops: CATALOG_BY_TYPE.loops.length,
  plugins: Object.keys(UPSTREAM_MANIFEST.plugins).length,
};

/** Total browsable catalog size. Single source of truth for every UI claim. */
export const CATALOG_TOTAL = ALL_TYPES.reduce(
  (sum, t) => sum + CATALOG_BY_TYPE[t].length,
  0
);

/** Preformatted for copy such as "2,130 components". */
export const CATALOG_TOTAL_LABEL = CATALOG_TOTAL.toLocaleString('en-US');

/**
 * Real plugins listed in the upstream catalogue (`cli-tool/components/plugins/<category>/<name>/source.json`).
 * Repo, commit, licence and stars were read from GitHub for each entry on UPSTREAM.verifiedAt.
 */
export const PLUGIN_MARKETPLACES: PluginMarketplace[] = Object.entries(UPSTREAM_MANIFEST.plugins).map(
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

export const INITIAL_COLLECTIONS: MixtapeCollection[] = [
  {
    id: 'side-a-fullstack',
    name: 'Side A · Full-Stack Shipper',
    sideLabel: 'SIDE A · 90 MIN',
    description: 'A starter mix: see the item list for exactly which four components it contains.',
    accentColor: '#d57455',
    createdAt: '2026-10-01',
    items: [
      CATALOG_BY_TYPE.skills[0],
      CATALOG_BY_TYPE.agents[0],
      CATALOG_BY_TYPE.commands[0],
      CATALOG_BY_TYPE.mcps[0],
    ]
      .filter(Boolean)
      .map((c) => ({
        name: c.name,
        path: c.path,
        category: c.category,
        typePlural: c.typePlural,
      })),
  },
  {
    id: 'side-b-secops',
    name: 'Side B · Security & Guardrails',
    sideLabel: 'SIDE B · 60 MIN',
    description: 'A guardrails starter mix: see the item list for exactly which four components it contains.',
    accentColor: '#5e6ad2',
    createdAt: '2026-10-10',
    items: [
      CATALOG_BY_TYPE.agents[1],
      CATALOG_BY_TYPE.hooks[0],
      CATALOG_BY_TYPE.settings[0],
      CATALOG_BY_TYPE.loops[0],
    ]
      .filter(Boolean)
      .map((c) => ({
        name: c.name,
        path: c.path,
        category: c.category,
        typePlural: c.typePlural,
      })),
  },
];

export const TRENDING_DATA = stats.trending;
export const JOBS_DATA = stats.jobs;

export function lookupCatalogItem(nameOrPath: string, preferredType?: ComponentTypePlural): CatalogItem | undefined {
  const clean = stripExt(nameOrPath).toLowerCase();
  const pool = preferredType ? [...CATALOG_BY_TYPE[preferredType], ...ALL_CATALOG_ITEMS] : ALL_CATALOG_ITEMS;
  return pool.find(
    (item) =>
      stripExt(item.path).toLowerCase() === clean ||
      stripExt(item.name).toLowerCase() === clean ||
      stripExt(item.path).toLowerCase().endsWith(`/${clean}`)
  );
}
