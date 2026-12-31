import { type TokenizedName, normalizeCin } from "./normalize";
import type { MatchType } from "../types/company";

const MAX_FUZZY_TOKEN_LENGTH = 64;
const MAX_UNIQUE_QUERY_TOKENS = 12;
const SHARED_DP_STRIDE = MAX_FUZZY_TOKEN_LENGTH + 1;
const SHARED_DP_BUFFER = new Int32Array(SHARED_DP_STRIDE * SHARED_DP_STRIDE);

export interface TokenMatchResult {
  score: number;
  matchType: Exclude<MatchType, "none">;
  editDistance: number;
  matchedTokens: string[];
}

export interface CinMatchResult {
  score: number;
  matchType: Extract<MatchType, "exact" | "prefix" | "fragment" | "fuzzy">;
  editDistance: number;
}

/**
 * Computes bounded Optimal String Alignment (restricted Damerau-Levenshtein) distance,
 * treating adjacent character transpositions as edit distance 1.
 * Returns null immediately when the edit distance is guaranteed to exceed maxDistance.
 */
export function damerauLevenshteinBounded(
  source: string,
  target: string,
  maxDistance: number,
): number | null {
  if (maxDistance < 0) {
    return null;
  }
  if (source === target) {
    return 0;
  }

  const a = source.length > MAX_FUZZY_TOKEN_LENGTH ? source.slice(0, MAX_FUZZY_TOKEN_LENGTH) : source;
  const b = target.length > MAX_FUZZY_TOKEN_LENGTH ? target.slice(0, MAX_FUZZY_TOKEN_LENGTH) : target;

  const m = a.length;
  const n = b.length;

  if (Math.abs(m - n) > maxDistance) {
    return null;
  }
  if (m === 0) {
    return n <= maxDistance ? n : null;
  }
  if (n === 0) {
    return m <= maxDistance ? m : null;
  }

  const cols = n + 1;
  const dp = SHARED_DP_BUFFER;

  for (let i = 0; i <= m; i++) {
    dp[i * cols] = i;
  }
  for (let j = 0; j <= n; j++) {
    dp[j] = j;
  }

  for (let i = 1; i <= m; i++) {
    let rowMin = Number.POSITIVE_INFINITY;
    const chA = a.charCodeAt(i - 1);

    for (let j = 1; j <= n; j++) {
      const chB = b.charCodeAt(j - 1);
      const cost = chA === chB ? 0 : 1;

      const deletion = dp[(i - 1) * cols + j]! + 1;
      const insertion = dp[i * cols + (j - 1)]! + 1;
      const substitution = dp[(i - 1) * cols + (j - 1)]! + cost;

      let best = deletion < insertion ? deletion : insertion;
      if (substitution < best) {
        best = substitution;
      }

      if (
        i > 1 &&
        j > 1 &&
        chA === b.charCodeAt(j - 2) &&
        a.charCodeAt(i - 2) === chB
      ) {
        const transposition = dp[(i - 2) * cols + (j - 2)]! + cost;
        if (transposition < best) {
          best = transposition;
        }
      }

      dp[i * cols + j] = best;
      if (best < rowMin) {
        rowMin = best;
      }
    }

    if (rowMin > maxDistance) {
      return null;
    }
  }

  const finalDistance = dp[m * cols + n]!;
  return finalDistance <= maxDistance ? finalDistance : null;
}

/**
 * Returns the maximum permitted edit distance for a query token based on length.
 * Short tokens (<= 2 chars) do not trigger fuzzy edits.
 */
export function getMaxEditDistance(tokenLength: number): number {
  if (tokenLength <= 2) {
    return 0;
  }
  if (tokenLength <= 5) {
    return 1;
  }
  return 2;
}

function dedupeTokens(tokens: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const token of tokens) {
    if (!seen.has(token)) {
      seen.add(token);
      out.push(token);
      if (out.length >= MAX_UNIQUE_QUERY_TOKENS) {
        break;
      }
    }
  }
  return out;
}

interface SingleTokenCandidate {
  targetToken: string;
  quality: number;
  editDistance: number;
  kind: "exact" | "prefix" | "fragment" | "fuzzy";
}

