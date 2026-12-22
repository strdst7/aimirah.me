#!/usr/bin/env node
// Builds src/data/researchSide.json from a local MixtapeTools checkout.
//
//   MIXTAPETOOLS_DIR=/workspace/MixtapeTools node scripts/build-research-side.mjs
//
// MixtapeTools is Scott Cunningham's research toolkit (use freely; attribution
// appreciated). Unlike the davila7 catalogue, its files are small and the author
// asks only for credit, so the Research side ships the *real* file text — read
// straight from the checkout — and records the commit it came from.
//
// The script refuses to build if any file differs from the blob hash GitHub serves
// at the pinned commit, so the committed JSON can never drift from what it cites.

import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = process.env.MIXTAPETOOLS_DIR || '/workspace/MixtapeTools';

const REPO = 'scunning1975/MixtapeTools';
const COMMIT = '9163a2e791db841870571598a70aaf6accd816f1';
const AUTHOR = 'Scott Cunningham';
const LICENSE = 'Use freely — attribution appreciated (MixtapeTools README)';

// Git blob hashes of every file above, as served by GitHub at COMMIT. A file whose
// content is not byte-identical to upstream fails the build.
const SHAS = {
  '.claude/skills/referee2/SKILL.md': '4ff76d2ff510d1cd1fec083816204e0d16db3894',
  '.claude/skills/blindspot/SKILL.md': '78e833796d40b9ae78f736a1d21b75a09a1dfab7',
  '.claude/skills/bibcheck/SKILL.md': 'cba1b278b25b93ac85d2f5fed6a73654799c1c52',
  '.claude/skills/bibcheck/methodology.md': '303d442f2983e18fd027e736197bff136f0a60d3',
  '.claude/skills/split-pdf/SKILL.md': '7fd966fe7f0de4046239ecd522ce12d4c5bda267',
  '.claude/skills/split-pdf/methodology.md': '4c735f714890ef0666c74bff18d0da3071b900f9',
  '.claude/skills/tikz/SKILL.md': '7bc0a0159fa1f7dc40bce114740782174bcf504b',
  '.claude/skills/newproject/SKILL.md': '2349f0acc34416733537ab5640c07eda4ccb8f92',
  '.claude/skills/compiledeck/SKILL.md': '49e402904833c863721cc4e73515f08af1e05173',
  '.claude/skills/compiledeck/domain_patterns.md': '52b0fc3575673ecbc3f0ec6843d186f59a153a01',
  '.claude/skills/compiledeck/palette_reference.md': '7b362e6602ff8d1bfa064003fa183f7b510b7639',
  '.claude/skills/compiledeck/tikz_rules.md': '1bc70e760beab87b50610584cda1789684da0217',
  '.claude/commands/newproject.md': '012dea6229bb2609374f454ac3a6431320d16252',
  'hooks/protect-raw-data/protect-raw-data.sh': '87e9626b0203537923804da161d902a1d44a0f22',
  'hooks/protect-raw-data/check_raw.sh': '45f8948d2cc42f3cd40e7cea132bd1c5ea56d8fd',
  'hooks/protect-raw-data/seal_raw.sh': '13263bedc0012f3300be01c61b4a926f12aec3b0',
  'hooks/protect-raw-data/raw_manifest.py': '5b621d81a4c9690ecbcefab08e3f5c0dc31f518a',
  'hooks/protect-raw-data/README.md': 'faa53e26fdb5236dac6421572b576a8daa47c6e8',
  'claude/CLAUDE.md': '6f48cf93f841fbca8a30c48a4ee21e0cce5c18f0',
};

const blobSha = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

