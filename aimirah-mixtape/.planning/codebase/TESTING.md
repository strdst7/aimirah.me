# Testing Patterns — aimirah.mixtape

## Status

Automated coverage exists at the **monorepo root**: `tests/mixtape-catalog.test.ts`
(12 Vitest tests) guards this app's contracts. There are no component/E2E tests for the
mixtape UI yet (see `.planning/todos/pending/` in the outer aimirah.me repo).

## Test Framework

- **Vitest 5.1.0** (root `package.json` devDependency), Node environment.
- Root config `vitest.config.ts` includes `tests/**/*.test.ts`, `environment: 'node'`.
- Run all: `npm test` from `/workspace/aimirah-me-latest`.
- Run just mixtape: `npx vitest run tests/mixtape-catalog.test.ts`.

## Test File Organization

- Single contract suite: `tests/mixtape-catalog.test.ts`.
- Imports under test from `../aimirah-mixtape/src/data/catalog` and `../aimirah-mixtape/src/data/upstream-manifest.json`.
- Uses `node:fs`, `node:path`, `node:crypto` to inspect repository files directly.

## What `tests/mixtape-catalog.test.ts` Covers

1. **Upstream CLI contract** — `CLI_PACKAGE === 'npx claude-code-templates@latest'` and every
   item's `buildSingleInstallCmd` starts with the right type flag.
2. **Verified manifest** — every catalogue `path` exists in `upstream-manifest.json` and the
   manifest covers exactly the snapshot rows.
3. **No fabricated content** — detail view/source contains no placeholder/synthesized content
   markers and no dead install packages.
4. **Forbidden strings** — `src/` cannot contain `aimirah-mixtape@`, `@aimirah-mcp`,
   `https://aimirah.mixtape`, or `github.com/aimirah/`.
5. **Plugins** — plugin catalogues come from the manifest and real repos.
6. **Canonical & public files** — `index.html` canonical equals `SITE_URL`; generated
   `public/robots.txt`, `sitemap.xml`, `llms.txt`, `openapi.json`, `catalog.json` exist and
   reference the site URL.
7. **Counts** — catalogue counts match the manifest/snapshot.
8. **Research side (Side A)** — pinned commit/credit strings present; every shipped file in
   `src/data/researchSide.json` matches the git blob hash in `scripts/build-research-side.mjs`
   `SHAS` map; install commands `git clone --depth 1` the real MixtapeTools repo; static
   `catalog.json` exposes the `researchSide` section.

## Mocking / Fixtures

- None. Tests read the real committed JSON and source files; no mocks, spies, or network.

## Manual Verification Patterns Used During Development

- `npm run typecheck -w aimirah-mixtape` — `tsc --noEmit`.
- `npm run build -w aimirah-mixtape` — runs `prebuild` (static files) then `tsc` + Vite.
- `npm run preview -w aimirah-mixtape` or `python3 -m http.server` over `dist/`, then inspect
  `dist/index.html` and the public files.
- Desktop Chrome screenshots for layout/colour checks (headless HTML-only browsers do not
  paint Tailwind CSS reliably).
- Install commands were exercised end-to-end in scratch directories (MixtapeTools
  `/compiledeck` and `protect-raw-data` clones).
- Live URL checks: `https://aimirah-mixtape.vercel.app/` and public files returned 200 on
  2026-12-22.

## CI

`.github/workflows/ci.yml` runs on push/PR to `main`:

- `unit` job — `npm ci`, `npm test` at root.
- `verify` matrix — for `aimirah-mixtape`: `npm run typecheck --workspace aimirah-mixtape`,
  `npm run build --workspace aimirah-mixtape -- --configLoader runner`, then checks
  `aimirah-mixtape/dist/index.html` exists.

## Gaps and Risks

- UI components (`ResearchView`, `ComponentDetailView`, `ComponentGrid`, `App` routing) have
  no rendered/DOM tests (unlike `clone-reframed-online-website` which has
  `renderToStaticMarkup` tests).
- `scripts/build-research-side.mjs` is not exercised in CI; only its committed output is hashed.
- Snapshot freshness (350 rows, dated 2026-10-19) is not asserted against live GitHub.
- No accessibility/visual regression tests; no E2E.

## Where to Add Tests

- Contract/data rules: add an `it(...)` to `tests/mixtape-catalog.test.ts`.
- Component rendering tests: create `tests/mixtape-<area>.test.ts` using Vitest +
  `react-dom/server` `renderToStaticMarkup` (see `tests/standalone-project-links.test.ts`
  for the established pattern).
- Generator tests: import the pure helpers or run the script against a temp copy.