function findBestTokenCandidate(
  queryToken: string,
  targetTokens: readonly string[],
): SingleTokenCandidate | null {
  let best: SingleTokenCandidate | null = null;
  const maxDist = getMaxEditDistance(queryToken.length);

  for (const targetToken of targetTokens) {
    if (queryToken === targetToken) {
      return {
        targetToken,
        quality: 1.0,
        editDistance: 0,
        kind: "exact",
      };
    }

    if (queryToken.length >= 2 && targetToken.startsWith(queryToken)) {
      // Short 2-char prefix matches are kept conservative to favor precision.
      const lengthRatio = queryToken.length / targetToken.length;
      const quality =
        queryToken.length === 2 ? 0.58 + 0.12 * lengthRatio : 0.76 + 0.16 * lengthRatio;
      if (!best || quality > best.quality) {
        best = {
          targetToken,
          quality,
          editDistance: 0,
          kind: "prefix",
        };
      }
      continue;
    }

    if (queryToken.length >= 4 && targetToken.includes(queryToken)) {
      const lengthRatio = queryToken.length / targetToken.length;
      const quality = 0.6 + 0.12 * lengthRatio;
      if (!best || quality > best.quality) {
        best = {
          targetToken,
          quality,
          editDistance: 0,
          kind: "fragment",
        };
      }
      continue;
    }

    if (maxDist > 0 && targetToken.length >= 3) {
      const dist = damerauLevenshteinBounded(queryToken, targetToken, maxDist);
      if (dist !== null && dist > 0) {
        const maxLen = Math.max(queryToken.length, targetToken.length);
        const similarity = 1 - dist / maxLen;
        if (similarity >= 0.55) {
          const quality = similarity * 0.74;
          if (!best || quality > best.quality) {
            best = {
              targetToken,
              quality,
              editDistance: dist,
              kind: "fuzzy",
            };
          }
        }
      }
    }
  }

  return best;
}

/**
 * Evaluates token-level and phrase-level similarity between a tokenized query and target name.
 * Weights distinctive core words heavily over generic legal terms (e.g., private, limited).
 * Returns null if the target does not satisfy precision thresholds.
 */
export function matchTokenizedName(
  query: TokenizedName,
  target: TokenizedName,
  isPrimaryName: boolean,
): TokenMatchResult | null {
  if (query.tokens.length === 0 || target.tokens.length === 0) {
    return null;
  }

  // Single-character queries require exact token equality or start-of-name prefix on a core token.
  if (query.normalized.length === 1) {
    const ch = query.normalized;
    const firstCore = target.coreTokens[0];
    if (firstCore && (firstCore === ch || firstCore.startsWith(ch))) {
      return {
        score: isPrimaryName ? 540 : 450,
        matchType: firstCore === ch ? "exact" : "prefix",
        editDistance: 0,
        matchedTokens: [firstCore],
      };
    }
    return null;
  }

  // 1. Exact canonical normalized match
  if (query.normalized === target.normalized) {
    return {
      score: isPrimaryName ? 920 : 800,
      matchType: "exact",
      editDistance: 0,
      matchedTokens: [...target.tokens],
    };
  }

  // 2. Canonical phrase prefix match
  if (query.normalized.length >= 2 && target.normalized.startsWith(query.normalized)) {
    const coverage = query.normalized.length / target.normalized.length;
    const base = isPrimaryName ? 740 : 640;
    return {
      score: Math.round(base + coverage * 50),
      matchType: "prefix",
      editDistance: 0,
      matchedTokens: query.tokens.filter((qt) =>
        target.tokens.some((tt) => tt.startsWith(qt)),
      ),
    };
  }

  const uniqueCoreQuery = dedupeTokens(query.coreTokens);
  const uniqueLegalQuery = dedupeTokens(query.legalTokens);

  // 3. Query consists exclusively of legal suffix words (e.g., "Private Limited")
  if (uniqueCoreQuery.length === 0) {
    const legalMatches: string[] = [];
    for (const lq of uniqueLegalQuery) {
      const candidate = findBestTokenCandidate(lq, target.legalTokens);
      if (candidate && candidate.editDistance === 0) {
        legalMatches.push(candidate.targetToken);
      }
    }
    if (legalMatches.length === uniqueLegalQuery.length && legalMatches.length > 0) {
      return {
        score: isPrimaryName ? 150 : 120,
        matchType: "token",
        editDistance: 0,
        matchedTokens: legalMatches,
      };
    }
    return null;
  }

  // 4. Match core query tokens against target core tokens (with optional fallback to all target tokens only for exact)
  let matchedCoreCount = 0;
  let coreQualitySum = 0;
  let totalEditDistance = 0;
  let hasFuzzy = false;
  let hasFragment = false;
  let hasPrefix = false;
  const matchedTokens: string[] = [];

  for (const qt of uniqueCoreQuery) {
    const candidate = findBestTokenCandidate(qt, target.coreTokens);
    if (!candidate) {
      continue;
    }
    matchedCoreCount++;
    coreQualitySum += candidate.quality;
    totalEditDistance += candidate.editDistance;
    matchedTokens.push(candidate.targetToken);

    if (candidate.kind === "fuzzy") {
      hasFuzzy = true;
    } else if (candidate.kind === "fragment") {
      hasFragment = true;
    } else if (candidate.kind === "prefix") {
      hasPrefix = true;
    }
  }

  // Require all core tokens for queries up to 4 core words, or >= 75% for 5+ core words.
  const requiredCoreMatches =
    uniqueCoreQuery.length <= 4
      ? uniqueCoreQuery.length
      : Math.ceil(uniqueCoreQuery.length * 0.75);

  if (matchedCoreCount < requiredCoreMatches || matchedCoreCount === 0) {
    return null;
  }

  // Evaluate legal tokens as minor tie-break bonus only (max ~15% weight relative to core).
  let legalBonus = 0;
  if (uniqueLegalQuery.length > 0) {
    let matchedLegal = 0;
    for (const lq of uniqueLegalQuery) {
      if (target.legalTokens.some((lt) => lt === lq || (lq.length >= 3 && lt.startsWith(lq)))) {
        matchedLegal++;
        matchedTokens.push(lq);
      }
    }
    legalBonus = (matchedLegal / uniqueLegalQuery.length) * 18;
  }

  const avgCoreQuality = coreQualitySum / uniqueCoreQuery.length;
  const coreCoverage = matchedCoreCount / uniqueCoreQuery.length;
  const extraCoreTokens = Math.max(0, target.coreTokens.length - matchedCoreCount);
  const precisionBonus = Math.max(0, 24 - extraCoreTokens * 6);

  const isPhraseMatch =
    uniqueCoreQuery.length >= 2 &&
    !hasFuzzy &&
    target.normalized.includes(query.normalized);

  if (hasFuzzy) {
    const base = isPrimaryName ? 280 : 200;
    const score = Math.round(
      base + avgCoreQuality * 180 + coreCoverage * 40 + precisionBonus + legalBonus - totalEditDistance * 18,
    );
    return {
      score: Math.max(isPrimaryName ? 210 : 160, score),
      matchType: "fuzzy",
      editDistance: totalEditDistance,
      matchedTokens: [...new Set(matchedTokens)],
    };
  }

  if (isPhraseMatch) {
    const base = isPrimaryName ? 630 : 540;
    return {
      score: Math.round(base + avgCoreQuality * 65 + precisionBonus + legalBonus),
      matchType: "phrase",
      editDistance: 0,
      matchedTokens: [...new Set(matchedTokens)],
    };
  }

  const base = isPrimaryName ? 540 : 460;
  const kindPenalty = hasFragment ? 35 : hasPrefix ? 12 : 0;
  return {
    score: Math.round(
      base + avgCoreQuality * 120 + coreCoverage * 35 + precisionBonus + legalBonus - kindPenalty,
    ),
    matchType: hasFragment ? "fragment" : hasPrefix ? "prefix" : "token",
    editDistance: 0,
    matchedTokens: [...new Set(matchedTokens)],
  };
}

