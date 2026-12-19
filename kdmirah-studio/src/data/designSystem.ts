/**
 * Mia's own portfolio design system ("the kit"), presented in the
 * kdmirah.studio Design System section.
 *
 * Every entry carries the exact prompt that reproduces it, written so it can
 * be copied straight into an agent. This module is pure data: no React, no
 * DOM, so the root Vitest suite can validate it directly.
 */

export type ColorToken = {
  slug: string;
  name: string;
  value: string;
  role: string;
  note: string;
  prompt: string;
};

export type TypefaceSpec = {
  slug: string;
  name: string;
  stack: string;
  weights: string;
  role: string;
  sample: string;
  prompt: string;
};

export type GeometrySpec = {
  slug: string;
  name: string;
  value: string;
  note: string;
};

export type ComponentSpec = {
  slug: string;
  name: string;
  kind: "cta" | "plate" | "row" | "prompt" | "tag" | "marquee";
  caption: string;
  prompt: string;
};

export const DESIGN_SYSTEM = {
  version: "v1.0",
  handle: "kdmirah.atelier / design system",
  title: "My own taste, written down.",
  intro:
    "Every portfolio I ship starts from the same kit: an ink ground, bone type, one signal orange, sharp corners and mono labels. Nothing here is borrowed. Below are the tokens, the type, the pieces — and the exact prompt for each.",
  masterPrompt:
    "Build a portfolio page in my own design system. Ground: #050505 ink with #ece9e2 bone text; raise surfaces only one step to #0d0d0c coal. Use one accent, signal orange #ff4d00, sparingly (CTA, focus ring, selection, a single rule). Type: Anton for uppercase display headlines, Space Grotesk for UI and body, Space Mono for labels, indexes and prompt text. Sharp corners everywhere; 1px hairline borders at rgba(236, 233, 226, 0.16); spacing on a 4-point scale from 4 to 96. Motion: 240ms cubic-bezier(0.16, 1, 0.3, 1), no bounce. Layout: 12-column grid, max width 1440px, numbered mono section labels (01, 02, 03...). Every section states what it is in one line, then shows the work. No gradients, no glass, no second accent colour.",
} as const;

export const COLOR_TOKENS: ColorToken[] = [
  {
    slug: "ink",
    name: "Ink",
    value: "#050505",
    role: "Ground",
    note: "The page floor. Everything sits on ink. Never a gradient.",
    prompt:
      "Set the page ground to #050505 with #ece9e2 body text. No gradients, no glow. Separate surfaces with 1px hairlines at rgba(236, 233, 226, 0.16) and let one accent (#ff4d00) carry every highlight.",
  },
  {
    slug: "coal",
    name: "Coal",
    value: "#0d0d0c",
    role: "Raised",
    note: "Cards and prompt wells. One step off the floor, never floating.",
    prompt:
      "Raise cards and prompt wells one step from the ink ground to #0d0d0c. No drop shadows; mark the edge with a 1px rgba(236, 233, 226, 0.16) border and keep corners square.",
  },
  {
    slug: "bone",
    name: "Bone",
    value: "#ece9e2",
    role: "Type",
    note: "Body, headings and inverted plates. Warm, never pure white.",
    prompt:
      "Use #ece9e2 for all type on dark surfaces and as the background for inverted 'paper' plates. Never use pure white; secondary text drops to rgba(236, 233, 226, 0.72).",
  },
  {
    slug: "smoke",
    name: "Smoke",
    value: "#8b877d",
    role: "Meta",
    note: "Labels, years, captions and disabled states.",
    prompt:
      "Set labels, captions, years and meta text in smoke #8b877d, Space Mono uppercase with 0.14em tracking. Keep it at 10.5 to 12px, tabular numbers on.",
  },
  {
    slug: "signal",
    name: "Signal",
    value: "#ff4d00",
    role: "Accent",
    note: "One accent only: CTA, focus, selection, a single hairline.",
    prompt:
      "Use signal orange #ff4d00 as the only accent: filled CTAs with #050505 labels, the 2px focus outline, ::selection, and at most one rule per section. Never tint large surfaces with it.",
  },
  {
    slug: "paper",
    name: "Paper",
    value: "#f4f1e9",
    role: "Light plate",
    note: "For inversions, case studies and print-like spreads.",
    prompt:
      "When a section needs to feel printed, invert to a #f4f1e9 paper plate with #050505 text and the same hairline border in rgba(5, 5, 5, 0.16). Keep signal orange as the single accent and square corners.",
  },
];

