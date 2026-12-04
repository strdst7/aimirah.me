# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v1.0 — Standalone Project Links

**Shipped:** 2026-12-05
**Phases:** 1 | **Plans:** 1 | **Sessions:** 1

### What Was Built

- Three checked live standalone-project links (PASAR.DATA, MI4Inc. Motion Study, kdmirah Studio) in the existing directory.
- Rendered-output regression tests for ordered links, exact URLs, indices, safe new-tab attributes, and the empty state.
- A non-forced reconciliation of `fix/dependency-alerts` with `main`.

### What Worked

- Reusing `main`'s `IndexSection.tsx` + `links.ts` avoided duplicate UI and link sources.
- An explicit execution boundary (no app moves, no deployment changes) kept scope tight.
- UAT covered the human checks the static verifier could not, and verification recorded them as acknowledged gaps.

### What Was Inefficient

- The verifier could not clear keyboard/mobile/screen-reader/production checks, requiring a later UAT round.
- The Vercel deployment block delayed production confirmation.
- The rendered-index assertion was missed until code review (WR-01).

### Patterns Established

- Centralized static link records in `links.ts`, rendered by native accessible anchors.
- Every live destination is GET-checked with redirects before publication.
- Human checks are recorded in UAT and referenced from verification's Acknowledged Gaps.

### Key Lessons

1. Distinguish branch publication from production deployment; confirm the live URL explicitly.
2. Assert rendered output, not just data records, in regression tests.
3. Keep milestone scope to links only; defer unresolved destinations instead of showing placeholders.

### Cost Observations

- Model mix: not tracked
- Sessions: 1 (milestone close)
- Notable: single-phase milestone; close was documentation-only.

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Sessions | Phases | Key Change |
|-----------|----------|--------|------------|
| v1.0 | 1 | 1 | Established link-source + UAT pattern |

### Cumulative Quality

| Milestone | Tests | Coverage | Zero-Dep Additions |
|-----------|-------|----------|-------------------|
| v1.0 | 22 passing | not measured | 0 |

### Top Lessons (Verified Across Milestones)

1. Assert rendered output, not just data records.
2. Confirm production, not just branch state, before calling work shipped.
