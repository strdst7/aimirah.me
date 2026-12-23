# aimirah.mixtape

## What This Is

A browser for the open-source Claude Code component catalogue
[claude-code-templates](https://github.com/davila7/claude-code-templates) by Daniel (San) Ávila
(MIT), deployed at <https://aimirah-mixtape.vercel.app/>. Visitors search and filter skills,
agents, commands, settings, hooks, MCPs, mods, loops and plugins, copy the real upstream install
command, and open the verified upstream file on GitHub. A second view, **Side A · Research Kit**,
ships 9 research components copied verbatim from Scott Cunningham's
[MixtapeTools](https://github.com/scunning1975/MixtapeTools).

## Core Value

Visitors can find any Claude Code component and install the real upstream thing — accurate
metadata, working upstream CLI command, linked source pinned to a verified commit — never a
dead package or invented file.

## Current State

- **Shipped (not yet tracked as a GSD milestone):**
  - Honest-upstream refactor: install commands call `npx claude-code-templates@latest`; 350
    paths verified in `src/data/upstream-manifest.json` against `davila7/claude-code-templates`
    at commit `ab51299514b05a9f85972951b98f197d4eecfbb8`; fabricated file content removed;
    `@aimirah-mcp` configs and dead brand links removed; attribution restored
    (`LICENSE-UPSTREAM`, README provenance); 17 real upstream plugins.
  - Side A · Research Kit: 9 MixtapeTools components / 19 files, pinned by git blob hash in
    `scripts/build-research-side.mjs` (`9163a2e791db841870571598a70aaf6accd816f1`).
  - Machine-readable static files generated on every build (`scripts/generate-static.mjs` →
    `public/catalog.json`, `llms.txt`, `openapi.json`, `robots.txt`, `sitemap.xml`).
  - Contract tests: `../tests/mixtape-catalog.test.ts` (12 Vitest tests) at the monorepo root.
- **Known limits:** snapshot is dated 2026-10-19 and capped at 48 rows per type (350 items)
  while upstream has ~1,900 components; single-file bundle ~876 kB; no UI component tests.

## Requirements

### Validated

- ✓ Every install command calls the published upstream CLI (`--skill`, `--agent`, `--command`,
  `--setting`, `--hook`, `--mcp`, `--mod`, `--loop`) — shipped 2026-12-22.
- ✓ Every catalogue path was checked against the pinned upstream commit and recorded in
  `src/data/upstream-manifest.json` — shipped 2026-12-22.
- ✓ The detail page no longer renders fabricated file content; it links to the real upstream
  file plus verified metadata — shipped 2026-12-22.
- ✓ Dead packages/domains (`aimirah-mixtape@latest`, `@aimirah-mcp`, `https://aimirah.mixtape`,
  `github.com/aimirah/`) cannot return to `src/` (guard test) — shipped 2026-12-22.
- ✓ Side A · Research Kit ships 19 real MixtapeTools files pinned by blob hash, with install
  commands that clone the real repo — shipped 2026-12-22.
- ✓ `/llms.txt`, `/catalog.json`, `/openapi.json`, `/robots.txt`, `/sitemap.xml` are generated
  at build time and served at the canonical URL — shipped 2026-12-22.
- ✓ The site is linked from aimirah.me's standalone project directory (record 04) — shipped
  2026-12-22.

### Active

- [ ] v1.0 Full Upstream Catalogue — see `REQUIREMENTS.md` and `ROADMAP.md`.

### Out of Scope

- Hosting or mirroring component file bodies for the main davila7 catalogue — upstream is MIT
  but ~1,900 files; the site links to the pinned commit instead.
- Publishing an aimirah-named npm CLI or MCP package — installs must use upstream's CLI.
- Live download counts / SkillSpector scans — snapshot-only data; no server, no scanner.
- Rebuilding the main catalogue's visual design — this milestone is data + behaviour.

## Context

- Lives in the `aimirah.me` npm-workspaces monorepo at `aimirah-me-latest/aimirah-mixtape/`;
  codebase map in `.planning/codebase/` (written 2026-12-23).
- Upstream `davila7/claude-code-templates` has **no index JSON**; component lists must be derived
  from the git tree (`cli-tool/components/<type>/...`): skills and mods are directories
  (`SKILL.md`, `*.md`), agents/commands are `<category>/<name>.md`, settings/hooks/mcps are
  `<category>/<name>.json`, loops are `<name>.md`. Paths at commit `ab51299`: skills 7,918,
  mods 652, agents 465, commands 376, mcps 217, hooks 111, settings 109, plugins 42, loops 22.
- Upstream CLI `claude-code-templates@latest` (v1.34.3 at verification) is the install channel.
- Snapshot-only fields (`downloads`, `skillspector`, `trending`, `jobs`) cannot be regenerated
  from the git tree; they must stay labelled as snapshot data.
- GSD local install lives in `aimirah-mixtape/.claude/` + `.pi/` (git-ignored). `$HOME` GSD at
  `/workspace/.claude` (v1.25.0) covers Claude Code and pi globally.

## Constraints

- **Fidelity:** Never invent component content, descriptions, authors or install commands —
  everything traced to upstream at a pinned commit.
- **Licensing:** Keep `LICENSE-UPSTREAM` and attribution to Daniel (San) Ávila / davila7 (MIT)
  and Scott Cunningham (MixtapeTools).
- **Bundle:** Single-file `vite-plugin-singlefile` output; catalogue data must not blow up
  first load (new payloads should stay lazy or be trimmed).
- **Static only:** No server runtime, no API keys, no secrets in the bundle.
- **Monorepo:** Changes stay inside `aimirah-mixtape/` except root contract tests
  (`tests/mixtape-catalog.test.ts`) and shared tooling.
- **Verification:** `npm run typecheck -w aimirah-mixtape`, `npm run build -w aimirah-mixtape`,
  `npx vitest run` must stay green; new contract rules get a test.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Install with upstream CLI, not a rebranded one | Rebranded packages never existed on npm | ✓ Good — verified end-to-end |
| Metadata + upstream links, no fabricated files | Dishonest placeholders mislead visitors | ✓ Good — detail view links to pinned commit |
| Discard `author: aimirah` labels from the snapshot | They were a find-and-replace artefact | ✓ Good — author empty unless upstream names one |
| Ship Side A Research Kit as real verbatim files | MixtapeTools is small and "use freely"; pin by blob hash | ✓ Good — 19 files hashed, tests re-check |
| Keep snapshot stats labelled as snapshot | No live data source exists | ✓ Good — UI/README label them |
| GSD project rooted at `aimirah-mixtape/.planning/` | Own `.planning` guard makes GSD treat the app as its own project inside the monorepo | ✓ Good — `init onboard` resolves here |

## Evolution

Review requirements, core value, context, decisions after each phase/milestone. Move shipped
requirements to Validated; record scope changes under Out of Scope with a reason.

- 2026-12-23: Onboarded to GSD (codebase map + project docs). First milestone scoped as Full
  Upstream Catalogue, the next goal already recorded in the outer aimirah.me `.planning/PROJECT.md`.

---
*Last updated: 2026-12-23 after GSD onboarding*
