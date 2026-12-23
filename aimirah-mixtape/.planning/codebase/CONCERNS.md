# Codebase Concerns — aimirah.mixtape

Summary: the honest-upstream refactor removed the two worst issues (dead install commands,
fabricated file content). Remaining concerns are mostly stale snapshot data, bundle size,
and missing UI test coverage.

## Tech Debt

### 1. Snapshot is capped at 48 rows per type and dated 2026-10-19

`src/data/catalogSnapshot.json` has `byType` capped at 48 each (350 items) while upstream
`davila7/claude-code-templates` tree at commit `ab51299` contains ~9,944 paths (~1,900
components: skills 7,918 paths, mods 652, agents 465, commands 376, mcps 217, hooks 111,
settings 109, plugins 42, loops 22). The site advertises "350+ components" and is missing
most of the catalogue. Impact: search coverage and counts understate upstream. Fix: add a
build-time generator that walks the upstream tree and derives rows (no index JSON exists
upstream; descriptions would need frontmatter reads) — with a bundle-size budget in mind.

### 2. Snapshot-only stats cannot be regenerated

`trending` (globalStats, topCountries, chartData), `jobs`, and per-row `downloads` /
`skillspector` are snapshot fields with no upstream source in the git tree. A refresh must
either keep them labelled as snapshot data or drop them; the UI already labels telemetry as
an upstream snapshot.

### 3. Duplicated type-flag and upstream-URL logic

`src/data/catalog.ts` and `scripts/generate-static.mjs` each define the flag map, `stripExt`
and `upstreamUrl`. Drift is only caught indirectly by `tests/mixtape-catalog.test.ts`.
Fix: extract shared module or generate static files from the compiled catalog.

### 4. Single-file bundle is large

`vite-plugin-singlefile` inlines the whole app + JSON into `dist/index.html` (~876 kB, ~86 kB
gzip). Adding the full ~1,900-row catalogue in-bundle would balloon this (estimated hundreds
of KB to >1 MB). Fix: truncate descriptions, or fetch `catalog.json` lazily / paginate.

### 5. Local GSD tooling is duplicated per project

`.claude/` and `.pi/` local GSD installs are ~19 MB each (git-ignored). Global GSD also
exists in `$HOME` (`/workspace/.claude`, `/workspace/.pi/agent`), so the local skills are
shadowed by global (73 shadow warnings from the installer). Fix: keep local install only if
project-local customisation is needed; otherwise rely on global.

## Known Bugs / Data Integrity

### 6. MixtapeTools README drift (upstream, affects docs copy)

`scunning1975/MixtapeTools` README still lists `/compiledeck` as a command (only
`compiledeck.md.bak` exists upstream) and describes `/tikz` as six passes when the skill
now runs three checks. The shipped Research files are current; README notes this.

### 7. Plugin stars / metadata are a point-in-time read

`src/data/upstream-manifest.json` plugin entries (`stars`, `description`, `license`) were
read from GitHub on 2026-12-22; no scheduled refresh.

### 8. Dead domain still mentioned in outer-repo docs

The outer aimirah.me `.planning/` docs and codebase maps mention the non-resolving
`https://aimirah.mixtape/` in historical records. This app must never link it; the contract
test forbids it in `src/`.

## Security Considerations

- No secrets or `.env` files in this workspace; `localStorage` holds only UI preferences and
  cart JSON (parsed defensively).
- Outbound links open with `rel="noopener noreferrer"`; external GitHub raw links are pinned
  to a commit.
- Install commands execute only when a visitor copies them; the site does not run them.
- `@aimirah-mcp` configs and the dead `aimirah-mixtape@latest` package were removed because
  they could mislead users into installing nonexistent/untrusted packages
  (`tests/mixtape-catalog.test.ts` forbids their return).

## Performance Bottlenecks

- Whole JSON (catalog + manifest + research side) is bundled and parsed on first load.
- Initial paint loads Google Fonts (render-blocking stylesheet) from `fonts.googleapis.com`.
- Single `App.tsx` (~1,187 lines) holds many state slices; adds to re-render surface.

## Testing Gaps

- No rendered component tests for `App.tsx`, `ComponentGrid`, `ComponentDetailView`,
  `ResearchView`, `SecondaryViews`.
- `scripts/build-research-side.mjs` drift check only runs when manually invoked; CI only
  verifies the committed JSON hashes.
- No accessibility or visual regression tests.

## Fragility Notes

- Any upstream CLI path/flag change requires regenerating `upstream-manifest.json` and
  updating `TYPE_META` flags; the contract test will fail until then (intended).
- `MIXTAPETOOLS_DIR` defaults to `/workspace/MixtapeTools`, which does not exist on other
  machines; pass the env var explicitly when regenerating `researchSide.json`.
