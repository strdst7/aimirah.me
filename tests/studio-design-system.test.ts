import { describe, expect, it } from "vitest";
import {
  COLOR_TOKENS,
  COMPONENTS,
  DESIGN_SYSTEM,
  GEOMETRY,
  GEOMETRY_PROMPT,
  SPACING_STEPS,
  TYPEFACES,
} from "../kdmirah-studio/src/data/designSystem";

describe("studio design system data", () => {
  it("ships six colour tokens with unique slugs and valid hex values", () => {
    expect(COLOR_TOKENS).toHaveLength(6);
    expect(new Set(COLOR_TOKENS.map((token) => token.slug)).size).toBe(6);
    for (const token of COLOR_TOKENS) {
      expect(token.value).toMatch(/^#[0-9a-f]{6}$/i);
      expect(token.prompt.trim().length).toBeGreaterThan(40);
    }
  });

  it("ships three typefaces with non-empty prompts and stacks", () => {
    expect(TYPEFACES).toHaveLength(3);
    expect(new Set(TYPEFACES.map((face) => face.slug)).size).toBe(3);
    for (const face of TYPEFACES) {
      expect(face.stack.trim()).not.toBe("");
      expect(face.prompt.trim().length).toBeGreaterThan(40);
    }
  });

  it("ships six components with a distinct kind each and a usable prompt", () => {
    expect(COMPONENTS).toHaveLength(6);
    expect(new Set(COMPONENTS.map((spec) => spec.slug)).size).toBe(6);
    expect(new Set(COMPONENTS.map((spec) => spec.kind)).size).toBe(6);
    for (const spec of COMPONENTS) {
      expect(spec.prompt.trim().length).toBeGreaterThan(40);
      expect(spec.caption.trim()).not.toBe("");
    }
  });

  it("keeps the spacing scale increasing on a 4-point base", () => {
    expect(SPACING_STEPS.length).toBeGreaterThan(4);
    for (let i = 0; i < SPACING_STEPS.length; i += 1) {
      expect(SPACING_STEPS[i] % 4).toBe(0);
      if (i > 0) expect(SPACING_STEPS[i]).toBeGreaterThan(SPACING_STEPS[i - 1]);
    }
  });

  it("exposes geometry specs and a whole-kit prompt", () => {
    expect(GEOMETRY.length).toBeGreaterThanOrEqual(4);
    expect(GEOMETRY_PROMPT.trim().length).toBeGreaterThan(40);
    expect(DESIGN_SYSTEM.masterPrompt.trim().length).toBeGreaterThan(80);
    expect(DESIGN_SYSTEM.version).toMatch(/^v\d/);
  });
});
