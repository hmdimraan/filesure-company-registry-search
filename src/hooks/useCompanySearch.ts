import { useMemo } from "react";
import companiesData from "../data/companies.generated.json";
import { createCompanySearchIndex, executeCompanySearch } from "../lib/search";
import type {
  CompanyRecord,
  CompanySearchResult,
  SearchExecutionResponse,
} from "../types/company";
import type { PageSize, RegistryUrlState } from "./useUrlState";

const ALL_RECORDS = companiesData as CompanyRecord[];
const SEARCH_INDEX = createCompanySearchIndex(ALL_RECORDS);

export const DATASET_SUMMARY = {
  totalRecords: ALL_RECORDS.length,
  uniqueNames: new Set(ALL_RECORDS.map((r) => r.name)).size,
  withPreviousNames: ALL_RECORDS.filter((r) => r.old_name !== "").length,
  totalStates: new Set(ALL_RECORDS.map((r) => r.state)).size,
  totalStatuses: new Set(ALL_RECORDS.map((r) => r.status)).size,
} as const;

export interface UseCompanySearchResult {
  response: SearchExecutionResponse;
  pagedResults: CompanySearchResult[];
  clampedPage: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  pageSize: PageSize;
}

export function useCompanySearch(
  state: RegistryUrlState,
): UseCompanySearchResult {
  const response = useMemo(
    () =>
      executeCompanySearch(SEARCH_INDEX, {
        query: state.query,
        states: state.states,
        statuses: state.statuses,
        sort: state.sort,
      }),
    [state.query, state.states, state.statuses, state.sort],
  );

  const totalPages = Math.max(1, Math.ceil(response.totalCount / state.pageSize));
  const clampedPage = Math.min(Math.max(1, state.page), totalPages);
  const startOffset = (clampedPage - 1) * state.pageSize;
  const endOffset = Math.min(startOffset + state.pageSize, response.totalCount);

  const pagedResults = useMemo(
    () => response.results.slice(startOffset, endOffset),
    [response.results, startOffset, endOffset],
  );

  return {
    response,
    pagedResults,
    clampedPage,
    totalPages,
    startIndex: response.totalCount === 0 ? 0 : startOffset + 1,
    endIndex: endOffset,
    pageSize: state.pageSize,
  };
}
