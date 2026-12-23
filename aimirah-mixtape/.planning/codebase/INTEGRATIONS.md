# External Integrations — aimirah.mixtape

## Overview

The app is static and serverless. Its only runtime external calls are Google Fonts and the
links a visitor clicks. Everything else happens at build time from committed JSON.

## APIs & External Services

- **GitHub — pinned upstream source** (`davila7/claude-code-templates`):
  `src/data/upstream-manifest.json` pins `commit` (`ab51299…`) and per-type paths; UI links
  to `https://github.com/davila7/claude-code-templates/{tree,blob}/<commit>/cli-tool/components/...`
  (`src/data/catalog.ts` `UPSTREAM` + `buildUpstreamUrl`). No GitHub API calls at runtime;
  the manifest was checked on 2026-12-22 and is static thereafter.
- **GitHub — MixtapeTools source links** (`scunning1975/MixtapeTools` at commit `9163a2e…`):
  Side A `ResearchView.tsx` links files to GitHub blob URLs and install commands clone the
  repo with `git clone --depth 1 https://github.com/scunning1975/MixtapeTools.git`.
- **Upstream CLI distribution (npm)** — install commands invoke
  `npx claude-code-templates@latest <flag> <category>/<name>`; the site never calls npm
  itself. The `--plugin` form is generated for the 17 manifest plugins.
- **Google Fonts** — `index.html` loads Geist, Geist Mono, Instrument Serif from
  `https://fonts.googleapis.com` (preconnect to `fonts.googleapis.com` and `fonts.gstatic.com`).

## Data Storage

- **localStorage (browser only)**: `aimirah-theme` (`light`|`dark`), `aimirahMixtapeCart`
  (JSON cart/stack), `aimirahMixtapeCollections` (JSON saved collections). Reads guarded by
  `safeJsonParse` + try/catch fallbacks in `src/App.tsx`; no server persistence, no accounts.
- **Build-time JSON**:
  - `src/data/catalogSnapshot.json` — 350-row snapshot from upstream (dated 2026-10-19):
    counts, `byType` rows, trending/telemetry stats, jobs, plugin entries.
  - `src/data/upstream-manifest.json` — verified paths, commit, plugin metadata, license.
  - `src/data/researchSide.json` — generated Side A content (9 components, 19 files).
- **Generated static files** (`scripts/generate-static.mjs` → `public/`):
  `catalog.json`, `llms.txt`, `openapi.json`, `robots.txt`, `sitemap.xml`, consumed by
  crawlers/agents, not by the app.

## Authentication & Identity

None. No login, cookies, tokens, or user-specific server state.

## Monitoring & Observability

- No analytics, error reporting, or logging SDK is wired in.
- "Trending" and download/telemetry figures shown in the UI are upstream snapshot data
  embedded in `catalogSnapshot.json` and labelled as an upstream snapshot, not live metrics.
- SkillSpector badges are upstream scan results stored in the snapshot (no live scanner).

## Third-Party Scripts & CDNs

- Google Fonts stylesheet only (no analytics scripts, no JS CDN imports).
- All JS/CSS is inlined into the single-file `dist/index.html`.

## Outbound Links

- GitHub upstream component files and MixtapeTools files.
- Upstream project site `https://aitmpl.com` (recorded in `UPSTREAM.site`).
- Source repos linked in copy/FAQ (`davila7/claude-code-templates`, `scunning1975/MixtapeTools`,
  `strdst7/aimirah.me`).

## CI/CD & Deployment

- **CI**: `.github/workflows/ci.yml` (root) — `npm test` + per-workspace typecheck/build.
- **Deployment**: Vercel serving `aimirah-mixtape/dist` (single-file `index.html` + `public/*`
  copies). No `vercel.json` in this directory; the deployment is linked from the aimirah.me
  project directory (`clone-reframed-online-website/src/lib/links.ts` record 04).
- **Static file generation**: `prebuild` runs `scripts/generate-static.mjs` on every build,
  so `public/*` is always regenerated from the committed inputs.
- **Research-side generation**: manual `node scripts/build-research-side.mjs` with
  `MIXTAPETOOLS_DIR` pointing at a local MixtapeTools checkout (default
  `/workspace/MixtapeTools`); not part of `prebuild` or CI.

## Environment Configuration

- No `.env` files are read by the app.
- Build-time optional env var: `MIXTAPETOOLS_DIR` (only for `scripts/build-research-side.mjs`).
- Theme/first-paint defaults live in `index.html`; no runtime config endpoint.

## Webhooks & Callbacks

None.

## Fragility Notes

- Snapshot data is dated 2026-10-19 and capped at 48 items per type while upstream
  `davila7/claude-code-templates` has ~1,900 components; counts/telemetry in the UI are
  historical snapshot values, not live.
- Upstream links are pinned to commit `ab51299…`; if the upstream CLI moves path layouts,
  `upstream-manifest.json` must be regenerated and re-verified.
- Google Fonts is the only runtime third-party dependency; blocking it degrades typography
  but not function.
