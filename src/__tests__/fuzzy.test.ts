import { describe, expect, it } from "vitest";
import {
  damerauLevenshteinBounded,
  getMaxEditDistance,
  matchCin,
  matchTokenizedName,
} from "../lib/fuzzy";
import { tokenizeName } from "../lib/normalize";

describe("damerauLevenshteinBounded", () => {
  it("treats adjacent character transpositions as distance 1", () => {
    expect(damerauLevenshteinBounded("chmeicals", "chemicals", 1)).toBe(1);
    expect(damerauLevenshteinBounded("logistcis", "logistics", 1)).toBe(1);
    expect(damerauLevenshteinBounded("chemicls", "chemicals", 1)).toBe(1);
    expect(damerauLevenshteinBounded("vasundhra", "vasundhara", 1)).toBe(1);
  });

  it("returns null immediately when edit distance exceeds bound", () => {
    expect(damerauLevenshteinBounded("alpha", "omega", 2)).toBeNull();
    expect(damerauLevenshteinBounded("ab", "abcdef", 2)).toBeNull();
  });

  it("handles empty strings and overly long tokens safely", () => {
    expect(damerauLevenshteinBounded("", "", 1)).toBe(0);
    expect(damerauLevenshteinBounded("", "ab", 2)).toBe(2);
    expect(damerauLevenshteinBounded("", "abcd", 2)).toBeNull();
    const longA = "a".repeat(200);
    const longB = `${"a".repeat(199)}b`;
    expect(damerauLevenshteinBounded(longA, longB, 1)).toBe(0); // truncated at 64 chars
  });
});

describe("getMaxEditDistance", () => {
  it("disables fuzzy edits for 1-2 character tokens and scales safely", () => {
    expect(getMaxEditDistance(1)).toBe(0);
    expect(getMaxEditDistance(2)).toBe(0);
    expect(getMaxEditDistance(3)).toBe(1);
    expect(getMaxEditDistance(5)).toBe(1);
    expect(getMaxEditDistance(6)).toBe(2);
    expect(getMaxEditDistance(10)).toBe(2);
  });
});

describe("matchTokenizedName", () => {
  it("rewards exact and distinctive core words far above generic legal suffixes", () => {
    const target = tokenizeName("Devgiri Chemicals Private Limited");
    const exact = matchTokenizedName(
      tokenizeName("Devgiri Chemicals Private Limited"),
      target,
      true,
    );
    const coreOnly = matchTokenizedName(
      tokenizeName("Devgiri Chemicals"),
      target,
      true,
    );
    const legalOnly = matchTokenizedName(
      tokenizeName("Private Limited"),
      target,
      true,
    );
    const unrelatedWithLegal = matchTokenizedName(
      tokenizeName("Zzzzzzz Private Limited"),
      target,
      true,
    );

    expect(exact?.matchType).toBe("exact");
    expect(exact!.score).toBeGreaterThan(coreOnly!.score);
    expect(coreOnly!.score).toBeGreaterThan(legalOnly!.score * 3);
    expect(unrelatedWithLegal).toBeNull();
  });

  it("matches typos with bounded edit distance while rejecting unrelated words", () => {
    const target = tokenizeName("Vasundhra Chemicals Private Limited");
    const typo = matchTokenizedName(
      tokenizeName("Vasundhra Chemicls"),
      target,
      true,
    );
    expect(typo).not.toBeNull();
    expect(typo!.matchType).toBe("fuzzy");
    expect(typo!.editDistance).toBe(1);

    const transposition = matchTokenizedName(
      tokenizeName("Vasundhra Chmeicals"),
      target,
      true,
    );
    expect(transposition).not.toBeNull();
    expect(transposition!.editDistance).toBe(1);

    const unrelated = matchTokenizedName(
      tokenizeName("Vasundhra Quantum"),
      target,
      true,
    );
    expect(unrelated).toBeNull();
  });

  it("prevents short 1-2 character tokens from triggering noisy fuzzy matches", () => {
    const target = tokenizeName("Udayan Agro Limited");
    expect(matchTokenizedName(tokenizeName("xz"), target, true)).toBeNull();
    expect(matchTokenizedName(tokenizeName("ag"), target, true)).not.toBeNull();
    expect(matchTokenizedName(tokenizeName("z"), target, true)).toBeNull();
  });

  it("handles empty, whitespace, repeated tokens, and long queries safely", () => {
    const target = tokenizeName("Manthan Logistics Private Limited");
    expect(matchTokenizedName(tokenizeName(""), target, true)).toBeNull();
    expect(matchTokenizedName(tokenizeName("   "), target, true)).toBeNull();

    const repeated = matchTokenizedName(
      tokenizeName("manthan manthan manthan logistics"),
      target,
      true,
    );
    expect(repeated).not.toBeNull();

    const longInput = tokenizeName("manthan ".repeat(60));
    expect(() => matchTokenizedName(longInput, target, true)).not.toThrow();
  });
});

describe("matchCin", () => {
  const sampleCin = "U63241UP2023PTC100000";

  it("supports exact, prefix, meaningful fragment, and bounded CIN-like typos", () => {
    expect(matchCin("U63241UP2023PTC100000", sampleCin)?.matchType).toBe("exact");
    expect(matchCin("u63241up", sampleCin)?.matchType).toBe("prefix");
    expect(matchCin("U63241-UP-2023", sampleCin)?.matchType).toBe("prefix");
    expect(matchCin("100000", sampleCin)?.matchType).toBe("fragment");
    expect(matchCin("UP2023", sampleCin)?.matchType).toBe("fragment");

    const oneTypo = matchCin("U63241UP2023PTC100001", sampleCin);
    expect(oneTypo?.matchType).toBe("fuzzy");
    expect(oneTypo?.editDistance).toBe(1);
  });

  it("rejects arbitrary short numeric, long non-CIN text, or 1-2 character queries", () => {
    expect(matchCin("U", sampleCin)).toBeNull();
    expect(matchCin("U6", sampleCin)).toBeNull();
    expect(matchCin("10", sampleCin)).toBeNull();
    expect(matchCin("100", sampleCin)).toBeNull();
    expect(matchCin("Devgiri Chemicals Private Limited", sampleCin)).toBeNull();
  });
});
