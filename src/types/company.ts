export const COMPANY_STATUSES = [
  "Active",
  "Amalgamated",
  "Strike Off",
  "Under Liquidation",
] as const;

export type CompanyStatus = (typeof COMPANY_STATUSES)[number];

export const COMPANY_STATES = [
  "Delhi",
  "Gujarat",
  "Karnataka",
  "Kerala",
  "Maharashtra",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "West Bengal",
] as const;

export type CompanyState = (typeof COMPANY_STATES)[number];

/**
 * Canonical company registry record matching companies.csv schema.
 * company_number is always preserved as a 21-character string identity.
 */
export interface CompanyRecord {
  company_number: string;
  name: string;
  old_name: string;
  state: CompanyState;
  incorporated: string;
  status: CompanyStatus;
  paid_up_capital_inr: number;
}

export type MatchSource = "company_number" | "name" | "old_name";

export type MatchType =
  | "exact"
  | "prefix"
  | "phrase"
  | "token"
  | "fragment"
  | "fuzzy"
  | "none";

export type SortOption =
  | "relevance"
  | "name_asc"
  | "incorporated_desc"
  | "incorporated_asc"
  | "capital_desc"
  | "capital_asc";

export interface CompanyFilterState {
  query: string;
  states: CompanyState[];
  statuses: CompanyStatus[];
  sort: SortOption;
}

export interface CompanySearchResult {
  record: CompanyRecord;
  score: number;
  matchSource: MatchSource | null;
  matchType: MatchType;
  editDistance: number;
  matchedTokens: string[];
  /** Non-null when matchSource is "old_name" (or "company_number"/"name"), showing the matched field text. */
  matchedFieldValue: string | null;
  /** Total records in the full dataset sharing this exact record.name. */
  duplicateNameCount: number;
}

export interface FacetCounts {
  states: Record<CompanyState, number>;
  statuses: Record<CompanyStatus, number>;
}

export type ZeroResultReason =
  | "empty_dataset_query"
  | "filters_only_no_match"
  | "filtered_out"
  | "misspelled_suggestion"
  | "no_matches";

export interface QuerySuggestion {
  /** Real company name or previous name from the dataset. */
  label: string;
  companyNumber: string;
  source: "name" | "old_name";
  similarity: number;
}

export interface ZeroResultDiagnostic {
  reason: ZeroResultReason;
  query: string;
  hasActiveFilters: boolean;
  unfilteredMatchCount: number;
  availableStatesInUnfiltered: CompanyState[];
  availableStatusesInUnfiltered: CompanyStatus[];
  suggestions: QuerySuggestion[];
}

export interface SearchExecutionResponse {
  results: CompanySearchResult[];
  totalCount: number;
  unfilteredMatchCount: number;
  facets: FacetCounts;
  diagnostic: ZeroResultDiagnostic | null;
}
