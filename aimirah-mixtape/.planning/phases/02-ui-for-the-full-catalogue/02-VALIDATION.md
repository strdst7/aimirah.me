---
phase: "02"
slug: "ui-for-the-full-catalogue"
status: verified
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-23"
---

# Phase 02 — Validation Strategy

## Test Infrastructure

| Property | Value |
|----------|-------|
| Framework | Vitest (root monorepo) + Node scripts |
| Config file | `vitest.config.ts` (repo root) |
| Quick run command | `npm run typecheck -w aimirah-mixtape` |
| Full suite command | `npm run build -w aimirah-mixtape && npx vitest run` |
| Estimated runtime | ~20 seconds |

## Sampling Rate

- After every task: run quick command (typecheck + relevant test)
- After every wave: full suite including build budget guard
- Max feedback latency: ~30 s

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | Status |
|---------|------|------|-------------|-----------|-------------------|--------|
| 02-01-01 | 01 | 1 | CAT-04 | node assertion | `node scripts/generate-static.mjs && node -e "...counts..."` | pending |
| 02-01-02 | 01 | 1 | CAT-04 | source assertion | `grep -L ... src/data/catalog.ts && node -e package.json build script` | pending |
| 02-02-01 | 02 | 2 | CAT-04 | source assertion | `grep CatalogProvider / Could not load` | pending |
| 02-02-02 | 02 | 2 | CAT-04, CAT-06 | typecheck + build + vitest | `npm run typecheck -w aimirah-mixtape && npm run build -w aimirah-mixtape && npx vitest run` | pending |
| 02-03-01 | 03 | 3 | CAT-05 | source assertion + typecheck | `grep -L minDownloads ... && grep Snapshot labels && typecheck` | pending |
| 02-03-02 | 03 | 3 | CAT-04 | unit + build + vitest | `typecheck && build && npx vitest run` | pending |

## Wave 0 Requirements

Existing infrastructure covers all phase requirements (Vitest + build scripts).

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| 2,130-row grid renders and pages in a browser | CAT-04 | Layout/interaction visual check | Preview `dist`, open `/`, confirm counts, pager, category select, search |
| Loading/error states appear on slow/failed fetch | CAT-04 | Network timing | Throttle/block `/catalog-index.json` in devtools and observe states |

## Validation Sign-Off

- [ ] All tasks have automated verify
- [ ] Sampling continuity maintained
- [ ] No watch-mode flags
- [ ] `nyquist_compliant: true` set in frontmatter
