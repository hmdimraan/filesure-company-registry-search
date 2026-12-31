import {
  COMPANY_STATES,
  COMPANY_STATUSES,
  type CompanyFilterState,
  type CompanyRecord,
  type CompanySearchResult,
  type CompanyState,
  type CompanyStatus,
  type FacetCounts,
  type MatchSource,
  type QuerySuggestion,
  type SearchExecutionResponse,
  type SortOption,
  type ZeroResultDiagnostic,
} from "../types/company";
import {
  damerauLevenshteinBounded,
  matchCin,
  matchTokenizedName,
} from "./fuzzy";
import { type TokenizedName, normalizeCin, tokenizeName } from "./normalize";

interface IndexedCompany {
  record: CompanyRecord;
  cinNormalized: string;
  nameTokens: TokenizedName;
  oldNameTokens: TokenizedName | null;
  duplicateNameCount: number;
}

export interface CompanySearchIndex {
  readonly size: number;
  readonly byCompanyNumber: ReadonlyMap<string, IndexedCompany>;
  readonly entries: readonly IndexedCompany[];
}

const MATCH_SOURCE_PRECEDENCE: Record<MatchSource, number> = {
  company_number: 3,
  name: 2,
  old_name: 1,
};

/**
 * Builds an immutable in-memory search index keyed strictly by company_number.
 * Never deduplicates or drops records that share a current or previous name.
 */
export function createCompanySearchIndex(
  records: readonly CompanyRecord[],
): CompanySearchIndex {
  const nameCounts = new Map<string, number>();
  for (const record of records) {
    nameCounts.set(record.name, (nameCounts.get(record.name) ?? 0) + 1);
  }

  const byCompanyNumber = new Map<string, IndexedCompany>();
  const entries: IndexedCompany[] = [];

  for (const record of records) {
    if (byCompanyNumber.has(record.company_number)) {
      throw new Error(
        `Duplicate company_number encountered while indexing: "${record.company_number}"`,
      );
    }

    const indexed: IndexedCompany = {
      record,
      cinNormalized: normalizeCin(record.company_number),
      nameTokens: tokenizeName(record.name),
      oldNameTokens: record.old_name !== "" ? tokenizeName(record.old_name) : null,
      duplicateNameCount: nameCounts.get(record.name) ?? 1,
    };

    byCompanyNumber.set(record.company_number, indexed);
    entries.push(indexed);
  }

  return {
    size: entries.length,
    byCompanyNumber,
    entries,
  };
}

function compareDeterministicTieBreak(
  a: CompanySearchResult,
  b: CompanySearchResult,
): number {
  const nameCmp = a.record.name.localeCompare(b.record.name, "en");
  if (nameCmp !== 0) {
    return nameCmp;
  }
  const stateCmp = a.record.state.localeCompare(b.record.state, "en");
  if (stateCmp !== 0) {
    return stateCmp;
  }
  return a.record.company_number.localeCompare(b.record.company_number, "en");
}

function compareRelevance(a: CompanySearchResult, b: CompanySearchResult): number {
  if (b.score !== a.score) {
    return b.score - a.score;
  }

  const sourceA = a.matchSource ? MATCH_SOURCE_PRECEDENCE[a.matchSource] : 0;
  const sourceB = b.matchSource ? MATCH_SOURCE_PRECEDENCE[b.matchSource] : 0;
  if (sourceB !== sourceA) {
    return sourceB - sourceA;
  }

  return compareDeterministicTieBreak(a, b);
}

