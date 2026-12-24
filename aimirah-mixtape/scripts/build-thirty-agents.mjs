#!/usr/bin/env node
// Builds src/data/thirtyAgents.json from the README of FareedKhan-dev/thirty-agents.
//
//   THIRTY_AGENTS_README=/workspace/thirty-agents/README.md node scripts/build-thirty-agents.mjs
//
// The source is Fareed Khan's "Thirty AI Agents, Each Tested Against a Simple Design"
// course (MIT). Only the README is read, and it is pinned two ways:
//   - the commit is fixed below (COMMIT)
//   - the README bytes must hash to the git blob SHA GitHub serves at that commit
// so the JSON can never drift from the text it cites. If no local file is given the
// script fetches the README from the pinned raw.githubusercontent.com URL.
//
// Nothing here is rewritten or invented: every field is the README's own sentence,
// and every link points at the file in the repository at COMMIT.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const REPO = 'FareedKhan-dev/thirty-agents';
const COMMIT = '8e681bacb117101d347eee69de1596be0e5c2b76';
const AUTHOR = 'Fareed Khan';
const LICENSE = 'MIT (code); each chapter sample keeps its own licence';
const README_BLOB = '8a431e122b6e073b5d9a69227b1a4fd1500a556f';
const RAW_URL = `https://raw.githubusercontent.com/${REPO}/${COMMIT}/README.md`;
const BLOB_URL = `https://github.com/${REPO}/blob/${COMMIT}`;

const blobSha = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

async function loadReadme() {
  const local = process.env.THIRTY_AGENTS_README;
  if (local && existsSync(local)) return readFileSync(local);
  const res = await fetch(RAW_URL);
  if (!res.ok) throw new Error(`cannot fetch ${RAW_URL}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

const buf = await loadReadme();
const sha = blobSha(buf);
if (sha !== README_BLOB) {
  throw new Error(
    `README blob ${sha} does not match the pinned ${README_BLOB} — refusing to build from drifted text`
  );
}

const lines = buf.toString('utf8').split(/\r?\n/);

// Split into chapters: "#### N. Title", with the enclosing "### Part X · ..." heading.
const chapters = [];
let part = null;
let cur = null;
for (const line of lines) {
  const partMatch = /^### (Part [A-Z] · .+)$/.exec(line);
  if (partMatch) {
    part = partMatch[1].trim();
    continue;
  }
  const chMatch = /^#### (\d+)\. (.+)$/.exec(line);
  if (chMatch) {
    cur = { n: Number(chMatch[1]), title: chMatch[2].trim(), part, lines: [] };
    chapters.push(cur);
    continue;
  }
  if (/^#{1,3} /.test(line)) {
    cur = null;
    continue;
  }
  if (cur) cur.lines.push(line);
}

const stripMd = (s) =>
  s
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .trim();

const VERDICTS = { ahead: 'ahead', 'same result': 'same result', 'trade-off': 'trade-off', behind: 'behind' };
const EXPECTED = { ahead: 10, 'same result': 13, 'trade-off': 6, behind: 1 };

const items = chapters.map((ch) => {
  const body = ch.lines.join('\n').trim();
  const figure = /!\[[^\]]*\]\(([^)]+)\)/.exec(body)?.[1] ?? null;
  const para = body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => p && !p.startsWith('!') && !p.startsWith('- '));
  if (!para) throw new Error(`chapter ${ch.n}: no summary paragraph`);

  const field = (label) => {
    const m = new RegExp(`^- \\*\\*${label}:\\*\\* (.+)$`, 'm').exec(body);
    return m ? m[1].trim() : null;
  };
  const simplest = field('Simplest design');
  const result = field('Result');
  const verdictRaw = field('Verdict');
  const codeRaw = field('Code');
  if (!simplest || !result || !verdictRaw || !codeRaw) {
    throw new Error(`chapter ${ch.n}: missing one of simplest/result/verdict/code`);
  }

  const verdictMatch = /^\*\*(.+?)\*\*\.? (.+)$/.exec(verdictRaw);
  const verdictKind = verdictMatch ? VERDICTS[verdictMatch[1]] : undefined;
  if (!verdictKind) throw new Error(`chapter ${ch.n}: unknown verdict "${verdictRaw}"`);
  const verdictNote = stripMd(verdictMatch[2]);

  const codeLink = /\[`([^`]+)`\]\(([^)]+)\)/.exec(codeRaw);
  if (!codeLink) throw new Error(`chapter ${ch.n}: no code link`);
  const [, codeName, codePath] = codeLink;
  const run = /· \*\*Run:\*\* `([^`]+)`/.exec(codeRaw)?.[1] ?? null;
  const runNote = run ? null : /· \*\*Run:\*\* ([^·]+)/.exec(codeRaw)?.[1]?.trim() ?? null;
  const data = /· \*\*Data:\*\* (.+?) · \*\*Spent building it:\*\*/.exec(codeRaw)?.[1]?.trim() ?? null;
  const spent = /\*\*Spent building it:\*\* (.+)$/.exec(codeRaw)?.[1]?.trim() ?? null;

  return {
    n: ch.n,
    title: ch.title,
    part: ch.part,
    summary: stripMd(para.replace(/\n/g, ' ')),
    simplest: stripMd(simplest),
    result: stripMd(result),
    verdictKind,
    verdictNote,
    codeName,
    codePath,
    codeUrl: `${BLOB_URL}/${codePath}`,
    runPath: run,
    runNote,
    data,
    spent,
    figure,
    figureUrl: figure ? `${BLOB_URL}/${figure}` : null,
  };
});

if (items.length !== 30) throw new Error(`expected 30 chapters, parsed ${items.length}`);
for (let i = 0; i < items.length; i++) {
  if (items[i].n !== i + 1) throw new Error(`chapter order broken at ${i + 1}: got ${items[i].n}`);
}
const tally = {};
for (const item of items) tally[item.verdictKind] = (tally[item.verdictKind] ?? 0) + 1;
for (const [kind, count] of Object.entries(EXPECTED)) {
  if (tally[kind] !== count) {
    throw new Error(`verdict tally mismatch for "${kind}": README table says ${count}, parsed ${tally[kind]}`);
  }
}

// Headline claims copied from the README's "At a glance" table.
const atGlance = {};
for (const m of lines.join('\n').matchAll(/^\| \*\*(.+?)\*\* \| (.+?) \|$/gm)) {
  atGlance[stripMd(m[1])] = stripMd(m[2]);
}
for (const key of ['Architectures', 'Data', 'Building it', 'Replaying it', 'The course', 'The code']) {
  if (!atGlance[key]) throw new Error(`README "At a glance" row missing: ${key}`);
}

const out = {
  meta: {
    repo: REPO,
    url: `https://github.com/${REPO}`,
    commit: COMMIT,
    author: AUTHOR,
    license: LICENSE,
    readmeBlob: README_BLOB,
    readmeUrl: `${BLOB_URL}/README.md`,
    builtAt: new Date().toISOString().slice(0, 10),
    note:
      'Read from the repository README at the pinned commit. The page links to the real code; it does not ship the course files.',
    atGlance,
  },
  items,
};

writeFileSync(resolve(root, 'src/data/thirtyAgents.json'), JSON.stringify(out, null, 2) + '\n');
console.log(
  `build-thirty-agents: wrote src/data/thirtyAgents.json (${items.length} chapters: ` +
    Object.entries(tally)
      .map(([k, v]) => `${v} ${k}`)
      .join(', ') +
    ')'
);
