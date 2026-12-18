import { Icon } from "./Icon";
import {
  COLOR_TOKENS,
  COMPONENTS,
  DESIGN_SYSTEM,
  GEOMETRY,
  GEOMETRY_PROMPT,
  SPACING_STEPS,
  TYPEFACES,
  type ComponentSpec,
} from "../data/designSystem";

type CopyFn = (text: string, message: string) => void;

const MARQUEE_LINE = "Available for AI engineering roles";

function PromptDetails({
  prompt,
  onCopy,
  copiedMessage,
  className = "mt-4",
}: {
  prompt: string;
  onCopy: CopyFn;
  copiedMessage: string;
  className?: string;
}) {
  return (
    <details className={`group border-t kd-hair pt-3 ${className}`}>
      <summary className="kd-mono flex cursor-pointer list-none items-center justify-between gap-3 text-[10.5px] uppercase tracking-[0.16em] text-kd-smoke transition-colors hover:text-kd-bone kd-focus [&::-webkit-details-marker]:hidden">
        <span>The prompt</span>
        <span
          aria-hidden="true"
          className="text-[14px] leading-none transition-transform duration-200 group-open:rotate-45"
        >
          +
        </span>
      </summary>
      <div className="mt-3 border kd-hair bg-kd-ink p-3.5">
        <p className="kd-mono text-[11.5px] leading-[1.75] whitespace-pre-wrap text-kd-bone/80">
          {prompt}
        </p>
        <button
          type="button"
          onClick={() => onCopy(prompt, copiedMessage)}
          className="kd-mono mt-3.5 inline-flex h-8 items-center gap-1.5 bg-kd-signal px-3 text-[10.5px] font-bold uppercase tracking-[0.12em] text-kd-ink transition-opacity hover:opacity-85 kd-focus"
        >
          <Icon name="copy" className="size-3" />
          Copy prompt
        </button>
      </div>
    </details>
  );
}

function BlockHeading({
  index,
  title,
  note,
}: {
  index: string;
  title: string;
  note: string;
}) {
  return (
    <div className="flex flex-col gap-3 border-t kd-hair pt-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8">
      <div className="flex items-baseline gap-4">
        <span className="kd-mono text-[11px] tracking-[0.14em] text-kd-signal">{index}</span>
        <h3 className="kd-mono text-[12px] font-bold uppercase tracking-[0.18em] text-kd-bone">
          {title}
        </h3>
      </div>
      <p className="max-w-[54ch] text-[13px] leading-[1.6] text-kd-bone/60">{note}</p>
    </div>
  );
}