function evaluateEntryAgainstQuery(
  entry: IndexedCompany,
  rawQuery: string,
  rawLowerTrimmed: string,
  queryTokens: TokenizedName,
): CompanySearchResult | null {
  const candidates: CompanySearchResult[] = [];

  // 1. CIN / company_number matching
  const cinMatch = matchCin(rawQuery, entry.cinNormalized);
  if (cinMatch) {
    candidates.push({
      record: entry.record,
      score: cinMatch.score,
      matchSource: "company_number",
      matchType: cinMatch.matchType,
      editDistance: cinMatch.editDistance,
      matchedTokens: [entry.record.company_number],
      matchedFieldValue: entry.record.company_number,
      duplicateNameCount: entry.duplicateNameCount,
    });
  }

  // 2. Current company name matching (primary text field)
  const nameMatch = matchTokenizedName(queryTokens, entry.nameTokens, true);
  if (nameMatch) {
    // Small tie-break bonus if exact raw casing/punctuation (e.g. "(India)") matches verbatim.
    const exactPunctuationBonus =
      nameMatch.matchType === "exact" &&
      rawLowerTrimmed === entry.record.name.toLowerCase()
        ? 10
        : 0;

    candidates.push({
      record: entry.record,
      score: nameMatch.score + exactPunctuationBonus,
      matchSource: "name",
      matchType: nameMatch.matchType,
      editDistance: nameMatch.editDistance,
      matchedTokens: nameMatch.matchedTokens,
      matchedFieldValue: entry.record.name,
      duplicateNameCount: entry.duplicateNameCount,
    });
  }

  // 3. Previous company name matching (always scored below equivalent current-name evidence)
  if (entry.oldNameTokens) {
    const oldMatch = matchTokenizedName(queryTokens, entry.oldNameTokens, false);
    if (oldMatch) {
      const exactOldPunctuationBonus =
        oldMatch.matchType === "exact" &&
        rawLowerTrimmed === entry.record.old_name.toLowerCase()
          ? 5
          : 0;

      candidates.push({
        record: entry.record,
        score: oldMatch.score + exactOldPunctuationBonus,
        matchSource: "old_name",
        matchType: oldMatch.matchType,
        editDistance: oldMatch.editDistance,
        matchedTokens: oldMatch.matchedTokens,
        matchedFieldValue: entry.record.old_name,
        duplicateNameCount: entry.duplicateNameCount,
      });
    }
  }

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort(compareRelevance);
  return candidates[0] ?? null;
}

/**
 * Searches all indexed records across company_number, name, and old_name.
 * When rawQuery is empty or whitespace-only, returns all records in deterministic order
 * without triggering fuzzy matching.
 */
export function searchCompanies(
  index: CompanySearchIndex,
  rawQuery: string,
): CompanySearchResult[] {
  const trimmed = rawQuery.trim();
  if (trimmed === "") {
    return index.entries.map((entry) => ({
      record: entry.record,
      score: 0,
      matchSource: null,
      matchType: "none",
      editDistance: 0,
      matchedTokens: [],
      matchedFieldValue: null,
      duplicateNameCount: entry.duplicateNameCount,
    }));
  }

  const rawLowerTrimmed = trimmed.toLowerCase();
  const queryTokens = tokenizeName(trimmed);
  const results: CompanySearchResult[] = [];

  for (const entry of index.entries) {
    const matched = evaluateEntryAgainstQuery(
      entry,
      trimmed,
      rawLowerTrimmed,
      queryTokens,
    );
    if (matched) {
      results.push(matched);
    }
  }

  results.sort(compareRelevance);
  return results;
}

/**
 * Filters search results by selected states and statuses without mutating the input array.
 * Preserves all distinct companies sharing identical names.
 */
export function filterSearchResults(
  results: readonly CompanySearchResult[],
  states: readonly CompanyState[],
  statuses: readonly CompanyStatus[],
): CompanySearchResult[] {
  const stateSet = states.length > 0 ? new Set(states) : null;
  const statusSet = statuses.length > 0 ? new Set(statuses) : null;

  if (!stateSet && !statusSet) {
    return [...results];
  }

  return results.filter((item) => {
    if (stateSet && !stateSet.has(item.record.state)) {
      return false;
    }
    if (statusSet && !statusSet.has(item.record.status)) {
      return false;
    }
    return true;
  });
}

/**
 * Computes disjunctive (cross-filtered) facet counts from search results:
 * - State counts are computed after applying active status filters (before state filters).
 * - Status counts are computed after applying active state filters (before status filters).
 * This allows users to inspect available multi-select options within each facet.
 */
export function computeFacetCounts(
  results: readonly CompanySearchResult[],
  activeStates: readonly CompanyState[],
  activeStatuses: readonly CompanyStatus[],
): FacetCounts {
  const stateCounts = Object.fromEntries(
    COMPANY_STATES.map((s) => [s, 0]),
  ) as Record<CompanyState, number>;
  const statusCounts = Object.fromEntries(
    COMPANY_STATUSES.map((st) => [st, 0]),
  ) as Record<CompanyStatus, number>;

  const stateSet = activeStates.length > 0 ? new Set(activeStates) : null;
  const statusSet = activeStatuses.length > 0 ? new Set(activeStatuses) : null;

  for (const item of results) {
    const matchesStatus = !statusSet || statusSet.has(item.record.status);
    if (matchesStatus) {
      stateCounts[item.record.state]++;
    }

    const matchesState = !stateSet || stateSet.has(item.record.state);
    if (matchesState) {
      statusCounts[item.record.status]++;
    }
  }

  return {
    states: stateCounts,
    statuses: statusCounts,
  };
}

