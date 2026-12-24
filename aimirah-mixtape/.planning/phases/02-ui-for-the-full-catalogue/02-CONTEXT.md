# Phase 2: UI for the full catalogue - Context

**Gathered:** 2026-12-23
**Status:** Ready for planning
**Mode:** default (interactive prompt timed out; recommendations below taken as defaults — override before planning if different)

<domain>
## Phase Boundary

Make the 2,130-row generated catalogue usable and honest in the browser:
- CAT-04: browse/search/filter works at full scale and the production build respects a bundle budget.
- CAT-05: snapshot-only fields are clearly labelled as snapshot data (or removed where misleading).
- CAT-06: Side A · Research Kit and plugins keep working and stay pinned/credited.

Not in scope: regenerating the data (Phase 1, done), static-file/provenance verification (Phase 3, CAT-07), redesign, new analytics.

</domain>

<canonical_refs>
## Canonical References

- `.planning/PROJECT.md` — core value, constraints, key decisions
- `.planning/REQUIREMENTS.md` — CAT-04, CAT-05, CAT-06 definitions
- `.planning/ROADMAP.md` — Phase 2 goal and success criteria
- `.planning/phases/01-full-catalogue-generator/01-CONTEXT.md` — Phase 1 generator decisions (pinned commit `43fe0c7`, no invented copy, snapshot join rules)
- `.planning/codebase/CONVENTIONS.md` — code style, props, a11y, localStorage keys
- `.planning/codebase/CONCERNS.md` — bundle/duplication concerns (48-cap, snapshot stats, duplicated flag maps)
- `.planning/codebase/TESTING.md` — Vitest contract tests, CI jobs
- `shared/src/vite.base.ts` (via `@aimirah/shared/vite.base`) — shared `viteSingleFile()` config that inlines all JS

</canonical_refs>

<code_context>
## Existing Code Insights

- `src/components/ComponentGrid.tsx` — client-side filter/sort/paginate; `PAGE_SIZE = 24`; renders 24 cards per page but a page button for every page (`Array.from({ length: totalPages })` → 89 buttons at 2,130 rows); category chips hard-sliced to 12.
- `src/components/SearchModal.tsx` — searches `ALL_CATALOG_ITEMS` on every keystroke (fine at 2k string matches), top 18/24 results, keyboard navigation present.
- `src/components/HomeStats.tsx` — three stat tiles (downloads, open roles, npm installs) read from `TRENDING_DATA`/`JOBS_DATA` (snapshot 2026-10-19), labelled only via `title` tooltips.
- `src/components/SkillSpectorBadge.tsx` — snapshot scan badge, tooltip mentions snapshot; badge itself does not say snapshot.
- `src/components/SecondaryViews.tsx` — Trending/Jobs/Docs views; some views already carry `Snapshot · 2026-10-19` badges; mock llms/docs views read `CATALOG_COUNTS`.
- `src/data/catalog.ts` — static imports of `catalog-data.json` (1.5 MB) + `catalog-stats.json` + `researchSide.json` (140 kB) + plugins; exports `ALL_CATALOG_ITEMS`, counts, lookup helpers. Every consumer imports from here.
- `src/data/catalog-data.json` — 2,130 rows with name/path/category/type/description/author/version/license/downloads/skillspector (compact).
- Build today: `dist/index.html` 2,313 kB (gzip 558 kB); `public/catalog.json` 1.96 MB, `llms.txt`, `openapi.json` already served as static files.
- `src/data/researchSide.json` (140 kB) and plugins metadata are small enough to stay in the shell.

</code_context>

<decisions>
## Implementation Decisions

### Bundle strategy (CAT-04)
- **D-01:** Move the catalogue rows out of the JS bundle: `scripts/generate-static.mjs` emits a slim runtime file `public/catalog-index.json` (only the fields the UI renders/searches: name, path, category, type, description, author, version, downloads, skillspector, flags) from the same generator output. The app fetches it once on boot (`fetch('/catalog-index.json')`) with a visible loading skeleton and an error state that tells the visitor to reload or open `/catalog.json`.
- **D-02:** `src/data/catalog.ts` stops statically importing `catalog-data.json`; it keeps types, constants, display helpers and small datasets (`researchSide`, plugin metadata, snapshot global stats). Rows come from a small loaded state/context (`useCatalogData` hook) provided at `App` level; components consume rows from that context.
- **D-03:** Bundle budget: `dist/index.html` ≤ 500 kB uncompressed (≤ 150 kB gzip), `public/catalog-index.json` ≤ 1.2 MB uncompressed (≤ 350 kB gzip). A test in `tests/mixtape-catalog.test.ts` asserts the build output budget (or the static file sizes) so regressions fail CI. If `catalog-index.json` exceeds its budget, drop `description` truncation-free fields or split per type rather than re-inlining rows.
- **D-04:** `public/catalog.json` stays the machine-readable full contract (unchanged for Phase 3); `catalog-index.json` is a UI-specific subset, generated from the same rows so counts cannot diverge.

### Snapshot stats honesty (CAT-05)
- **D-05:** Wherever snapshot-only numbers appear, label them in visible text (not tooltip only): a `Snapshot · 2026-10-19` chip beside the stats bar, on the SkillSpector badge, on download counts in cards/detail, and on Trending/Jobs views.
- **D-06:** Remove the `minDownloads` slider filter (it would match only 350 of 2,130 rows and imply live numbers). Keep "Top downloads (snapshot)" as an optional sort; make the default sort **name (A–Z)**, since 1,780 rows have no snapshot download count.
- **D-07:** Rows with no snapshot scan render no SkillSpector badge (not a green "SAFE"); rows with `downloads === 0` show no download figure in the card rather than "0". Global stats bar keeps the snapshot totals but adds the visible date chip.

### Pagination, filters and search (CAT-04)
- **D-08:** Replace the all-pages button strip with a windowed pager: First / Prev / five page numbers around the current page / Next / Last, plus a "Page X of Y" label. Keep `PAGE_SIZE = 24`.
- **D-09:** Category filtering keeps chips for the most common categories plus an "All categories" searchable select listing every category for the active type (no 12-chip hard slice). Active filters remain clearable as today.
- **D-10:** Search stays client-side substring matching over the loaded rows (measured fast at 2,130 rows); in `ComponentGrid` match name, description, category, path; in `SearchModal` rank name-prefix matches first, then name substring, description, category, then slice to 24. Existing keyboard navigation unchanged.

### Side A and plugins (CAT-06)
- **D-11:** Side A · Research Kit (`ResearchView` + `researchSide.json`) and `PLUGIN_MARKETPLACES` keep their current data path and rendering; only the catalogue rows become async. Contract tests continue to assert the 9 research items / 19 files / hash pins and the 17 plugins.

</decisions>

<deferred>
## Deferred Ideas

- Splitting catalogue data per component type as separate fetch chunks (only if the single index file exceeds budget or load time proves slow).
- Virtualised list rendering (pagination already bounds DOM to 24 cards).
- Per-site OG image / E2E tests (v2 requirements).

</deferred>
