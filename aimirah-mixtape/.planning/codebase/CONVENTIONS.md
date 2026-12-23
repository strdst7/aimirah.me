# Coding Conventions — aimirah.mixtape

Scope: `aimirah-mixtape/` (application source under `src/`, generators under `scripts/`,
contract tests under monorepo-root `tests/`). Follow the surrounding file when editing;
mixtape uses single quotes while some sibling apps use double quotes.

## Quote and Formatting Style

- TypeScript/TSX in `src/` uses **single quotes** for imports and strings
  (`import researchSide from '../data/researchSide.json';`), 2-space indentation, semicolons.
- JSON files are 2-space indented (`JSON.stringify(obj, null, 2)` in generators).
- `scripts/*.mjs` use ESM (`import ... from 'node:fs'`), single quotes, no external deps.
- Markdown docs wrap prose at ~90 chars; tables aligned with pipes.
- No Prettier/ESLint config in the repo; `tsc --noEmit` is the enforced gate
  (`npm run typecheck -w aimirah-mixtape`).

## Naming Patterns

- React components: PascalCase filename + default export, one view per file in
  `src/components/` (e.g. `ResearchView.tsx`).
- Constants: UPPER_SNAKE_CASE for exported data (`UPSTREAM`, `SITE_URL`, `CLI_PACKAGE`,
  `TYPE_META`, `CATALOG_BY_TYPE`).
- Functions: camelCase, verb-first (`buildSingleInstallCmd`, `buildUpstreamUrl`,
  `formatComponentTitle`, `stripExt`).
- Types/interfaces: PascalCase in `src/types/catalog.ts` (`CatalogItem`, `ActiveRoute`,
  `ComponentTypePlural`).
- localStorage keys: `aimirah-theme`, `aimirahMixtapeCart`, `aimirahMixtapeCollections`
  (`src/App.tsx`).
- Route discriminants: lowercase kebab-case (`'browse'`, `'my-mixtapes'`, `'research'`).

## TypeScript Patterns

- `shared/tsconfig.base.json` enables `strict`, `noUnusedLocals`, `noUnusedParameters`,
  `noFallthroughCasesInSwitch`, `jsx: react-jsx`, `moduleResolution: bundler`.
- JSON imports are typed by assertion at the boundary, e.g.
  `const META = researchSide.meta as {...}` in `src/components/ResearchView.tsx` and
  `rawSnapshot as unknown as {...}` in `src/data/catalog.ts`.
- Props are declared as inline `interface ...Props` above the component; callbacks use
  `onX` naming (`onNotify`, `onBack`, `onToggleStack`).
- Component imports `React` explicitly when required by the file's style
  (`import React, { useState } from 'react';`).
- Prefer typed helper functions in `src/data/catalog.ts` over inline string building in
  components.

## Export Style

- Components: `export default function Name(...)`; helper components in the same folder.
- `src/data/catalog.ts`: named exports for constants and helpers; no default export.
- Types: named exports only.
- Scripts: top-level executable code, `export const` only for shared constants
  (`generate-static.mjs` exports `SITE_URL`).

## Styling Conventions

- Tailwind CSS v4 utility classes inline in `className`.
- Theme uses CSS custom properties in `src/index.css` (surface/text tokens, `signal`
  accent). Both `light` (silver faceplate, default) and `dark` themes are supported by
  toggling `.light` / `.dark` on `<html>`.
- Conditional classes via template strings or `cn()` from `@aimirah/shared/cn`.
- Focus styling: global `:focus-visible` rule in `src/index.css` plus explicit
  `focus-visible:outline-*` classes on interactive controls.
- Motion respects `@media (prefers-reduced-motion: reduce)` (`src/index.css`).
- Do not add new colour literals; use existing `var(--color-*)` tokens or Tailwind palette
  classes already present.

## Import Organization

1. React / react-dom
2. workspace/external packages (`@aimirah/shared/...`)
3. local data/types (`../data/...`, `../types/...`)
4. sibling components (`./...`)

Relative imports are used throughout `src/` (the `@/` Vite alias exists but is rarely used).

## Error Handling

- localStorage parsing is wrapped in `safeJsonParse` with empty-state fallback
  (`src/App.tsx:103-118`).
- Theme bootstrap in `index.html` is wrapped in `try { ... } catch (e) {}` so blocked
  storage cannot break first paint.
- Clipboard writes go through a guarded copy helper and surface user feedback via the
  `notify` callback (`src/App.tsx`) instead of throwing.
- Build scripts fail fast: `build-research-side.mjs` exits non-zero when a file's git blob
  hash does not match the pinned `SHAS` map; `generate-static.mjs` runs before every build.

## Accessibility Patterns

- Icon-only actions carry `aria-label` / visually hidden text; icons are `aria-hidden`.
- Modals trap attention: the Research reader (`ResearchView.tsx`) and spec modal use
  labelled close buttons and keyboard-dismissable backdrops.
- Interactive elements are real `<button>` / `<a>` elements; external links use
  `target="_blank" rel="noopener noreferrer"`.
- Status changes are announced through the toast region fed by `notify`.

## Comment Style

- Comments explain *why* or provenance, not what the code does
  (`/** Public URL this site is served from. Used for canonical, sitemap and machine-readable files. */`).
- Provenance comments in `src/data/catalog.ts` and scripts record the date of verification
  (e.g. "checked against UPSTREAM.commit on 2026-12-22").
- Do not reintroduce comments describing the old aimirah-branded behaviour; those are
  superseded by the honest-upstream contract (`README.md`, `tests/mixtape-catalog.test.ts`).

## Function and Module Design

- `src/data/catalog.ts` is the single derivation layer; keep pure functions there
  (`stripExt`, `formatComponentTitle`, `buildSingleInstallCmd`, `buildUpstreamUrl`) so
  components never construct install commands or upstream URLs manually.
- Components receive data through props or import constants; no component fetches data.
- Where logic is duplicated (flag maps in `src/data/catalog.ts` and
  `scripts/generate-static.mjs`), change both together and let the contract test catch drift.