/**
 * Sorts search results without mutating the input array.
 * Uses deterministic secondary comparators ending in company_number.
 */
export function sortSearchResults(
  results: readonly CompanySearchResult[],
  sort: SortOption,
  hasQuery: boolean,
): CompanySearchResult[] {
  const copy = [...results];

  copy.sort((a, b) => {
    switch (sort) {
      case "relevance": {
        if (hasQuery) {
          return compareRelevance(a, b);
        }
        return compareDeterministicTieBreak(a, b);
      }
      case "name_asc": {
        return compareDeterministicTieBreak(a, b);
      }
      case "incorporated_desc": {
        const cmp = b.record.incorporated.localeCompare(a.record.incorporated, "en");
        return cmp !== 0 ? cmp : compareDeterministicTieBreak(a, b);
      }
      case "incorporated_asc": {
        const cmp = a.record.incorporated.localeCompare(b.record.incorporated, "en");
        return cmp !== 0 ? cmp : compareDeterministicTieBreak(a, b);
      }
      case "capital_desc": {
        const cmp = b.record.paid_up_capital_inr - a.record.paid_up_capital_inr;
        return cmp !== 0 ? cmp : compareDeterministicTieBreak(a, b);
      }
      case "capital_asc": {
        const cmp = a.record.paid_up_capital_inr - b.record.paid_up_capital_inr;
        return cmp !== 0 ? cmp : compareDeterministicTieBreak(a, b);
      }
    }
  });

  return copy;
}

function bigramDiceSimilarity(a: string, b: string): number {
  if (a === b) {
    return 1;
  }
  if (a.length < 2 || b.length < 2) {
    return 0;
  }
  const bigramsA = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    bigramsA.set(bg, (bigramsA.get(bg) ?? 0) + 1);
  }
  let intersection = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = bigramsA.get(bg) ?? 0;
    if (count > 0) {
      intersection++;
      bigramsA.set(bg, count - 1);
    }
  }
  return (2 * intersection) / (a.length - 1 + (b.length - 1));
}

function scoreSuggestionCandidate(
  queryTokens: TokenizedName,
  targetTokens: TokenizedName,
): number {
  if (queryTokens.coreTokens.length === 0 || targetTokens.coreTokens.length === 0) {
    return 0;
  }

  let matchedSum = 0;
  let strongMatches = 0;

  for (const qt of queryTokens.coreTokens) {
    let bestTokenSim = 0;
    for (const tt of targetTokens.coreTokens) {
      if (qt === tt) {
        bestTokenSim = 1;
        break;
      }
      if (qt.length >= 3 && tt.startsWith(qt)) {
        bestTokenSim = Math.max(bestTokenSim, 0.88);
        continue;
      }
      const maxDist = qt.length >= 6 ? 3 : qt.length >= 4 ? 2 : 1;
      const dist = damerauLevenshteinBounded(qt, tt, maxDist);
      if (dist !== null) {
        const sim = 1 - dist / Math.max(qt.length, tt.length);
        bestTokenSim = Math.max(bestTokenSim, sim);
      } else {
        const dice = bigramDiceSimilarity(qt, tt);
        if (dice >= 0.6) {
          bestTokenSim = Math.max(bestTokenSim, dice * 0.85);
        }
      }
    }
    if (bestTokenSim >= 0.58) {
      matchedSum += bestTokenSim;
      strongMatches++;
    }
  }

  if (strongMatches === 0) {
    return 0;
  }

  const tokenScore = matchedSum / queryTokens.coreTokens.length;
  const phraseDice = bigramDiceSimilarity(queryTokens.normalized, targetTokens.normalized);
  return tokenScore * 0.72 + phraseDice * 0.28;
}

/**
 * Generates up to `limit` real, dataset-grounded suggestions for likely misspelled
 * or partial queries. Never invents company names and ignores very short queries (< 3 chars).
 */