const items = [
  {
    id: 'referee2',
    name: 'referee2',
    kind: 'skill',
    command: '/referee2',
    sourcePath: '.claude/skills/referee2/SKILL.md',
    files: ['.claude/skills/referee2/SKILL.md'],
    tagline: 'A fresh-session audit that files a report and never edits your code.',
    note: 'Two modes: "deck" reviews slides, "code" audits cross-language replication (R / Stata / Python to six decimals).',
    install: 'skill',
  },
  {
    id: 'blindspot',
    name: 'blindspot',
    kind: 'skill',
    command: '/blindspot',
    sourcePath: '.claude/skills/blindspot/SKILL.md',
    files: ['.claude/skills/blindspot/SKILL.md'],
    tagline: 'Peripheral-vision audit: what the author can no longer see in their own output.',
    note: 'Run it when the results exist and the interpretation is about to happen — before the story hardens.',
    install: 'skill',
  },
  {
    id: 'bibcheck',
    name: 'bibcheck',
    kind: 'skill',
    command: '/bibcheck',
    sourcePath: '.claude/skills/bibcheck/SKILL.md',
    files: ['.claude/skills/bibcheck/SKILL.md', '.claude/skills/bibcheck/methodology.md'],
    tagline: 'Many-agent bibliography audit: one narrow agent per citation or per field.',
    note: 'Catches mixed-up entries — one paper’s title with another’s authors — and unverifiable references.',
    install: 'skill',
  },
  {
    id: 'split-pdf',
    name: 'split-pdf',
    kind: 'skill',
    command: '/split-pdf',
    sourcePath: '.claude/skills/split-pdf/SKILL.md',
    files: ['.claude/skills/split-pdf/SKILL.md', '.claude/skills/split-pdf/methodology.md'],
    tagline: 'Split a paper into 4-page chunks and read them three at a time.',
    note: 'The rule in the skill is blunt: never read a full PDF. Splits avoid the context crash and the shallow summary.',
    install: 'skill',
  },
  {
    id: 'tikz',
    name: 'tikz',
    kind: 'skill',
    command: '/tikz',
    sourcePath: '.claude/skills/tikz/SKILL.md',
    files: ['.claude/skills/tikz/SKILL.md'],
    tagline: 'Three visual-collision checks for figures that compile cleanly but look wrong.',
    note: 'Label collisions, label-to-object whitespace, labels touching or leaving the frame. One pass, then exit.',
    install: 'skill',
  },
  {
    id: 'newproject',
    name: 'newproject',
    kind: 'skill',
    command: '/newproject',
    sourcePath: '.claude/skills/newproject/SKILL.md',
    files: ['.claude/skills/newproject/SKILL.md', '.claude/commands/newproject.md'],
    tagline: 'Scaffold a research project: folders, CLAUDE.md, documented README.',
    note: 'The slash command is included alongside the skill so /newproject works after copying both.',
    install: 'newproject',
  },
  {
    id: 'compiledeck',
    name: 'compiledeck',
    kind: 'skill',
    command: '/compiledeck',
    sourcePath: '.claude/skills/compiledeck/SKILL.md',
    files: [
      '.claude/skills/compiledeck/SKILL.md',
      '.claude/skills/compiledeck/domain_patterns.md',
      '.claude/skills/compiledeck/palette_reference.md',
      '.claude/skills/compiledeck/tikz_rules.md',
    ],
    tagline: 'Beamer decks under the Rhetoric of Decks: measurable rules, not exhortations.',
    note: 'Pairs with /referee2 --deck and /tikz.',
    install: 'skill',
  },
  {
    id: 'protect-raw-data',
    name: 'protect-raw-data',
    kind: 'hook',
    command: 'protect-raw-data',
    sourcePath: 'hooks/protect-raw-data/protect-raw-data.sh',
    files: [
      'hooks/protect-raw-data/protect-raw-data.sh',
      'hooks/protect-raw-data/seal_raw.sh',
      'hooks/protect-raw-data/raw_manifest.py',
      'hooks/protect-raw-data/check_raw.sh',
      'hooks/protect-raw-data/README.md',
    ],
    tagline: 'Three layers that keep data/raw unchangeable: hook, kernel lock, SHA-256 manifest.',
    note: 'The README in the tab explains the settings.json registration; the hook alone is the friendly nudge, seal_raw.sh is the guarantee.',
    install: 'hook',
  },
  {
    id: 'claude-md',
    name: 'CLAUDE.md',
    kind: 'template',
    command: 'CLAUDE.md',
    sourcePath: 'claude/CLAUDE.md',
    files: ['claude/CLAUDE.md'],
    tagline: 'The research-project CLAUDE.md template: roles, rules, what the agent may and may not touch.',
    note: 'Copy into a new project root, then edit the project-specific lines.',
    install: 'claude-md',
  },
];

