---
phase: "01"
slug: "live-standalone-project-links"
status: verified
threats_open: 0
asvs_level: 1
created: "2026-11-29"
---

# Phase 01 — Security

The three planned threat mitigations pass ASVS L1 checks against current source and recorded execution evidence.

## Trust Boundaries

| Boundary | Description | Data Crossing |
|---|---|---|
| Browser → external host | Native links open separately hosted applications. | Public destination URLs. No credentials or user input. |
| npm registry → workspace | Installation uses the tracked dependency lockfile. | Locked package artifacts. |

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|---|---|---|---|---|---|---|
| T-01-01 | Spoofing | Outbound hrefs | medium | mitigate | All three approved URLs return HTTP 200. Rendered tests check exact URLs. | closed |
| T-01-02 | Tampering | New-tab anchors | low | mitigate | Both renderer groups use `target="_blank"` and `rel="noopener noreferrer"`. Rendered tests pass. | closed |
| T-01-SC | Tampering | npm package installs | high | mitigate | Execution records locked installation. Phase task commits contain no manifest or lockfile changes after reconciliation. | closed |

## Evidence

- `clone-reframed-online-website/src/lib/links.ts:14`: the three approved static destinations remain present.
- `clone-reframed-online-website/src/components/IndexSection.tsx:139`: primary links retain safe new-tab attributes.
- `clone-reframed-online-website/src/components/IndexSection.tsx:160`: Creative Garage links retain the same attributes.
- `tests/standalone-project-links.test.ts`: four rendered-output tests pass on 2026-11-29.
- Redirected GET checks return HTTP 200 for all three Phase 01 destinations on 2026-11-29.
- MI4Inc. redirects to `https://www.mi4inc.com/`.
- Root manifest dependencies and workspaces match the root record in `package-lock.json`.
- `git diff 30a2e24 7c0c836 -- package.json package-lock.json` returns no changes.
- `01-01-SUMMARY.md` records `npm ci --ignore-scripts --no-audit --no-fund` against the tracked lockfile.
- Scope: the existing planned register. This review does not audit later project destinations or every dependency.

## Accepted Risks Log

No accepted risks.

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|---|---|---|---|---|
| 2026-11-29 | 3 | 3 | 0 | OpenCode |

## Sign-Off

- [x] All threats have a disposition.
- [x] Accepted risks log is complete.
- [x] `threats_open: 0` checked against the `high` blocking threshold.
- [x] Frontmatter status is `verified`.

**Approval:** verified 2026-11-29