export function getQuerySuggestions(
  index: CompanySearchIndex,
  rawQuery: string,
  limit = 3,
): QuerySuggestion[] {
  const queryTokens = tokenizeName(rawQuery);
  if (queryTokens.normalized.length < 3 || queryTokens.coreTokens.length === 0) {
    return [];
  }

  const bestByNormalizedLabel = new Map<string, QuerySuggestion>();

  for (const entry of index.entries) {
    const nameSim = scoreSuggestionCandidate(queryTokens, entry.nameTokens);
    if (nameSim >= 0.45) {
      const key = entry.nameTokens.normalized;
      const existing = bestByNormalizedLabel.get(key);
      if (!existing || nameSim > existing.similarity) {
        bestByNormalizedLabel.set(key, {
          label: entry.record.name,
          companyNumber: entry.record.company_number,
          source: "name",
          similarity: Number(nameSim.toFixed(4)),
        });
      }
    }

    if (entry.oldNameTokens) {
      const oldSim = scoreSuggestionCandidate(queryTokens, entry.oldNameTokens) * 0.95;
      if (oldSim >= 0.45) {
        const key = entry.oldNameTokens.normalized;
        const existing = bestByNormalizedLabel.get(key);
        if (!existing || oldSim > existing.similarity) {
          bestByNormalizedLabel.set(key, {
            label: entry.record.old_name,
            companyNumber: entry.record.company_number,
            source: "old_name",
            similarity: Number(oldSim.toFixed(4)),
          });
        }
      }
    }
  }

  return [...bestByNormalizedLabel.values()]
    .sort((a, b) => b.similarity - a.similarity || a.label.localeCompare(b.label, "en"))
    .slice(0, limit);
}

/**
 * Produces structured diagnostics explaining why a search/filter state produced 0 results.
 */
export function diagnoseZeroResults(
  index: CompanySearchIndex,
  rawQuery: string,
  activeStates: readonly CompanyState[],
  activeStatuses: readonly CompanyStatus[],
  unfilteredMatches: readonly CompanySearchResult[],
): ZeroResultDiagnostic {
  const trimmedQuery = rawQuery.trim();
  const hasQuery = trimmedQuery !== "";
  const hasActiveFilters = activeStates.length > 0 || activeStatuses.length > 0;

  if (!hasQuery && !hasActiveFilters) {
    return {
      reason: "empty_dataset_query",
      query: trimmedQuery,
      hasActiveFilters: false,
      unfilteredMatchCount: unfilteredMatches.length,
      availableStatesInUnfiltered: [],
      availableStatusesInUnfiltered: [],
      suggestions: [],
    };
  }

  if (!hasQuery && hasActiveFilters) {
    return {
      reason: "filters_only_no_match",
      query: "",
      hasActiveFilters: true,
      unfilteredMatchCount: unfilteredMatches.length,
      availableStatesInUnfiltered: [],
      availableStatusesInUnfiltered: [],
      suggestions: [],
    };
  }

  if (unfilteredMatches.length > 0 && hasActiveFilters) {
    const stateSet = new Set<CompanyState>();
    const statusSet = new Set<CompanyStatus>();
    for (const match of unfilteredMatches) {
      stateSet.add(match.record.state);
      statusSet.add(match.record.status);
    }

    return {
      reason: "filtered_out",
      query: trimmedQuery,
      hasActiveFilters: true,
      unfilteredMatchCount: unfilteredMatches.length,
      availableStatesInUnfiltered: COMPANY_STATES.filter((s) => stateSet.has(s)),
      availableStatusesInUnfiltered: COMPANY_STATUSES.filter((st) => statusSet.has(st)),
      suggestions: [],
    };
  }

  const suggestions = getQuerySuggestions(index, trimmedQuery);
  return {
    reason: suggestions.length > 0 ? "misspelled_suggestion" : "no_matches",
    query: trimmedQuery,
    hasActiveFilters,
    unfilteredMatchCount: 0,
    availableStatesInUnfiltered: [],
    availableStatusesInUnfiltered: [],
    suggestions,
  };
}

/**
 * Executes the complete search, cross-facet calculation, filtering, sorting,
 * and zero-result diagnostic pipeline without mutating index records or inputs.
 */
export function executeCompanySearch(
  index: CompanySearchIndex,
  filterState: CompanyFilterState,
): SearchExecutionResponse {
  const hasQuery = filterState.query.trim() !== "";
  const unfilteredMatches = searchCompanies(index, filterState.query);
  const facets = computeFacetCounts(
    unfilteredMatches,
    filterState.states,
    filterState.statuses,
  );
  const filtered = filterSearchResults(
    unfilteredMatches,
    filterState.states,
    filterState.statuses,
  );
  const sorted = sortSearchResults(filtered, filterState.sort, hasQuery);

  const diagnostic =
    sorted.length === 0
      ? diagnoseZeroResults(
          index,
          filterState.query,
          filterState.states,
          filterState.statuses,
          unfilteredMatches,
        )
      : null;

  return {
    results: sorted,
    totalCount: sorted.length,
    unfilteredMatchCount: unfilteredMatches.length,
    facets,
    diagnostic,
  };
}
