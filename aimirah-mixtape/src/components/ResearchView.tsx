import React, { useEffect, useState } from 'react';

interface ResearchFile {
  path: string;
  bytes: number;
  url: string;
  content: string;
}

interface ResearchItem {
  id: string;
  name: string;
  kind: string;
  command: string;
  tagline: string;
  description: string;
  note: string;
  sourcePath: string;
  installCmd: string;
  files: ResearchFile[];
}

interface ResearchMeta {
  repo: string;
  url: string;
  commit: string;
  author: string;
  license: string;
  builtAt: string;
  note: string;
}

interface ResearchSideFile {
  meta: ResearchMeta;
  items: ResearchItem[];
}

const KIND_LABEL: Record<string, string> = {
  skill: 'SKILL',
  hook: 'HOOK',
  template: 'TEMPLATE',
};

function download(name: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const ResearchViewLoaded: React.FC<{
  META: ResearchMeta;
  ITEMS: ResearchItem[];
  onNotify: (msg: string) => void;
}> = ({ META, ITEMS, onNotify }) => {
  const [openId, setOpenId] = useState<string | null>(null);
  const [fileIdx, setFileIdx] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);

  const open = ITEMS.find((i) => i.id === openId) || null;

  const copy = (key: string, text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(key);
    onNotify(`Copied ${label}`);
    setTimeout(() => setCopied(null), 1800);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 animate-fade-in-up">
      <div className="rounded-2xl border border-[var(--color-border)] bg-gradient-to-br from-[var(--color-surface-1)] to-[var(--color-surface-2)] p-6 mb-6">
        <div className="flex flex-wrap items-center gap-3 mb-2">
          <h1 className="text-2xl font-mono font-bold text-[var(--color-text-primary)]">
            Side A · Research Kit
          </h1>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[var(--color-accent)]/15 text-[var(--color-accent)] border border-[var(--color-accent)]/30">
            REAL FILES
          </span>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] max-w-3xl leading-relaxed mb-3">
          {ITEMS.length} components taken verbatim from{' '}
          <a
            href={META.url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-[var(--color-accent)]"
          >
            {META.repo}
          </a>{' '}
          by {META.author} — {META.license}. Every file below is the real text, byte-identical to commit{' '}
          <code className="font-mono">{META.commit.slice(0, 7)}</code>; nothing on this page is generated or
          paraphrased. Install commands clone that repository and copy the component into your project.
        </p>
        <p className="text-[11px] font-mono text-[var(--color-text-tertiary)]">
          {ITEMS.reduce((n, i) => n + i.files.length, 0)} files ·{' '}
          {ITEMS.reduce((n, i) => n + i.files.reduce((m, f) => m + f.bytes, 0), 0).toLocaleString()} bytes ·
          checked {META.builtAt}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {ITEMS.map((item) => (
          <div
            key={item.id}
            className="p-5 rounded-xl bg-[var(--color-card-bg)] border border-[var(--color-border)] hover:border-[var(--color-accent)] transition-all flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2.5">
                <h3 className="font-mono text-sm font-bold text-[var(--color-text-primary)] break-all">
                  {item.command}
                </h3>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[var(--color-surface-2)] text-[var(--color-text-tertiary)] border border-[var(--color-border)] shrink-0">
                  {KIND_LABEL[item.kind] || item.kind.toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed mb-2">
                {item.tagline}
              </p>
              <p className="text-[11px] text-[var(--color-text-tertiary)] leading-relaxed">
                {item.note}
              </p>
            </div>

            <div className="pt-3 border-t border-[var(--color-border)]/60 space-y-2">
              <div className="flex items-center justify-between font-mono text-[10px] text-[var(--color-text-tertiary)]">
                <span>
                  {item.files.length} file{item.files.length > 1 ? 's' : ''} · {item.files[0].path}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setOpenId(item.id);
                    setFileIdx(0);
                  }}
                  className="flex-1 py-2 rounded-lg bg-[var(--color-surface-2)] hover:bg-[var(--color-accent)] text-[var(--color-text-primary)] hover:text-white border border-[var(--color-border)] hover:border-[var(--color-accent)] font-mono text-xs font-semibold transition-colors cursor-pointer"
                >
                  Read the file
                </button>
                <button
                  type="button"
                  onClick={() => copy(`cmd-${item.id}`, item.installCmd, `${item.command} install command`)}
                  title={item.installCmd}
                  className="py-2 px-3 rounded-lg bg-[var(--color-surface-2)] hover:border-[var(--color-accent)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border)] font-mono text-xs transition-colors cursor-pointer"
                >
                  {copied === `cmd-${item.id}` ? '✓' : 'Copy cmd'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setOpenId(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[88vh] rounded-2xl bg-[var(--color-surface-1)] border border-[var(--color-border-strong)] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)]">
              <div className="min-w-0">
                <h2 className="font-mono text-base font-bold text-[var(--color-text-primary)]">
                  {open.command}
                </h2>
                <p className="text-[11px] text-[var(--color-text-secondary)] mt-1">
                  {META.repo} @ {META.commit.slice(0, 7)} · {META.author} · {META.license}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpenId(null)}
                className="font-mono text-xs px-2.5 py-1 rounded border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
              >
                Close
              </button>
            </div>

            {open.files.length > 1 && (
              <div className="flex flex-wrap gap-1.5 px-5 py-3 border-b border-[var(--color-border)]">
                {open.files.map((f, i) => (
                  <button
                    key={f.path}
                    type="button"
                    onClick={() => setFileIdx(i)}
                    className={`font-mono text-[11px] px-2.5 py-1 rounded border cursor-pointer transition-colors ${
                      i === fileIdx
                        ? 'bg-[var(--color-accent)]/15 text-[var(--color-accent)] border-[var(--color-accent)]/40 font-semibold'
                        : 'bg-[var(--color-surface-2)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    {f.path.split('/').pop()}
                  </button>
                ))}
              </div>
            )}

            <div className="px-5 py-3 border-b border-[var(--color-border)] space-y-2">
              <code className="block text-[11px] font-mono text-[var(--color-accent)] bg-[var(--color-surface-0)] px-3 py-2 rounded border border-[var(--color-border)] whitespace-pre-wrap break-all">
                {open.installCmd}
              </code>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => copy(`m-${open.id}`, open.installCmd, 'install command')}
                  className="font-mono text-[11px] px-2.5 py-1 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] hover:border-[var(--color-accent)] cursor-pointer"
                >
                  {copied === `m-${open.id}` ? '✓ Copied' : 'Copy install command'}
                </button>
                <button
                  type="button"
                  onClick={() => copy(`f-${open.id}-${fileIdx}`, open.files[fileIdx].content, open.files[fileIdx].path)}
                  className="font-mono text-[11px] px-2.5 py-1 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] hover:border-[var(--color-accent)] cursor-pointer"
                >
                  {copied === `f-${open.id}-${fileIdx}` ? '✓ Copied' : 'Copy file'}
                </button>
                <button
                  type="button"
                  onClick={() => download(open.files[fileIdx].path.split('/').pop() || 'file.txt', open.files[fileIdx].content)}
                  className="font-mono text-[11px] px-2.5 py-1 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] hover:border-[var(--color-accent)] cursor-pointer"
                >
                  Download
                </button>
                <a
                  href={open.files[fileIdx].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[11px] px-2.5 py-1 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] hover:border-[var(--color-accent)] text-[var(--color-text-primary)]"
                >
                  ↗ View on GitHub
                </a>
                <span className="font-mono text-[10px] text-[var(--color-text-tertiary)] ml-auto truncate">
                  {open.files[fileIdx].path} · {open.files[fileIdx].bytes.toLocaleString()} bytes
                </span>
              </div>
            </div>

            <div className="overflow-auto px-5 py-4 bg-[var(--color-surface-0)]">
              <pre className="font-mono text-[11px] leading-relaxed text-[var(--color-text-primary)] whitespace-pre-wrap break-words">
                {open.files[fileIdx].content}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Side A · Research Kit data (~138 kB) is fetched at runtime from
 * /research-side.json (emitted by scripts/generate-static.mjs from the
 * hash-pinned Research data) instead of being inlined in the shell.
 */
export const ResearchView: React.FC<{ onNotify: (msg: string) => void }> = ({ onNotify }) => {
  const [data, setData] = useState<ResearchSideFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    fetch('/research-side.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ResearchSideFile>;
      })
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="max-w-xl rounded-xl border border-[var(--color-border)] bg-[var(--color-card-bg)] p-5">
          <p className="font-mono text-sm font-bold text-[var(--color-text-primary)] mb-2">
            Could not load the Research Kit.
          </p>
          <p className="text-xs text-[var(--color-text-secondary)] mb-3">
            {error}. The paths, byte counts and install commands for these files are listed under{' '}
            researchSide in{' '}
            <a href="/catalog.json" className="underline hover:text-[var(--color-accent)]">
              /catalog.json
            </a>
            ; the file text itself is fetched from this page only.
          </p>
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className="px-3 py-1.5 rounded bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white font-mono text-xs font-semibold cursor-pointer"
          >
            Reload
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-8">
        <p className="font-mono text-xs text-[var(--color-text-secondary)]">Loading Research Kit…</p>
        <div className="mt-4 h-32 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-bg)] animate-pulse" />
      </div>
    );
  }

  return <ResearchViewLoaded META={data.meta} ITEMS={data.items} onNotify={onNotify} />;
};