const cloneBase = `git clone --depth 1 https://github.com/${REPO}.git /tmp/mixtapetools`;
const installCmd = {
  skill: (id) =>
    `${cloneBase} && mkdir -p .claude/skills && cp -r /tmp/mixtapetools/.claude/skills/${id} .claude/skills/ && rm -rf /tmp/mixtapetools`,
  newproject: () =>
    `${cloneBase} && mkdir -p .claude/skills .claude/commands && cp -r /tmp/mixtapetools/.claude/skills/newproject .claude/skills/ && cp /tmp/mixtapetools/.claude/commands/newproject.md .claude/commands/ && rm -rf /tmp/mixtapetools`,
  hook: () =>
    `${cloneBase} && mkdir -p ~/.claude/hooks scripts && cp /tmp/mixtapetools/hooks/protect-raw-data/seal_raw.sh /tmp/mixtapetools/hooks/protect-raw-data/check_raw.sh /tmp/mixtapetools/hooks/protect-raw-data/raw_manifest.py scripts/ && install -m 755 /tmp/mixtapetools/hooks/protect-raw-data/protect-raw-data.sh ~/.claude/hooks/ && rm -rf /tmp/mixtapetools`,
  'claude-md': () => `${cloneBase} && cp /tmp/mixtapetools/claude/CLAUDE.md ./CLAUDE.md && rm -rf /tmp/mixtapetools`,
};

function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return {};
  const out = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w[\w-]*):\s*(.*)$/);
    if (kv) out[kv[1]] = kv[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return out;
}

const built = items.map((item) => {
  const files = item.files.map((p) => {
    const abs = resolve(src, p);
    const buf = readFileSync(abs);
    const got = blobSha(buf);
    if (SHAS[p] !== got) {
      console.error(
        `build-research-side: ${p} does not match ${REPO}@${COMMIT.slice(0, 7)}\n  expected ${SHAS[p]}\n  found    ${got}`
      );
      process.exit(1);
    }
    const content = buf.toString('utf8');
    return {
      path: p,
      bytes: statSync(abs).size,
      url: `https://github.com/${REPO}/blob/${COMMIT}/${p}`,
      content,
    };
  });
  const fm = frontmatter(files[0].content);
  return {
    id: item.id,
    name: item.name,
    kind: item.kind,
    command: item.command,
    tagline: item.tagline,
    description: fm.description || item.tagline,
    note: item.note,
    sourcePath: item.sourcePath,
    installCmd: installCmd[item.install](item.id),
    files,
  };
});

const out = {
  meta: {
    repo: REPO,
    url: `https://github.com/${REPO}`,
    commit: COMMIT,
    author: AUTHOR,
    license: LICENSE,
    builtAt: new Date().toISOString().slice(0, 10),
    note: 'File text below is copied verbatim from the commit above. Nothing here is generated or paraphrased.',
  },
  items: built,
};

writeFileSync(resolve(root, 'src/data/researchSide.json'), JSON.stringify(out, null, 2) + '\n');
const totalBytes = built.reduce((n, i) => n + i.files.reduce((m, f) => m + f.bytes, 0), 0);
console.log(
  `build-research-side: ${built.length} items, ${built.reduce((n, i) => n + i.files.length, 0)} files, ${totalBytes} bytes from ${REPO}@${COMMIT.slice(0, 7)}`
);