function MarqueeBand() {
  return (
    <div className="overflow-hidden border-t kd-hair bg-kd-signal py-3">
      <div className="kd-marquee" aria-hidden="true">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center">
            {Array.from({ length: 4 }).map((_, i) => (
              <span
                key={i}
                className="kd-display flex items-center gap-6 px-6 text-[18px] whitespace-nowrap text-kd-ink uppercase"
              >
                {MARQUEE_LINE}
                <span className="inline-block size-2 shrink-0 bg-kd-ink" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Specimen({ kind }: { kind: ComponentSpec["kind"] }) {
  switch (kind) {
    case "cta":
      return (
        <span className="kd-mono inline-flex h-12 items-center gap-2.5 bg-kd-signal px-5 text-[13px] font-bold uppercase tracking-[0.08em] text-kd-ink">
          Start a project
          <Icon name="arrow-right" className="size-4" />
        </span>
      );
    case "plate":
      return (
        <div className="w-full max-w-[300px] border kd-hair bg-kd-ink p-4">
          <div className="flex items-start justify-between gap-4">
            <span className="kd-display text-[64px] leading-[0.8] text-kd-bone">03</span>
            <span className="kd-mono text-[10px] uppercase tracking-[0.14em] text-kd-smoke">
              Case study
            </span>
          </div>
          <p className="mt-6 text-[15px] font-semibold uppercase tracking-[0.01em] text-kd-bone">
            Pasar.Data
          </p>
          <p className="kd-mono mt-1 text-[10.5px] tracking-[0.12em] text-kd-smoke">
            Open data · 2026
          </p>
        </div>
      );
    case "row":
      return (
        <div className="w-full">
          {[
            ["01", "TrackWise AI", "AI eng.", "2026"],
            ["02", "MI4 Inc.", "Motion", "2025"],
            ["03", "Pasar.Data", "Front-end", "2025"],
          ].map(([index, title, role, year]) => (
            <div
              key={index}
              className="group/row flex items-baseline justify-between gap-3 border-b kd-hair py-2.5 first:border-t"
            >
              <span className="flex min-w-0 items-baseline gap-3">
                <span className="kd-mono text-[10px] text-kd-smoke">{index}</span>
                <span className="truncate text-[15px] font-semibold text-kd-bone transition-colors group-hover/row:text-kd-signal">
                  {title}
                </span>
              </span>
              <span className="kd-mono flex shrink-0 items-baseline gap-3 text-[10px] uppercase tracking-[0.12em] text-kd-smoke">
                <span className="hidden sm:inline">{role}</span>
                <span>{year}</span>
                <Icon
                  name="arrow-right"
                  className="size-3.5 self-center transition-transform group-hover/row:translate-x-1"
                />
              </span>
            </div>
          ))}
        </div>
      );
    case "prompt":
      return (
        <div className="w-full border kd-hair bg-kd-ink">
          <div className="flex items-center justify-between border-b kd-hair px-3 py-2">
            <span className="kd-mono text-[10px] uppercase tracking-[0.16em] text-kd-smoke">
              Prompt
            </span>
            <span className="kd-mono inline-flex h-6 items-center bg-kd-signal px-2 text-[9px] font-bold uppercase tracking-[0.12em] text-kd-ink">
              Copy
            </span>
          </div>
          <p className="kd-mono p-3 text-[11px] leading-[1.75] text-kd-bone/80">
            Build a portfolio in my own design system: ink ground, bone type, one signal orange,
            square corners, mono labels.
          </p>
        </div>
      );
    case "tag":
      return (
        <ul className="flex flex-wrap items-center justify-center gap-2">
          {["AI engineer", "Malaysia", "Design system", "2026"].map((tag) => (
            <li
              key={tag}
              className="kd-mono border kd-hair px-2 py-1.5 text-[10.5px] uppercase tracking-[0.12em] text-kd-smoke"
            >
              {tag}
            </li>
          ))}
        </ul>
      );
    case "marquee":
      return (
        <div className="w-full overflow-hidden bg-kd-signal py-2.5">
          <div className="kd-marquee" aria-hidden="true">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center">
                {Array.from({ length: 4 }).map((_, i) => (
                  <span
                    key={i}
                    className="kd-display flex items-center gap-5 px-5 text-[17px] whitespace-nowrap text-kd-ink uppercase"
                  >
                    My own taste
                    <span className="inline-block size-1.5 shrink-0 bg-kd-ink" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      );
  }
}

export function DesignSystem({ onCopy }: { onCopy: CopyFn }) {
  return (
    <section
      id="system"
      aria-labelledby="system-title"
      className="kd-system relative isolate scroll-mt-24 overflow-hidden border-t border-line"
    >
      <div aria-hidden="true" className="kd-grain pointer-events-none absolute inset-0 -z-10 opacity-40" />
      <div className="mx-auto w-full max-w-[1440px]">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b kd-hair px-4 py-3 sm:px-6 lg:px-8">
          <span className="kd-mono inline-flex items-center gap-2 text-[10.5px] uppercase tracking-[0.16em] text-kd-smoke">
            <span aria-hidden="true" className="inline-block size-2 bg-kd-signal" />
            {DESIGN_SYSTEM.handle}
          </span>
          <span className="kd-mono text-[10.5px] uppercase tracking-[0.16em] text-kd-smoke">
            {DESIGN_SYSTEM.version} · 06 colours · 03 typefaces · 06 pieces
          </span>
        </div>

        <div className="grid gap-8 border-b kd-hair px-4 pt-14 pb-12 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:pt-20 lg:pb-16">
          <div className="lg:col-span-8">
            <p className="kd-mono flex items-center gap-3 text-[10.5px] uppercase tracking-[0.16em] text-kd-smoke">
              <span className="text-kd-signal">01</span>
              The kit — portfolio, prompts, everything
            </p>
            <h2
              id="system-title"
              className="kd-display mt-6 text-[clamp(3.1rem,9.2vw,8.4rem)] leading-[0.85] text-kd-bone uppercase"
            >
              My own taste,
              <br />
              <span className="text-kd-signal">written down.</span>
            </h2>
          </div>
          <div className="flex flex-col justify-end lg:col-span-4">
            <p className="text-[16px] leading-[1.6] text-kd-bone/75">{DESIGN_SYSTEM.intro}</p>
            <button
              type="button"
              onClick={() =>
                onCopy(DESIGN_SYSTEM.masterPrompt, "Whole-kit design-system prompt copied")
              }
              className="kd-mono mt-6 inline-flex h-12 items-center gap-2 self-start bg-kd-signal px-5 text-[12px] font-bold uppercase tracking-[0.1em] text-kd-ink transition-opacity hover:opacity-85 kd-focus"
            >
              <Icon name="copy" className="size-4" />
              Copy the whole-kit prompt
            </button>
            <PromptDetails
              prompt={DESIGN_SYSTEM.masterPrompt}
              onCopy={onCopy}
              copiedMessage="Whole-kit design-system prompt copied"
            />
          </div>
        </div>

        <div className="space-y-16 px-4 py-14 sm:px-6 lg:space-y-24 lg:px-8 lg:py-20">
          <div>
            <BlockHeading
              index="02"
              title="Colour"
              note="Six values. One accent. If a seventh colour shows up, it is borrowed."
            />
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {COLOR_TOKENS.map((token) => (
                <li key={token.slug} className="min-w-0">
                  <article className="flex h-full flex-col border kd-hair bg-kd-coal">
                    <div
                      className="h-28 border-b kd-hair sm:h-32"
                      style={{ backgroundColor: token.value }}
                    />
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-baseline justify-between gap-3">
                        <h4 className="text-[18px] font-semibold tracking-[-0.01em] text-kd-bone">
                          {token.name}
                        </h4>
                        <span className="kd-mono text-[10.5px] tracking-[0.1em] text-kd-smoke">
                          {token.value.toUpperCase()}
                        </span>
                      </div>
                      <p className="kd-mono mt-2 text-[10px] uppercase tracking-[0.16em] text-kd-smoke">
                        {token.role}
                      </p>
                      <p className="mt-2 text-[13.5px] leading-[1.55] text-kd-bone/65">
                        {token.note}
                      </p>
                      <div className="mt-auto">
                        <PromptDetails
                          prompt={token.prompt}
                          onCopy={onCopy}
                          copiedMessage={`${token.name} token prompt copied`}
                        />
                      </div>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <BlockHeading
              index="03"
              title="Type"
              note="Anton for the shout. Space Grotesk for the thought. Space Mono for the receipt."
            />
            <ol className="mt-8 border-t kd-hair">
              {TYPEFACES.map((face, index) => (
                <li
                  key={face.slug}
                  className="grid gap-5 border-b kd-hair py-8 lg:grid-cols-12 lg:gap-8"
                >
                  <div className="lg:col-span-3">
                    <p className="kd-mono text-[10px] uppercase tracking-[0.16em] text-kd-smoke">
                      0{index + 1} — {face.role}
                    </p>
                    <h4 className="mt-2 text-[19px] font-semibold text-kd-bone">
                      {face.name}
                    </h4>
                    <p className="kd-mono mt-1 text-[10.5px] text-kd-smoke">
                      Weights {face.weights}
                    </p>
                    <p className="kd-mono mt-3 text-[10.5px] leading-[1.6] break-words text-kd-bone/45">
                      {face.stack}
                    </p>
                  </div>
                  <div className="min-w-0 lg:col-span-9">
                    <p
                      className={
                        face.slug === "anton"
                          ? "kd-display text-[clamp(2.6rem,6.4vw,6.4rem)] leading-[0.86] text-kd-bone uppercase"
                          : face.slug === "space-grotesk"
                            ? "text-[clamp(1.6rem,3.2vw,2.6rem)] leading-[1.1] font-semibold tracking-[-0.02em] text-kd-bone"
                            : "kd-mono text-[clamp(1rem,1.6vw,1.35rem)] leading-[1.5] text-kd-bone"
                      }
                    >
                      {face.sample}
                    </p>
                    <PromptDetails
                      prompt={face.prompt}
                      onCopy={onCopy}
                      copiedMessage={`${face.name} type prompt copied`}
                    />
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div>
            <BlockHeading
              index="04"
              title="Geometry"
              note="A 4-point scale, square corners, hairlines instead of shadows."
            />
            <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-5">
                <div className="border kd-hair bg-kd-coal p-5">
                  <p className="kd-mono text-[10px] uppercase tracking-[0.16em] text-kd-smoke">
                    Spacing scale — px
                  </p>
                  <div className="mt-6 flex items-end gap-2 sm:gap-3">
                    {SPACING_STEPS.map((step) => (
                      <div key={step} className="flex flex-1 flex-col items-start gap-2">
                        <span
                          className="block w-full bg-kd-signal"
                          style={{ height: `${Math.max(6, step / 2)}px` }}
                        />
                        <span className="kd-mono text-[10px] tabular-nums text-kd-smoke">
                          {step}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="lg:col-span-7">
                <dl className="border-t kd-hair">
                  {GEOMETRY.map((spec) => (
                    <div
                      key={spec.slug}
                      className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b kd-hair py-3"
                    >
                      <dt className="kd-mono w-24 text-[10.5px] uppercase tracking-[0.14em] text-kd-smoke">
                        {spec.name}
                      </dt>
                      <dd className="kd-mono text-[12px] text-kd-bone">{spec.value}</dd>
                      <dd className="kd-mono ml-auto text-[10.5px] text-kd-bone/50">
                        {spec.note}
                      </dd>
                    </div>
                  ))}
                </dl>
                <PromptDetails
                  prompt={GEOMETRY_PROMPT}
                  onCopy={onCopy}
                  copiedMessage="Geometry prompt copied"
                />
              </div>
            </div>
          </div>

          <div>
            <BlockHeading
              index="05"
              title="Pieces"
              note="Six live specimens. Every one renders from the tokens above and ships with its own prompt."
            />
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {COMPONENTS.map((spec, index) => (
                <li key={spec.slug} className="min-w-0">
                  <article className="flex h-full flex-col border kd-hair bg-kd-coal">
                    <div
                      className={`relative flex min-h-[220px] items-center justify-center overflow-hidden border-b kd-hair ${
                        spec.kind === "marquee" ? "p-0" : "p-6"
                      }`}
                    >
                      <Specimen kind={spec.kind} />
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-baseline justify-between gap-3">
                        <h4 className="text-[17px] font-semibold text-kd-bone">
                          {spec.name}
                        </h4>
                        <span className="kd-mono text-[10px] tracking-[0.14em] text-kd-smoke">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[13.5px] leading-[1.55] text-kd-bone/65">
                        {spec.caption}
                      </p>
                      <div className="mt-auto">
                        <PromptDetails
                          prompt={spec.prompt}
                          onCopy={onCopy}
                          copiedMessage={`${spec.name} prompt copied`}
                        />
                      </div>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <MarqueeBand />
    </section>
  );
}
