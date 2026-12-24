import React, { useEffect, useMemo, useState } from 'react';

interface ThirtyAgentsItem {
  n: number;
  title: string;
  part: string;
  summary: string;
  simplest: string;
  result: string;
  verdictKind: string;
  verdictNote: string;
  codeName: string;
  codePath: string;
  codeUrl: string;
  runPath: string | null;
  runNote: string | null;
  data: string | null;
  spent: string | null;
  figure: string | null;
  figureUrl: string | null;
}

interface ThirtyAgentsMeta {
  repo: string;
  url: string;
  commit: string;
  author: string;
  license: string;
  readmeBlob: string;
  readmeUrl: string;
  builtAt: string;
  note: string;
  atGlance: Record<string, string>;
}

interface ThirtyAgentsFile {
  meta: ThirtyAgentsMeta;
  items: ThirtyAgentsItem[];
}

const VERDICT_STYLE: Record<string, { label: string; badge: string; dot: string }> = {
  ahead: {
    label: 'AHEAD',
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    dot: 'bg-emerald-400',
  },
  'same result': {
    label: 'SAME RESULT',
    badge: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    dot: 'bg-sky-400',
  },
  'trade-off': {
    label: 'TRADE-OFF',
    badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    dot: 'bg-amber-400',
  },
  behind: {
    label: 'BEHIND',
    badge: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    dot: 'bg-rose-400',
  },
};

const VERDICT_ORDER = ['ahead', 'same result', 'trade-off', 'behind'];
const GLANCE_KEYS = ['Building it', 'Replaying it', 'The code', 'The course'];

