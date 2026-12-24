# Phase 2 Discussion Log — UI for the full catalogue

**Date:** 2026-12-23
**Participants:** user, agent
**Mode:** default (interactive) — the area-selection question (ask_user, multi-select) timed out with no answer.

## Areas offered

1. Bundle strategy — how the 2,130 rows reach the browser.
2. Stats honesty (CAT-05) — snapshot labelling and whether snapshot-driven filters/sort stay.
3. Pagination & filters at 2,130 rows — 89 page buttons, 31+ categories.
4. Default sort & search — downloads sort vs name/relevance.

## Outcome

No selection was received, so the agent applied the recommended option for every area (D-01..D-11 in `02-CONTEXT.md`). All decisions are reversible before planning; re-run this phase discussion to change any of them.

## Key defaults applied

- **Bundle:** slim `public/catalog-index.json` fetched at runtime; shell budget ≤ 500 kB (150 kB gzip), data ≤ 1.2 MB (350 kB gzip); `catalog.json` untouched.
- **Stats:** visible `Snapshot · 2026-10-19` labels; remove min-downloads filter; default sort name A–Z; keep "(snapshot)" downloads sort; no badge/no "0" for rows without snapshot data.
- **Pagination/filters:** windowed pager (First/Prev/±2/Next/Last), keep 24/page; chips + searchable all-categories select.
- **Search:** substring over loaded rows, name-prefix ranked in the modal, 24 results.
- **Side A/plugins:** unchanged code path, tests preserved.

## Deferred ideas

- Per-type data chunking (if budget/load demands it).
- List virtualisation.
- OG image / E2E tests (v2).
