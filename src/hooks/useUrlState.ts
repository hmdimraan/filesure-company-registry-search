import { useCallback, useEffect, useRef, useState } from "react";
import {
  COMPANY_STATES,
  COMPANY_STATUSES,
  type CompanyState,
  type CompanyStatus,
  type SortOption,
} from "../types/company";

export const PAGE_SIZE_OPTIONS = [25, 50, 100] as const;
export type PageSize = (typeof PAGE_SIZE_OPTIONS)[number];

export interface RegistryUrlState {
  query: string;
  states: CompanyState[];
  statuses: CompanyStatus[];
  sort: SortOption;
  page: number;
  pageSize: PageSize;
}

const VALID_STATE_SET = new Set<string>(COMPANY_STATES);
const VALID_STATUS_SET = new Set<string>(COMPANY_STATUSES);
const VALID_SORT_SET = new Set<string>([
  "relevance",
  "name_asc",
  "incorporated_desc",
  "incorporated_asc",
  "capital_desc",
  "capital_asc",
]);
const VALID_PAGE_SIZE_SET = new Set<number>(PAGE_SIZE_OPTIONS);

const QUERY_DEBOUNCE_MS = 160;
const MAX_URL_QUERY_LENGTH = 256;

export function parseUrlState(search: string): RegistryUrlState {
  try {
    const params = new URLSearchParams(search);

    const rawQuery = params.get("q") ?? "";
    const query =
      rawQuery.length > MAX_URL_QUERY_LENGTH
        ? rawQuery.slice(0, MAX_URL_QUERY_LENGTH)
        : rawQuery;

    const statesSet = new Set<CompanyState>();
    for (const raw of params.getAll("state")) {
      for (const part of raw.split(",")) {
        const trimmed = part.trim();
        if (VALID_STATE_SET.has(trimmed)) {
          statesSet.add(trimmed as CompanyState);
        }
      }
    }

    const statusesSet = new Set<CompanyStatus>();
    for (const raw of params.getAll("status")) {
      for (const part of raw.split(",")) {
        const trimmed = part.trim();
        if (VALID_STATUS_SET.has(trimmed)) {
          statusesSet.add(trimmed as CompanyStatus);
        }
      }
    }

    const rawSort = params.get("sort") ?? "relevance";
    const sort: SortOption = VALID_SORT_SET.has(rawSort)
      ? (rawSort as SortOption)
      : "relevance";

    const rawPage = Number.parseInt(params.get("page") ?? "1", 10);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

    const rawPageSize = Number.parseInt(params.get("pageSize") ?? "25", 10);
    const pageSize: PageSize = VALID_PAGE_SIZE_SET.has(rawPageSize)
      ? (rawPageSize as PageSize)
      : 25;

    return {
      query,
      states: COMPANY_STATES.filter((s) => statesSet.has(s)),
      statuses: COMPANY_STATUSES.filter((st) => statusesSet.has(st)),
      sort,
      page,
      pageSize,
    };
  } catch {
    return {
      query: "",
      states: [],
      statuses: [],
      sort: "relevance",
      page: 1,
      pageSize: 25,
    };
  }
}

export function serializeUrlState(state: RegistryUrlState): string {
  const params = new URLSearchParams();
  const trimmedOrRaw = state.query;

  if (trimmedOrRaw.trim() !== "") {
    params.set("q", trimmedOrRaw.slice(0, MAX_URL_QUERY_LENGTH));
  }
  if (state.states.length > 0) {
    params.set("state", state.states.join(","));
  }
  if (state.statuses.length > 0) {
    params.set("status", state.statuses.join(","));
  }
  if (state.sort !== "relevance") {
    params.set("sort", state.sort);
  }
  if (state.page > 1) {
    params.set("page", String(state.page));
  }
  if (state.pageSize !== 25) {
    params.set("pageSize", String(state.pageSize));
  }

  const encoded = params.toString();
  return encoded ? `?${encoded}` : "";
}

function writeHistoryUrl(nextSearch: string, mode: "push" | "replace"): void {
  const targetUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (targetUrl === currentUrl) {
    return;
  }
  if (mode === "push") {
    window.history.pushState(null, "", targetUrl);
  } else {
    window.history.replaceState(null, "", targetUrl);
  }
}