const ThirtyAgentsViewLoaded: React.FC<{
  META: ThirtyAgentsMeta;
  ITEMS: ThirtyAgentsItem[];
  onNotify: (msg: string) => void;
}> = ({ META, ITEMS, onNotify }) => {
  const [verdict, setVerdict] = useState<string>('all');
  const [part, setPart] = useState<string>('all');
  const [copied, setCopied] = useState<string | null>(null);

  const parts = useMemo(() => {
    const seen: string[] = [];
    for (const item of ITEMS) if (item.part && !seen.includes(item.part)) seen.push(item.part);
    return seen;
  }, [ITEMS]);

  const verdictCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of ITEMS) counts[item.verdictKind] = (counts[item.verdictKind] ?? 0) + 1;
    return counts;
  }, [ITEMS]);

  const shown = ITEMS.filter(
    (item) => (verdict === 'all' || item.verdictKind === verdict) && (part === 'all' || item.part === part)
  );

  const cloneCmd = `git clone https://github.com/${META.repo}.git && cd thirty-agents && uv sync`;
  const copy = (key: string, text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(key);
    onNotify(`Copied ${label}`);
    setTimeout(() => setCopied(null), 1800);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 animate-fade-in-up">
      <div className="rounded-2xl border border-[var(--color-border)] bg-gradient-to-br from-[var(--color-surface-1)] to-[var(--color-surface-2)] p-6 mb-5">
        <div className="flex flex-wrap items-center gap-3 mb-2">
          <h1 className="text-2xl font-mono font-bold text-[var(--color-text-primary)]">
            Side B · Thirty Agents
          </h1>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[var(--color-accent)]/15 text-[var(--color-accent)] border border-[var(--color-accent)]/30">
            COURSE
          </span>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] max-w-3xl leading-relaxed mb-3">
          {ITEMS.length} agent architectures from{' '}
          <a
            href={META.url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-[var(--color-accent)]"
          >
            {META.repo}
          </a>{' '}
          by {META.author} — {META.license}. Each card is one chapter of the repository README at commit{' '}
          <code className="font-mono">{META.commit.slice(0, 7)}</code>, tested by its author against the simplest
          design that could do the job. {META.note}
        </p>
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <code className="text-[11px] font-mono text-[var(--color-accent)] bg-[var(--color-surface-0)] px-3 py-1.5 rounded border border-[var(--color-border)] whitespace-pre-wrap break-all">
            {cloneCmd}
          </code>
          <button
            type="button"
            onClick={() => copy('clone', cloneCmd, 'clone command')}
            className="font-mono text-[11px] px-2.5 py-1.5 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] hover:border-[var(--color-accent)] cursor-pointer"
          >
            {copied === 'clone' ? '✓ Copied' : 'Copy'}
          </button>
          <a
            href={META.readmeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-[11px] px-2.5 py-1.5 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] hover:border-[var(--color-accent)] text-[var(--color-text-primary)]"
          >
            ↗ README @ {META.commit.slice(0, 7)}
          </a>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          {GLANCE_KEYS.map((key) => (
            <div
              key={key}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-0)]/60 px-3 py-2"
            >
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-text-tertiary)]">
                {key}
              </dt>
              <dd className="text-[11px] text-[var(--color-text-secondary)] leading-snug mt-1">
                {META.atGlance[key]}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-[11px] font-mono text-[var(--color-text-tertiary)]">
          {ITEMS.length} chapters · {VERDICT_ORDER.map((k) => `${verdictCounts[k] ?? 0} ${k}`).join(' · ')} · read{' '}
          {META.builtAt}
        </p>
      </div>

      <div className="flex flex-col gap-2 mb-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-text-tertiary)] w-14">
            Verdict
          </span>
          {['all', ...VERDICT_ORDER].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setVerdict(key)}
              className={`font-mono text-[11px] px-2.5 py-1 rounded border cursor-pointer transition-colors ${
                verdict === key
                  ? 'bg-[var(--color-accent)]/15 text-[var(--color-accent)] border-[var(--color-accent)]/40 font-semibold'
                  : 'bg-[var(--color-surface-2)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {key === 'all' ? 'All' : VERDICT_STYLE[key]?.label ?? key} (
              {key === 'all' ? ITEMS.length : verdictCounts[key] ?? 0})
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-text-tertiary)] w-14">
            Part
          </span>
          <button
            type="button"
            onClick={() => setPart('all')}
            className={`font-mono text-[11px] px-2.5 py-1 rounded border cursor-pointer transition-colors ${
              part === 'all'
                ? 'bg-[var(--color-accent)]/15 text-[var(--color-accent)] border-[var(--color-accent)]/40 font-semibold'
                : 'bg-[var(--color-surface-2)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            All parts
          </button>
          {parts.map((p, i) => (
            <button
              key={p}
              type="button"
              onClick={() => setPart(p)}
              title={p}
              className={`font-mono text-[11px] px-2.5 py-1 rounded border cursor-pointer transition-colors ${
                part === p
                  ? 'bg-[var(--color-accent)]/15 text-[var(--color-accent)] border-[var(--color-accent)]/40 font-semibold'
                  : 'bg-[var(--color-surface-2)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {String.fromCharCode(65 + i)}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="font-mono text-xs text-[var(--color-text-secondary)] py-8">
          No chapter matches that filter.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {shown.map((item) => {
            const style = VERDICT_STYLE[item.verdictKind];
            return (
              <div
                key={item.n}
                className="p-5 rounded-xl bg-[var(--color-card-bg)] border border-[var(--color-border)] hover:border-[var(--color-accent)] transition-all flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="font-mono text-[11px] text-[var(--color-text-tertiary)]">
                      #{String(item.n).padStart(2, '0')}
                    </span>
                    <span
                      className={`font-mono text-[10px] px-2 py-0.5 rounded border shrink-0 ${style?.badge ?? ''}`}
                    >
                      {style?.label ?? item.verdictKind}
                    </span>
                  </div>
                  <h3 className="font-mono text-sm font-bold text-[var(--color-text-primary)] mb-1">
                    {item.title}
                  </h3>
                  <p className="text-[10px] font-mono text-[var(--color-text-tertiary)] mb-2.5">{item.part}</p>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed mb-3">
                    {item.summary}
                  </p>
                  <dl className="space-y-1.5 text-[11px] leading-relaxed">
                    <div>
                      <dt className="inline font-mono text-[var(--color-text-tertiary)]">Simplest design: </dt>
                      <dd className="inline text-[var(--color-text-secondary)]">{item.simplest}</dd>
                    </div>
                    <div>
                      <dt className="inline font-mono text-[var(--color-text-tertiary)]">Result: </dt>
                      <dd className="inline text-[var(--color-text-secondary)]">{item.result}</dd>
                    </div>
                    <div>
                      <dt className="inline font-mono text-[var(--color-text-tertiary)]">Verdict: </dt>
                      <dd className="inline text-[var(--color-text-secondary)]">
                        <span className="font-semibold">{item.verdictKind}</span> — {item.verdictNote}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="pt-3 border-t border-[var(--color-border)]/60 space-y-2">
                  <p className="text-[10px] font-mono text-[var(--color-text-tertiary)] leading-relaxed">
                    {item.data ? `Data: ${item.data}` : null}
                    {item.data && item.spent ? ' · ' : null}
                    {item.spent ? `Built with ${item.spent}` : null}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <a
                      href={item.codeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[11px] px-2.5 py-1 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] hover:border-[var(--color-accent)] text-[var(--color-text-primary)]"
                    >
                      ↗ {item.codeName}
                    </a>
                    {item.runPath ? (
                      <a
                        href={`https://github.com/${META.repo}/blob/${META.commit}/${item.runPath}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-[11px] px-2.5 py-1 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] hover:border-[var(--color-accent)] text-[var(--color-text-primary)]"
                      >
                        ↗ run script
                      </a>
                    ) : item.runNote ? (
                      <span
                        title={item.runNote}
                        className="font-mono text-[11px] px-2.5 py-1 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text-tertiary)]"
                      >
                        run: {item.runNote}
                      </span>
                    ) : null}
                    {item.figureUrl ? (
                      <a
                        href={item.figureUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-[11px] px-2.5 py-1 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] hover:border-[var(--color-accent)] text-[var(--color-text-secondary)]"
                      >
                        ↗ GIF
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/**
 * Side B · Thirty Agents data (~28 kB) is fetched at runtime from
 * /thirty-agents.json (emitted by scripts/generate-static.mjs from the
 * hash-pinned README of FareedKhan-dev/thirty-agents) instead of being inlined.
 */
export const ThirtyAgentsView: React.FC<{ onNotify: (msg: string) => void }> = ({ onNotify }) => {
  const [data, setData] = useState<ThirtyAgentsFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    fetch('/thirty-agents.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ThirtyAgentsFile>;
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
            Could not load Side B · Thirty Agents.
          </p>
          <p className="text-xs text-[var(--color-text-secondary)] mb-3">
            {error}. The chapter list is also served as{' '}
            <a href="/thirty-agents.json" className="underline hover:text-[var(--color-accent)]">
              /thirty-agents.json
            </a>
            , and the source text is the README of{' '}
            <a
              href="https://github.com/FareedKhan-dev/thirty-agents"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-[var(--color-accent)]"
            >
              FareedKhan-dev/thirty-agents
            </a>
            .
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
        <p className="font-mono text-xs text-[var(--color-text-secondary)]">Loading Thirty Agents…</p>
        <div className="mt-4 h-32 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-bg)] animate-pulse" />
      </div>
    );
  }

  return <ThirtyAgentsViewLoaded META={data.meta} ITEMS={data.items} onNotify={onNotify} />;
};
