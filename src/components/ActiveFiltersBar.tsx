import { ArrowUpDown, SlidersHorizontal, X } from "lucide-react";
import {
  PAGE_SIZE_OPTIONS,
  type PageSize,
} from "../hooks/useUrlState";
import type {
  CompanyRecord,
  CompanyState,
  CompanyStatus,
  SortOption,
} from "../types/company";
import { ExportButton } from "./ExportButton";

interface ActiveFiltersBarProps {
  query: string;
  states: readonly CompanyState[];
  statuses: readonly CompanyStatus[];
  sort: SortOption;
  pageSize: PageSize;
  totalCount: number;
  startIndex: number;
  endIndex: number;
  exportRecords: readonly CompanyRecord[];
  onClearQuery: () => void;
  onRemoveState: (state: CompanyState) => void;
  onRemoveStatus: (status: CompanyStatus) => void;
  onClearAllFilters: () => void;
  onSortChange: (sort: SortOption) => void;
  onPageSizeChange: (pageSize: PageSize) => void;
  onOpenMobileFilters: () => void;
  onExportComplete?: (count: number, filename: string) => void;
}

const SORT_LABELS: ReadonlyArray<{ value: SortOption; label: string }> = [
  { value: "relevance", label: "Relevance" },
  { value: "name_asc", label: "Name (A–Z)" },
  { value: "incorporated_desc", label: "Incorporated (Newest)" },
  { value: "incorporated_asc", label: "Incorporated (Oldest)" },
  { value: "capital_desc", label: "Capital (High–Low)" },
  { value: "capital_asc", label: "Capital (Low–High)" },
];

export function ActiveFiltersBar({
  query,
  states,
  statuses,
  sort,
  pageSize,
  totalCount,
  startIndex,
  endIndex,
  exportRecords,
  onClearQuery,
  onRemoveState,
  onRemoveStatus,
  onClearAllFilters,
  onSortChange,
  onPageSizeChange,
  onOpenMobileFilters,
  onExportComplete,
}: ActiveFiltersBarProps) {
  const activeFilterCount = states.length + statuses.length;
  const hasQuery = query.trim() !== "";
  const isFiltered = hasQuery || activeFilterCount > 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMobileFilters}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#CFCCC2] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1E36] shadow-xs transition-colors hover:bg-[#F3F2EE] lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#047857]" aria-hidden="true" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#047857] px-1.5 text-[11px] font-bold text-white tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>

          <p
            data-testid="results-summary"
            className="text-sm text-[#3F4E63] tabular-nums"
          >
            {totalCount === 0 ? (
              <>
                <strong className="font-semibold text-[#0F1E36]">0</strong>{" "}
                matching companies
              </>
            ) : (
              <>
                Showing{" "}
                <strong className="font-semibold text-[#0F1E36]">
                  {startIndex}–{endIndex}
                </strong>{" "}
                of{" "}
                <strong className="font-semibold text-[#0F1E36]">
                  {totalCount}
                </strong>{" "}
                {totalCount === 1 ? "company" : "companies"}
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label
              htmlFor="sort-select"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#556377]"
            >
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sort:</span>
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="min-h-[40px] rounded-lg border border-[#CFCCC2] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F1E36] shadow-xs transition-colors hover:border-[#047857]"
            >
              {SORT_LABELS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.value === "relevance" && !hasQuery
                    ? "Default (Name A–Z)"
                    : opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <label
              htmlFor="page-size-select"
              className="text-xs font-medium text-[#556377]"
            >
              Rows:
            </label>
            <select
              id="page-size-select"
              value={pageSize}
              onChange={(e) =>
                onPageSizeChange(Number(e.target.value) as PageSize)
              }
              className="min-h-[40px] rounded-lg border border-[#CFCCC2] bg-white px-2 py-1.5 text-xs font-medium text-[#0F1E36] shadow-xs transition-colors hover:border-[#047857] tabular-nums"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          <ExportButton
            records={exportRecords}
            isFiltered={isFiltered}
            onExportComplete={onExportComplete}
          />
        </div>
      </div>

      {(hasQuery || activeFilterCount > 0) && (
        <div
          aria-label="Active search and filters"
          className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E5E3DC] bg-white px-3 py-2"
        >
          <span className="text-xs font-medium text-[#556377]">Active:</span>

          {hasQuery && (
            <button
              type="button"
              onClick={onClearQuery}
              aria-label={`Remove search query ${query}`}
              className="inline-flex max-w-xs items-center gap-1.5 rounded-full border border-[#047857]/30 bg-[#ECFDF5] px-2.5 py-1 text-xs font-medium text-[#065F46] transition-colors hover:bg-[#D1FAE5]"
            >
              <span className="truncate">Query: “{query.trim()}”</span>
              <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          )}

          {statuses.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => onRemoveStatus(st)}
              aria-label={`Remove status filter ${st}`}
              className="inline-flex items-center gap-1 rounded-full border border-[#CFCCC2] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#0F1E36] transition-colors hover:bg-[#F3F2EE]"
            >
              <span>Status: {st}</span>
              <X className="h-3.5 w-3.5 shrink-0 text-[#556377]" aria-hidden="true" />
            </button>
          ))}

          {states.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onRemoveState(s)}
              aria-label={`Remove state filter ${s}`}
              className="inline-flex items-center gap-1 rounded-full border border-[#CFCCC2] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#0F1E36] transition-colors hover:bg-[#F3F2EE]"
            >
              <span>State: {s}</span>
              <X className="h-3.5 w-3.5 shrink-0 text-[#556377]" aria-hidden="true" />
            </button>
          ))}

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onClearAllFilters}
              className="ml-auto text-xs font-semibold text-[#047857] hover:text-[#065F46] hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