export function useUrlState() {
  const [committedState, setCommittedState] = useState<RegistryUrlState>(() =>
    parseUrlState(typeof window !== "undefined" ? window.location.search : ""),
  );
  const committedStateRef = useRef<RegistryUrlState>(committedState);
  const [inputQuery, setInputQuery] = useState<string>(committedState.query);
  const debounceTimerRef = useRef<number | null>(null);

  const clearDebounce = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  // Keep state synchronized with browser Back/Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      clearDebounce();
      const parsed = parseUrlState(window.location.search);
      committedStateRef.current = parsed;
      setCommittedState(parsed);
      setInputQuery(parsed.query);
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      clearDebounce();
    };
  }, [clearDebounce]);

  const commitState = useCallback(
    (
      updater: (prev: RegistryUrlState) => RegistryUrlState,
      historyMode: "push" | "replace",
    ) => {
      const next = updater(committedStateRef.current);
      committedStateRef.current = next;
      setCommittedState(next);
      const searchStr = serializeUrlState(next);
      writeHistoryUrl(searchStr, historyMode);
    },
    [],
  );

  // Typing updates controlled input immediately and debounces search + replaceState
  const handleQueryInputChange = useCallback(
    (nextQuery: string) => {
      setInputQuery(nextQuery);
      clearDebounce();

      debounceTimerRef.current = window.setTimeout(() => {
        commitState(
          (prev) => ({
            ...prev,
            query: nextQuery,
            page: 1,
          }),
          "replace",
        );
      }, QUERY_DEBOUNCE_MS);
    },
    [clearDebounce, commitState],
  );

  // Explicit query commit (Enter, Clear, Sample Chip, Suggestion) pushes history immediately
  const commitQueryNow = useCallback(
    (nextQuery: string) => {
      clearDebounce();
      setInputQuery(nextQuery);
      commitState(
        (prev) => ({
          ...prev,
          query: nextQuery,
          page: 1,
        }),
        "push",
      );
    },
    [clearDebounce, commitState],
  );

  const toggleStateFilter = useCallback(
    (stateValue: CompanyState) => {
      commitState((prev) => {
        const exists = prev.states.includes(stateValue);
        const nextSet = new Set(prev.states);
        if (exists) {
          nextSet.delete(stateValue);
        } else {
          nextSet.add(stateValue);
        }
        return {
          ...prev,
          states: COMPANY_STATES.filter((s) => nextSet.has(s)),
          page: 1,
        };
      }, "push");
    },
    [commitState],
  );

  const toggleStatusFilter = useCallback(
    (statusValue: CompanyStatus) => {
      commitState((prev) => {
        const exists = prev.statuses.includes(statusValue);
        const nextSet = new Set(prev.statuses);
        if (exists) {
          nextSet.delete(statusValue);
        } else {
          nextSet.add(statusValue);
        }
        return {
          ...prev,
          statuses: COMPANY_STATUSES.filter((st) => nextSet.has(st)),
          page: 1,
        };
      }, "push");
    },
    [commitState],
  );

  const setSort = useCallback(
    (sort: SortOption) => {
      commitState((prev) => ({ ...prev, sort, page: 1 }), "push");
    },
    [commitState],
  );

  const setPage = useCallback(
    (page: number) => {
      const safePage = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
      commitState((prev) => ({ ...prev, page: safePage }), "push");
    },
    [commitState],
  );

  const setPageSize = useCallback(
    (pageSize: PageSize) => {
      commitState((prev) => ({ ...prev, pageSize, page: 1 }), "push");
    },
    [commitState],
  );

  const clearFilters = useCallback(() => {
    commitState(
      (prev) => ({
        ...prev,
        states: [],
        statuses: [],
        page: 1,
      }),
      "push",
    );
  }, [commitState]);

  const resetAll = useCallback(() => {
    clearDebounce();
    setInputQuery("");
    commitState(
      (prev) => ({
        query: "",
        states: [],
        statuses: [],
        sort: "relevance",
        page: 1,
        pageSize: prev.pageSize,
      }),
      "push",
    );
  }, [clearDebounce, commitState]);

  return {
    inputQuery,
    committedState,
    handleQueryInputChange,
    commitQueryNow,
    toggleStateFilter,
    toggleStatusFilter,
    setSort,
    setPage,
    setPageSize,
    clearFilters,
    resetAll,
  };
}
