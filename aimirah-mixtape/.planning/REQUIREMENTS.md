# Requirements: aimirah.mixtape

**Defined:** 2026-12-23
**Core Value:** Visitors can find any Claude Code component and install the real upstream thing — accurate metadata, working upstream CLI command, linked source pinned to a verified commit.

## v1 Requirements (Milestone v1.0 — Full Upstream Catalogue)

### Catalogue data

- [x] **CAT-01**: A build-time generator derives the complete component list from the upstream
  `davila7/claude-code-templates` git tree at a pinned commit — all ~1,900 components across
  skills, agents, commands, settings, hooks, mcps, mods, loops — with no 48-per-type cap.
- [x] **CAT-02**: Each generated row carries real metadata from upstream (name, category, path,
  description from frontmatter/JSON content, author when upstream names one) and a verified path
  entry in `upstream-manifest.json`; nothing is synthesized.
- [x] **CAT-03**: Install commands and upstream URLs keep the existing honest form
  (`npx claude-code-templates@latest <flag> <category>/<name>`, pinned-commit GitHub links), and
  the contract tests enforce them for every generated row.

### Experience

- [x] **CAT-04**: The browse/search UI works with the full catalogue: visitors can filter by
  type/category and search across all items without the single-file bundle exceeding the agreed
  budget (data loaded lazily or trimmed; initial HTML stays reasonable).
- [x] **CAT-05**: Snapshot-only fields that cannot be regenerated (downloads, SkillSpector,
  trending, jobs) are clearly labelled as snapshot data or removed where misleading; the
  catalogue never presents them as live metrics.
- [x] **CAT-06**: Side A · Research Kit and plugins keep working and stay pinned/credited.

### Machine-readable files

- [ ] **CAT-07**: `npm run build` regenerates `public/catalog.json`, `llms.txt`, `openapi.json`,
  `robots.txt`, `sitemap.xml` from the same full catalogue with identical counts, URLs and
  install commands; `README.md` provenance is updated (count, commit, verification date).

## v2 Requirements

- Component/E2E test coverage for mixtape views (see codebase CONCERNS).
- Per-site OG image / social card.

## Out of Scope

| Feature | Reason |
|---------|--------|
| Mirroring component file contents | Upstream is the source of truth; link at pinned commit |
| Live download counters / live security scans | Static site, no backend or scanner |
| Publishing an aimirah CLI or MCP package | Install commands must call the upstream CLI |
| Redesigning the site | Scope is data completeness + behaviour |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| CAT-01 | Phase 1 | Complete (2026-12-23) |
| CAT-02 | Phase 1 | Complete (2026-12-23) |
| CAT-03 | Phase 1 | Complete (2026-12-23) |
| CAT-04 | Phase 2 | Complete |
| CAT-05 | Phase 2 | Complete |
| CAT-06 | Phase 2 | Complete |
| CAT-07 | Phase 3 | Pending |

**Coverage:** 7 v1 requirements, all mapped to phases.
