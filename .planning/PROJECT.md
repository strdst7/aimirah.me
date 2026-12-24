# aimirah.me — Standalone Project Links

## What This Is

aimirah.me is the kdmirah Digital Inspiration Lab. Its primary site presents four visual experiments and a directory of separately deployed projects. v1.0 gave visitors working links to the live projects already held in the repository without moving their applications into the primary site.

## Core Value

Visitors can open each live standalone project from the aimirah.me project directory.

## Current State

**Shipped:** v1.0 Standalone Project Links (2026-12-05)

- Phase 1 complete: three checked live links render in the existing standalone-project directory.
- Requirements: 5/5 v1 complete; security 3/3 threats closed; UAT 5/5 passed; code review finding fixed.
- Production: `https://www.aimirah.me/` renders PASAR.DATA, MI4Inc. Motion Study, and kdmirah Studio with no mixtape row.
- Codebase: React/Vite multi-workspace (~15,859 TS/JS LOC); primary site ~1,824 TS/TSX LOC.
- Known concerns: page-wide ~28px horizontal overflow at 320px (outside the directory) and four unrelated Vercel deployment checks failing on `main`.

## Requirements

### Validated

- ✓ The primary site displays four draggable before-and-after experiments — existing in `clone-reframed-online-website/src/`.
- ✓ The primary site has an archive/index section — existing in `clone-reframed-online-website/src/components/IndexSection.tsx`.
- ✓ The repository contains standalone application directories — existing in `clone-string-tune-website/`, `aimirah-mixtape/`, `kdmirah-studio/`, and `pasarapi-mini-bounty-announcement/`.
- ✓ Visitors can open MI4Inc. Motion Study, kdmirah Studio, and PASAR.DATA from the primary site's standalone-project directory — v1.0.
- ✓ Each project link uses its checked live URL and works on keyboard and mobile — v1.0.
- ✓ The non-resolving `https://aimirah.mixtape/` is not presented as a live destination — v1.0.
- ✓ Visitors can open aimirah.mixtape from the same directory at its live URL `https://aimirah-mixtape.vercel.app/` — LINK-06, 2026-12-22.

### Active

- None — v1.0 delivered all v1 requirements. Next-milestone requirements are not yet defined (see Next Milestone Goals).

### Out of Scope

- Deploying or rebuilding the standalone apps — this milestone links existing live deployments.
- Publishing mixtape without a reachable destination — add its link after deployment and a live URL check.
- Changing the primary site's hosting or domain — link updates do not require a migration.

## Next Milestone Goals

- Address page-wide horizontal overflow (~28px at a 320px viewport) outside the project directory.
- Work the five stabilization todos in `.planning/todos/pending/`: component/E2E coverage, per-site OG images, shared scroll/preloader/cursor primitives, index keys + repeated inline styles, and splitting oversized JSON bundles.
- Define fresh requirements via `/gsd-new-milestone` (questioning → research → requirements → roadmap).

## Context

- Repository: `https://github.com/strdst7/aimirah.me`.
- Local checkout: `/Users/vstrdvst/aimirah.me-recovered` on `main`.
- The standalone-project section lives in `clone-reframed-online-website/src/components/IndexSection.tsx`, with link data in `clone-reframed-online-website/src/lib/links.ts`. This is the single source/renderer for project links.
- Live URL checks: `https://mi4inc.com` returns HTTP 200 and redirects to `https://www.mi4inc.com/`; `https://kdmirah-studio.vercel.app/` and `https://pasarapi-mini-bounty-announcement.vercel.app/` return HTTP 200. `https://aimirah-mixtape.vercel.app/` returns HTTP 200 (checked 2026-12-22, together with `/llms.txt`, `/catalog.json`, `/openapi.json`, `/robots.txt`); the old `https://aimirah.mixtape/` domain still does not resolve and is not used.
- `.planning/codebase/` maps the older `fix/dependency-alerts` checkout; its source baseline predates current remote `main`.

## Constraints

- **Deployment:** Keep each standalone site's own host; only link from aimirah.me.
- **Links:** Use checked live destinations; do not present a placeholder domain as deployed.
- **Git:** Preserve existing remote history and separate deployments. Rebase or merge only after inspecting differences.
- **Accessibility:** Existing link rows must remain keyboard reachable and disclose new-tab behavior.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Link three reachable projects first | They have working public destinations | ✓ Good — shipped v1.0 |
| Defer mixtape link | Its listed domain does not resolve | ✓ Resolved 2026-12-22 — the mixtape site moved to `aimirah-mixtape.vercel.app` and LINK-06 added it as record 04 |
| Reuse the link directory on `main` | Avoid duplicate UI or link sources | ✓ Good — reused `IndexSection.tsx` and `links.ts` |
| Add mixtape as record 04, not a second directory | Same single source and renderer; LINK-06 was already scoped as a link addition | ✓ Good — `STANDALONE_PROJECTS` now holds four records |
| Preserve both histories with a non-forced merge | Do not discard either branch | ✓ Good — both branch tips are ancestors |
| Skip domain research | Scoped link fix on an existing site | ✓ Good — no research needed |

## Evolution

Review requirements, core value, context, and decisions after each phase and milestone. Move shipped and checked active requirements to Validated. Record changed scope under Out of Scope with a reason.

- 2026-12-22: `LINK-06` validated. After PR #94 deployed the honest mixtape site (upstream CLI, verified manifest, real Research Side A), `https://aimirah-mixtape.vercel.app/` returned HTTP 200, so the mixtape link was added as `STANDALONE_PROJECTS` record 04 and the rendered test now expects four records.

---
*Last updated: 2026-12-22 after LINK-06*
