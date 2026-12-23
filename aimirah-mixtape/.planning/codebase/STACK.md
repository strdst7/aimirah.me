# Technology Stack — aimirah.mixtape

## Repository Shape

`aimirah-mixtape/` is one workspace of the `aimirah.me` npm-workspaces monorepo
(root `package.json` lists `shared`, `clone-reframed-online-website`,
`aimirah-mixtape`, `clone-string-tune-website`, `kdmirah-studio`,
`pasarapi-mini-bounty-announcement`). It has no git history of its own; shared
dependencies are hoisted to the monorepo root `node_modules`.

Package name: `@aimirah/mixtape` (`aimirah-mixtape/package.json`), private, version `0.0.0`.
Deployed as a static site at `https://aimirah-mixtape.vercel.app/` (Vercel).

## Languages

- **TypeScript 5.9.3** — all application code under `src/` (`strict`, `noUnusedLocals`,
  `noUnusedParameters`, `noFallthroughCasesInSwitch` via `shared/tsconfig.base.json`).
- **JavaScript ESM (`.mjs`)** — build-time generators `scripts/generate-static.mjs` and
  `scripts/build-research-side.mjs` (Node built-ins only).
- **Tailwind CSS v4** (`@tailwindcss/vite` 4.1.17), configured in `src/index.css` with
  CSS custom properties (`--color-surface-0`, `--color-text-primary`, `--color-signal`, …).
- **HTML** — `index.html` shell with inline theme bootstrap and canonical/OG metadata.

## Runtime

- Node.js **>= 20** (`engines`, `.nvmrc` = `20`). CI reads `.nvmrc`.
- Browser SPA, no server runtime. All state lives in the browser.

## Frameworks

- **React 19.2.6** + `react-dom` 19.2.6 — client-rendered UI mounted in `src/main.tsx`.
- **Vite ^7.3.7** — dev server and production build.
- **vite-plugin-singlefile 2.3.0** — inlines JS/CSS into a single `dist/index.html`
  (build output ~876 kB raw).
- No router library: routing is a hand-rolled discriminated union `ActiveRoute`
  (`src/types/catalog.ts:137`) held in `App.tsx` state.
- No data-fetching or state-management library.

## Key Dependencies

| Dependency | Version | Used for |
| --- | --- | --- |
| `react`, `react-dom` | 19.2.6 | UI |
| `@aimirah/shared` | workspace `*` | `vite.base` (`createViteConfig`), `tsconfig.base.json`, `cn`, `storage`, `ErrorBoundary` |
| `@tailwindcss/vite`, `tailwindcss` | 4.1.17 | styling |
| `vite`, `@vitejs/plugin-react` | ^7.3.7, 5.1.1 | build |
| `vite-plugin-singlefile` | 2.3.0 | single-file output |
| `typescript`, `@types/node`, `@types/react*` | 5.9.3 / 22.x / 19.x | typecheck |

`clsx` + `tailwind-merge` are dependencies of `@aimirah/shared`, not of this package.
Icons are hand-written inline SVG in `src/components/Icons.tsx` (no icon library).

## Build Tooling

`aimirah-mixtape/package.json` scripts:

- `dev` — `vite`
- `generate:static` — `node scripts/generate-static.mjs` (writes `public/catalog.json`,
  `public/llms.txt`, `public/openapi.json`, `public/robots.txt`, `public/sitemap.xml`)
- `prebuild` — same generator, runs automatically before every `build`
- `build` — `node scripts/generate-static.mjs` (via `prebuild`) then `tsc --noEmit && vite build`
- `preview` — `vite preview`
- `typecheck` — `tsc --noEmit`
- `scripts/build-research-side.mjs` is **not** wired into `build`; run manually with a local
  MixtapeTools checkout (`MIXTAPETOOLS_DIR`, default `/workspace/MixtapeTools`).

CI (`.github/workflows/ci.yml`): `npm ci`, `npm test` (root Vitest), and per-site
`npm run typecheck --workspace <site>` + `npm run build --workspace <site> -- --configLoader runner`.

## TypeScript Configuration

`aimirah-mixtape/tsconfig.json` extends `../shared/tsconfig.base.json`, adds
`baseUrl: "."` and path alias `@/*` → `src/*`, and includes `src` + `vite.config.ts`.
`shared/vite.base.ts` mirrors the `@` alias for Vite.

## Configuration

- `vite.config.ts` — two-line wrapper around `createViteConfig(__dirname)` from
  `@aimirah/shared/vite.base` (adds React, Tailwind and single-file plugins + `@` alias).
- `src/data/upstream-manifest.json` — pinned upstream repo, commit, verified date, per-type
  path map (350 components) and 17 plugins.
- `src/data/catalogSnapshot.json` — upstream snapshot (counts, `byType` caps at 48 per type,
  trending/telemetry/jobs data) dated 2026-10-19.
- `src/data/researchSide.json` — generated Side A Research Kit data (9 components, 19 files).

## Platform Requirements

- Static hosting only (Vercel or any file host). `public/*` files are copied alongside the
  single-file `dist/index.html`.
- Node 20+ locally/CI for building and for `scripts/*.mjs`.
- Fonts load from Google Fonts (`index.html` preconnect + CSS2 link for Geist, Geist Mono,
  Instrument Serif) — external network dependency at runtime.

## Licensing

- Site code: repository `LICENSE`.
- Upstream component metadata and catalogue: `davila7/claude-code-templates` (MIT, Daniel
  (San) Ávila); license text copied to `aimirah-mixtape/LICENSE-UPSTREAM`.
- Side A Research Kit files: `scunning1975/MixtapeTools` (Scott Cunningham; README says
  "use freely — attribution appreciated").