export const TYPEFACES: TypefaceSpec[] = [
  {
    slug: "anton",
    name: "Anton",
    stack: '"Anton", "Arial Narrow", sans-serif',
    weights: "400",
    role: "Display",
    sample: "Portfolio / 2026",
    prompt:
      "Set display headlines and big index numbers in Anton, uppercase, line-height 0.86, letter-spacing 0.005em, fluid size clamp(3rem, 8vw, 8rem). Two lines maximum, never body copy.",
  },
  {
    slug: "space-grotesk",
    name: "Space Grotesk",
    stack: '"Space Grotesk", ui-sans-serif, system-ui, sans-serif',
    weights: "400 · 500 · 600 · 700",
    role: "Text & UI",
    sample: "Design is a decision, not a decoration.",
    prompt:
      "Use Space Grotesk for all body and UI text: 16px body at line-height 1.6, 600 for subheads and buttons. Keep paragraph measure under 62 characters.",
  },
  {
    slug: "space-mono",
    name: "Space Mono",
    stack: '"Space Mono", ui-monospace, SFMono-Regular, monospace',
    weights: "400 · 700",
    role: "Labels & prompts",
    sample: "01 / PROMPT — copy what ships.",
    prompt:
      "Use Space Mono for section labels, file indexes, metadata and prompt text: 10.5 to 12px, uppercase with 0.14em tracking on labels, 1.7 line-height for prompt paragraphs, tabular numbers on.",
  },
];

export const SPACING_STEPS = [4, 8, 12, 16, 24, 32, 48, 64, 96] as const;

export const GEOMETRY: GeometrySpec[] = [
  { slug: "spacing", name: "Spacing", value: "4 → 96", note: "4-point base scale" },
  { slug: "radius", name: "Radius", value: "0 / 2px", note: "Capsules only on chips" },
  { slug: "border", name: "Border", value: "1px · 16% bone", note: "Hairlines, never shadows" },
  { slug: "grid", name: "Grid", value: "12 col · 1440px", note: "Max width, 24px gutters" },
  { slug: "motion", name: "Motion", value: "240ms · expo-out", note: "cubic-bezier(0.16, 1, 0.3, 1)" },
  { slug: "marquee", name: "Marquee", value: "24s · linear", note: "Paused for reduced motion" },
];

export const GEOMETRY_PROMPT =
  "Lay out on a 12-column grid with max width 1440px and 24px gutters. Space everything on a 4-point scale (4, 8, 12, 16, 24, 32, 48, 64, 96). Keep corners square; use a 2px radius only on hairline chips. Borders are 1px at rgba(236, 233, 226, 0.16), never shadows. Motion is 240ms cubic-bezier(0.16, 1, 0.3, 1); marquees run 24s linear and stop under prefers-reduced-motion.";

export const COMPONENTS: ComponentSpec[] = [
  {
    slug: "signal-cta",
    name: "Signal CTA",
    kind: "cta",
    caption: "Flat signal block, ink label, no radius. One per view.",
    prompt:
      "Render a CTA as a sharp-cornered #ff4d00 block, 48px tall, with a #050505 Space Mono uppercase label (13px, 700, tracking 0.08em) and a right arrow. Hover nudges the arrow 2px right; focus is a 2px #ece9e2 outline at 2px offset. No radius, no shadow, no gradient.",
  },
  {
    slug: "index-plate",
    name: "Index plate",
    kind: "plate",
    caption: "Number, title, year. A catalog card, not a hero card.",
    prompt:
      "Render an index plate on #0d0d0c inside a 1px rgba(236, 233, 226, 0.16) border: a large Anton number in the top-left, a Space Mono category label in smoke at the top-right, and an uppercase Space Grotesk 600 title with a small year line at the bottom. Square corners, 16px padding, no shadow.",
  },
  {
    slug: "project-row",
    name: "Project row",
    kind: "row",
    caption: "Hairline-separated row. Title turns signal on hover.",
    prompt:
      "Build a project list as full-width rows split by 1px rgba(236, 233, 226, 0.16) rules: index in Space Mono smoke, project title in Space Grotesk 600 at 20px, role and year right-aligned in Space Mono 11px smoke. On hover the title turns #ff4d00 and the arrow translates 4px right; wrap the whole row in one anchor with a 2px focus outline.",
  },
  {
    slug: "prompt-block",
    name: "Prompt block",
    kind: "prompt",
    caption: "Coal well, mono text, copy button in the corner.",
    prompt:
      "Render a prompt block as a #0d0d0c coal well with a 1px hairline border: header row with a Space Mono uppercase label 'PROMPT' in smoke and a #ff4d00 'COPY' button (ink label, 32px tall, square), then the prompt in Space Mono 12px at line-height 1.7 in rgba(236, 233, 226, 0.82), whitespace preserved.",
  },
  {
    slug: "tag-chip",
    name: "Tag chip",
    kind: "tag",
    caption: "Hairline box, uppercase mono, square corners.",
    prompt:
      "Render tags as square-cornered boxes with a 1px rgba(236, 233, 226, 0.16) border and no fill: Space Mono uppercase 10.5px, tracking 0.12em, smoke text, 6px 8px padding. No pills, no rounded corners.",
  },
  {
    slug: "marquee-band",
    name: "Marquee band",
    kind: "marquee",
    caption: "Signal band between sections. Repetition as texture.",
    prompt:
      "Add a full-bleed #ff4d00 band between sections with an uppercase Anton line at 20px in #050505, repeating 'AVAILABLE FOR AI ENGINEERING ROLES —' separated by square dots. Duplicate the track and animate translateX(0 → -50%) over 24s linear, pausing under prefers-reduced-motion.",
  },
];
