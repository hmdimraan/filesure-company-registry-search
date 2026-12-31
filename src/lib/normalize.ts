/**
 * Generic corporate legal suffix tokens that carry lower discriminative weight
 * than core brand/industry words during search and fuzzy matching.
 */
export const GENERIC_LEGAL_TOKENS: ReadonlySet<string> = new Set([
  "private",
  "limited",
  "company",
  "corporation",
  "incorporated",
  "llp",
  "opc",
]);

const MAX_TOKEN_COUNT = 32;
const MAX_INPUT_LENGTH = 512;

const ABBREVIATION_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bpvtltd\b/g, "private limited"],
  [/\bpvt\b/g, "private"],
  [/\bltd\b/g, "limited"],
  [/\bco\b/g, "company"],
  [/\bcorp\b/g, "corporation"],
  [/\binc\b/g, "incorporated"],
];

export interface TokenizedName {
  normalized: string;
  tokens: string[];
  coreTokens: string[];
  legalTokens: string[];
}

/**
 * Normalizes free-text corporate names for deterministic comparison:
 * NFKC Unicode normalization, lowercase, punctuation replacement with spaces
 * (so "(India)" and "India" normalize identically), and whitespace collapsing.
 * Never mutates the original source string.
 */
export function normalizeText(input: string): string {
  if (!input) {
    return "";
  }
  const bounded = input.length > MAX_INPUT_LENGTH ? input.slice(0, MAX_INPUT_LENGTH) : input;
  return bounded
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Canonicalizes Indian corporate legal abbreviations (e.g., Pvt -> private,
 * Ltd -> limited, Pvt Ltd -> private limited) after text normalization.
 * Idempotent and preserves original display strings untouched.
 */
export function canonicalizeLegalTerms(input: string): string {
  let normalized = normalizeText(input);
  if (!normalized) {
    return "";
  }
  for (const [pattern, replacement] of ABBREVIATION_RULES) {
    normalized = normalized.replace(pattern, replacement);
  }
  return normalized.replace(/\s+/g, " ").trim();
}

/**
 * Tokenizes a company name or search query into canonical tokens, separating
 * distinctive core tokens from lower-weight generic legal suffix tokens.
 */
export function tokenizeName(input: string): TokenizedName {
  const normalized = canonicalizeLegalTerms(input);
  if (!normalized) {
    return {
      normalized: "",
      tokens: [],
      coreTokens: [],
      legalTokens: [],
    };
  }

  const allTokens = normalized.split(" ").filter(Boolean).slice(0, MAX_TOKEN_COUNT);
  const coreTokens: string[] = [];
  const legalTokens: string[] = [];

  for (const token of allTokens) {
    if (GENERIC_LEGAL_TOKENS.has(token)) {
      legalTokens.push(token);
    } else {
      coreTokens.push(token);
    }
  }

  return {
    normalized,
    tokens: allTokens,
    coreTokens,
    legalTokens,
  };
}

/**
 * Normalizes an Indian CIN company number for matching:
 * NFKC normalization, uppercase, and removal of spaces/hyphens.
 * Preserves string representation (never converts to a numeric type).
 */
export function normalizeCin(input: string): string {
  if (!input) {
    return "";
  }
  const bounded = input.length > MAX_INPUT_LENGTH ? input.slice(0, MAX_INPUT_LENGTH) : input;
  return bounded
    .normalize("NFKC")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "");
}