/**
 * Matches a normalized query against a 21-character CIN company_number.
 * Avoids noisy matches on arbitrary 1-3 char numeric strings.
 */
export function matchCin(rawQuery: string, companyNumber: string): CinMatchResult | null {
  const q = normalizeCin(rawQuery);
  if (q.length < 3 || q.length > 23) {
    return null;
  }

  const hasDigit = /\d/.test(q);
  // Long non-numeric text (e.g., multi-word company names) cannot match a CIN fragment or prefix
  if (!hasDigit && q.length > 5) {
    return null;
  }

  // Exact 21-char (or full) CIN match
  if (q === companyNumber) {
    return {
      score: 1000,
      matchType: "exact",
      editDistance: 0,
    };
  }

  // Purely numeric queries must be at least 4 digits (e.g., year 2023 or tail seq 100685)
  const isPureNumeric = /^\d+$/.test(q);
  if (isPureNumeric && q.length < 4) {
    return null;
  }

  // Prefix match (only when query starts with valid CIN prefix characters)
  if (!isPureNumeric && companyNumber.startsWith(q)) {
    const prefixRatio = q.length / companyNumber.length;
    return {
      score: Math.round(780 + prefixRatio * 120),
      matchType: "prefix",
      editDistance: 0,
    };
  }

  // Fragment / substring match for meaningful identifier slices (>= 4 chars)
  if (q.length >= 4 && companyNumber.includes(q)) {
    const isTailMatch = companyNumber.endsWith(q);
    const tailBonus = isTailMatch ? 45 : 0;
    const lengthBonus = Math.min(80, q.length * 6);
    return {
      score: 420 + tailBonus + lengthBonus,
      matchType: "fragment",
      editDistance: 0,
    };
  }

  // Bounded typo tolerance only when query is clearly CIN-like (alphanumeric >= 10 chars with letters & digits)
  const isCinLike =
    q.length >= 10 &&
    q.length <= 23 &&
    /^[A-Z0-9]+$/.test(q) &&
    /[A-Z]/.test(q) &&
    /\d/.test(q);

  if (isCinLike) {
    const dist = damerauLevenshteinBounded(q, companyNumber, 2);
    if (dist !== null && dist > 0) {
      return {
        score: dist === 1 ? 590 : 500,
        matchType: "fuzzy",
        editDistance: dist,
      };
    }
  }

  return null;
}
