# aimirah.mixtape

A browsable index of 350 Claude Code components drawn from the open-source
[claude-code-templates](https://github.com/davila7/claude-code-templates) catalogue
by Daniel (San) Ávila (MIT). Live at <https://aimirah-mixtape.vercel.app/>.

## What this site is — and is not

- **It is a browser.** It shows metadata for each component: name, category,
  description, upstream author, licence, download count, SkillSpector scan result
  (as recorded upstream), a link to the real file on GitHub, and an install command.
- **It is not a mirror.** It does not host or reproduce component files. The
  "FILE" panel on a detail page shows the upstream link and the verified install
  command, not the file body.
- **It does not publish its own CLI.** Every install command calls the upstream
  package: `npx claude-code-templates@latest <flag> <category>/<name>`.
- Earlier versions of this app dispatched to `npx aimirah-mixtape@latest` and
  `@aimirah-mcp/*`, neither of which exists on npm, and showed generated placeholder
  "source" as if it were the component. Both are gone; `tests/mixtape-catalog.test.ts`
  fails if either returns.

## Provenance

| Field | Source |
| --- | --- |
| Components (350 rows) | `src/data/catalogSnapshot.json`, upstream snapshot of 2026-10-19 |
| Install flags | upstream `claude-code-templates` CLI v1.34.3 |
| Path verification | `src/data/upstream-manifest.json` — all 350 paths checked against commit `ab51299` on 2026-12-22 |
| Plugins (17) | upstream `cli-tool/components/plugins/*/source.json`; repo, commit, licence and stars read from GitHub on 2026-12-22 |

The snapshot this site started from had 302 rows whose author was pre-labelled
`aimirah` and its descriptions find-and-replaced with this site's name. Those labels
are discarded: author is empty unless upstream names one, and descriptions are shown
as upstream wrote them.

## Static files

`npm run generate:static` (also run automatically as `prebuild`) writes:

- `public/catalog.json` — every component with `upstreamUrl` and `installCommand`
- `public/llms.txt` — plain-text index for agents
- `public/openapi.json` — contract for the two files above
- `public/robots.txt`, `public/sitemap.xml` — pointing at the Vercel deployment

## Development

```sh
npm run dev        # vite
npm run typecheck
npm run build      # regenerates static files, then tsc + vite build
npx vitest run     # from the repo root; includes tests/mixtape-catalog.test.ts
```

## Licence

Site code is GPL-3.0 (repository licence). Upstream catalogue content is MIT —
see [`LICENSE-UPSTREAM`](LICENSE-UPSTREAM). Claude Code and claude-code-templates are
the work of their respective authors; this site is independent and not affiliated
with them.
