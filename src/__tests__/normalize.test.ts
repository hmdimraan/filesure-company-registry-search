import { describe, expect, it } from "vitest";
import {
  GENERIC_LEGAL_TOKENS,
  canonicalizeLegalTerms,
  normalizeCin,
  normalizeText,
  tokenizeName,
} from "../lib/normalize";

describe("normalizeText", () => {
  it("lowercases, trims, collapses whitespace, and normalizes Unicode", () => {
    expect(normalizeText("  DEVGIRI   Chemicals\tPrivate  Limited  ")).toBe(
      "devgiri chemicals private limited",
    );
    expect(normalizeText("Ｖａｓｕｎｄｈｒａ   Chemicals")).toBe(
      "vasundhra chemicals",
    );
  });

  it("removes punctuation while preserving meaningful alphanumeric tokens", () => {
    expect(normalizeText("Indrayani Packaging (India) Private Limited")).toBe(
      "indrayani packaging india private limited",
    );
    expect(normalizeText("Indrayani Packaging India Private Limited")).toBe(
      "indrayani packaging india private limited",
    );
    expect(normalizeText("A-1 / B.2 & C, Pvt. Ltd.")).toBe("a 1 b 2 c pvt ltd");
  });

  it("handles empty, whitespace-only, and excessively long inputs safely", () => {
    expect(normalizeText("")).toBe("");
    expect(normalizeText("   \t\n  ")).toBe("");
    const veryLong = "devgiri ".repeat(300);
    expect(normalizeText(veryLong).length).toBeLessThanOrEqual(512);
  });
});

describe("canonicalizeLegalTerms", () => {
  it("expands Pvt, Pvt., Ltd, Ltd., Pvt Ltd, and Co equivalents", () => {
    expect(canonicalizeLegalTerms("Everline Foods Pvt Ltd")).toBe(
      "everline foods private limited",
    );
    expect(canonicalizeLegalTerms("Everline Foods Pvt. Ltd.")).toBe(
      "everline foods private limited",
    );
    expect(canonicalizeLegalTerms("Everline Foods Private Ltd")).toBe(
      "everline foods private limited",
    );
    expect(canonicalizeLegalTerms("Everline Foods Pvt Limited")).toBe(
      "everline foods private limited",
    );
    expect(canonicalizeLegalTerms("Udayan Agro Ltd.")).toBe(
      "udayan agro limited",
    );
    expect(canonicalizeLegalTerms("Apex Trading Co.")).toBe(
      "apex trading company",
    );
  });

  it("is idempotent and does not mutate original strings", () => {
    const original = "Everline Foods Pvt. Ltd.";
    const once = canonicalizeLegalTerms(original);
    const twice = canonicalizeLegalTerms(once);
    expect(once).toBe(twice);
    expect(original).toBe("Everline Foods Pvt. Ltd.");
  });
});

describe("tokenizeName", () => {
  it("separates distinctive core tokens from generic legal tokens", () => {
    const tokenized = tokenizeName("Devgiri Chemicals (India) Pvt. Ltd.");
    expect(tokenized.tokens).toEqual([
      "devgiri",
      "chemicals",
      "india",
      "private",
      "limited",
    ]);
    expect(tokenized.coreTokens).toEqual(["devgiri", "chemicals", "india"]);
    expect(tokenized.legalTokens).toEqual(["private", "limited"]);
    expect(GENERIC_LEGAL_TOKENS.has("private")).toBe(true);
    expect(GENERIC_LEGAL_TOKENS.has("limited")).toBe(true);
    expect(GENERIC_LEGAL_TOKENS.has("india")).toBe(false);
  });

  it("caps token output for excessively long inputs", () => {
    const input = Array.from({ length: 80 }, (_, i) => `word${i}`).join(" ");
    const tokenized = tokenizeName(input);
    expect(tokenized.tokens.length).toBeLessThanOrEqual(32);
  });
});

describe("normalizeCin", () => {
  it("uppercases and removes spaces and hyphens while remaining a string", () => {
    const cin = normalizeCin(" u63241-up-2023-ptc-100000 ");
    expect(cin).toBe("U63241UP2023PTC100000");
    expect(typeof cin).toBe("string");
  });

  it("handles empty and whitespace-only CIN inputs", () => {
    expect(normalizeCin("")).toBe("");
    expect(normalizeCin("  -  ")).toBe("");
  });
});
