# Phase 2 Research — UI for the full catalogue

**Date:** 2026-12-23

## Measured facts (sandbox, current checkout)

| Item | Value |
|------|-------|
| Current `dist/index.html` (all rows inlined) | 2,313 kB (gzip 558 kB) |
| Base shell with `catalog-data.json`, `upstream-manifest.json`, `researchSide.json` stubbed | **448 kB (gzip 117.6 kB)** — measured by temporary build |
| `src/data/catalog-data.json` | 1,509 kB compact, 2,130 rows |
| `src/data/upstream-manifest.json` | 178 kB pretty (dominated by 2,130-path `components` map) |
| `src/data/researchSide.json` | 141 kB (9 items / 19 files) |
| `src/data/catalog-stats.json` | 34 kB (snapshot trending/jobs, 2026-10-19) |
| Slim readable runtime index (rows only, omit empty/default fields, no `upstreamUrl`) | **1,385 kB raw / 352 kB gzip** |
| Slim index + meta + plugins | ~1,410 kB raw / ~356 kB gzip |
| Upstream URL rule | skills/mods: `tree/<commit>/cli-tool/components/<type>/<path>`; others: `raw/<commit>/cli-tool/components/<type>/<path>` (verified manifest path === row path for all six non-skill types) |
| Per-type chunk sizes (if split) | agents 650 kB raw / 166 kB gz is largest; total 1.5 MB / 362 kB gz |
| Bundle consumers | `catalog.ts` only; `ComponentGrid`, `SearchModal`, `ComponentDetailView`, `SecondaryViews`, `App` import `ALL_CATALOG_ITEMS` / `CATALOG_BY_TYPE` / `lookupCatalogItem` / `INITIAL_COLLECTIONS` / `CATALOG_COUNTS`; `ResearchView` directly imports `researchSide.json` |
| UI pagination today | `PAGE_SIZE = 24`; numbered buttons for every page → 89 buttons at 2,130 rows; category chips sliced to 12 |
| Default sort today | `downloads` (1,780 of 2,130 rows have 0) |
| Min downloads filter | exists; matches only the 350 snapshot-joined rows |

## Architecture

The shell is a single-file React app (`viteSingleFile()` from `@aimirah/shared/vite.base.ts`), which inlines every JS chunk and JSON import into `dist/index.html`. Vite code-splitting therefore cannot help; the only way to keep the shell small is to stop importing the big JSON files and fetch them from `public/` at runtime, which the site already does for `/catalog.json` and `/llms.txt`.

## Budget amendment (measured)

CONTEXT D-03 initially guessed `catalog-index.json ≤ 1.2 MB / 350 kB gzip`. The measured slim index is ~1.41 MB raw / ~356 kB gzip (descriptions alone are ~700 kB; they are upstream copy and must not be truncated). Amended budget enforced by plan 02-01: HTML ≤ 550 kB (≤ 150 kB gzip), `catalog-index.json` ≤ 1.5 MB (≤ 400 kB gzip), `research-side.json` ≤ 200 kB. Splitting per type stays deferred.

## Validation architecture

- Vitest contract tests (`tests/mixtape-catalog.test.ts`) — static/source assertions and file budgets.
- `scripts/check-budget.mjs` run after `vite build` — asserts `dist/index.html` and `public/*.json` budgets, fails non-zero.
- `npm run typecheck -w aimirah-mixtape`, `npm run build -w aimirah-mixtape`, `npx vitest run` at repo root.
- Preview + browser read to confirm the 2,130-row grid loads and renders (Lightpanda lacks CSS painting; layout checks use desktop Chrome if needed).
