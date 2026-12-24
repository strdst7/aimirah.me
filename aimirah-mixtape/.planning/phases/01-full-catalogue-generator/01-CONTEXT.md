# Phase 1: Full-catalogue generator - Context

**Gathered:** 2026-12-23
**Status:** Ready for planning
**Mode:** `--auto` (discuss-phase auto mode; each choice logged below)

<domain>
## Phase Boundary

Deliver a reproducible generator that derives the complete component catalogue
(2,130 rows at upstream commit `43fe0c7`) from the pinned `davila7/claude-code-templates`
git tree, with real upstream metadata and a matching manifest, and keep the existing
honest-upstream contract tests green for every row. UI/search behaviour for the larger
catalogue and the bundle budget are Phase 2; static-file/provenance/deploy checks are Phase 3.

</domain>

<decisions>
## Implementation Decisions

### Data source
- **D-01:** The generator reads a local shallow clone of upstream (`UPSTREAM_DIR`, default
  `/workspace/.boxcompute/upstream/cct`) and pins the checkout's `HEAD` commit; a dirty
  checkout aborts. Rationale: upstream has no index JSON, 2,130 raw-content reads would be
  fragile/rate-limited over the network, and a clone is reproducible.
- **D-02:** Commit moves from `ab51299` (2026-12-22) to the current upstream HEAD
  `43fe0c7e06d3d4fdc85615b780a78ff16c50b568` (2026-12-23), recorded in
  `upstream-manifest.json` and `catalog-data.json`.

### Metadata rules
- **D-03:** Descriptions, authors, versions and licences come only from each upstream file's
  frontmatter (YAML subset parser: quoted scalars, `>`/`|` blocks, `metadata:` nesting) or
  JSON payload (`description`, `mcpServers.*.description`, plugin.json). No fallback copy is
  invented; missing description stays `''` (7 rows: 1 skill, 1 agent, 4 mcps).
- **D-04:** Author labels inherited as `aimirah` stay discarded; authors are only written when
  upstream names one.
- **D-05:** Skills use the skill directory path as `path` (`<category>/<name>`, nested paths
  kept as-is, `SKILL.md` recorded as manifest rel path); agents/commands/loops use relative
  `.md` path (skip README.md); hooks/mcps/settings use relative `.json` path (skip loose
  root files such as `hooks/HOOK_PATTERNS_COMPRESSED.json`); mods use `<category>/<name>`
  directory; all match the install paths the upstream CLI accepts.
- **D-06:** Download counts and SkillSpector results are joined by path from the 2026-10-19
  snapshot (350 rows matched); remaining rows get `0` / `null`. Trend/jobs live in
  `catalog-stats.json`. They keep being labelled as snapshot data.

### Outputs
- **D-07:** Generator writes `src/data/catalog-data.json`, `src/data/catalog-stats.json`,
  `src/data/upstream-manifest.json`; `src/data/catalogSnapshot.json` remains as the frozen
  historical snapshot source for stats joins. `scripts/generate-static.mjs` reads the full
  generated data instead of the snapshot rows.

### Verification
- **D-08:** Contract tests extend `tests/mixtape-catalog.test.ts`: commit consistency, no
  48-cap counts, no invented description text, manifest rel-path shape and pinned-commit
  URLs for every row.

</decisions>

<deferred>
## Deferred Ideas

- Lazy-loading / trimming the catalogue payload to tame the single-file bundle (~2.3 MB after
  this phase) — Phase 2 (CAT-04).
- Refreshing plugin descriptions/stars (still the 2026-12-22 read) — out of scope.

</deferred>
