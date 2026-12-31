import { RotateCcw, SearchX, Sparkles } from "lucide-react";
import type { ZeroResultDiagnostic } from "../types/company";
import { SAMPLE_QUERIES } from "./SearchBar";

interface EmptyStateProps {
  diagnostic: ZeroResultDiagnostic;
  onSelectQuery: (query: string) => void;
  onClearFilters: () => void;
  onResetAll: () => void;
}

export function EmptyState({
  diagnostic,
  onSelectQuery,
  onClearFilters,
  onResetAll,
}: EmptyStateProps) {
  const isShortQuery =
    diagnostic.query.length > 0 && diagnostic.query.length < 3;

  return (
    <section
      aria-live="polite"
      className="rounded-xl border border-[#E5E3DC] bg-white p-6 text-center shadow-2xs sm:p-8"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F3F2EE] text-[#556377]">
        <SearchX className="h-6 w-6" aria-hidden="true" />
      </div>

      <h2 className="mt-4 text-lg font-semibold text-[#0F1E36]">
        No matching companies found
      </h2>

      {diagnostic.reason === "filtered_out" && (
        <div className="mx-auto mt-2 max-w-lg space-y-3">
          <p className="text-sm text-[#3F4E63]">
            Your active filters hid{" "}
            <strong className="font-semibold text-[#0F1E36] tabular-nums">
              {diagnostic.unfilteredMatchCount}
            </strong>{" "}
            {diagnostic.unfilteredMatchCount === 1 ? "company" : "companies"}{" "}
            matching{" "}
            <span className="font-medium text-[#0F1E36]">
              “{diagnostic.query}”
            </span>
            .
          </p>
          {diagnostic.availableStatesInUnfiltered.length > 0 && (
            <p className="text-xs text-[#556377]">
              Matching records exist in:{" "}
              <span className="font-medium text-[#0F1E36]">
                {diagnostic.availableStatesInUnfiltered.join(", ")}
              </span>
              {diagnostic.availableStatusesInUnfiltered.length > 0 && (
                <>
                  {" "}
                  · Statuses:{" "}
                  <span className="font-medium text-[#0F1E36]">
                    {diagnostic.availableStatusesInUnfiltered.join(", ")}
                  </span>
                </>
              )}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#065F46]"
            >
              Clear filters ({diagnostic.unfilteredMatchCount} available)
            </button>
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CFCCC2] bg-white px-4 py-2 text-sm font-semibold text-[#0F1E36] hover:bg-[#F3F2EE]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset all
            </button>
          </div>
        </div>
      )}

      {diagnostic.reason === "filters_only_no_match" && (
        <div className="mx-auto mt-2 max-w-md space-y-4">
          <p className="text-sm text-[#3F4E63]">
            No records match the currently selected state and status filter
            combination.
          </p>
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#065F46]"
          >
            Clear filters
          </button>
        </div>
      )}

      {diagnostic.reason === "misspelled_suggestion" && (
        <div className="mx-auto mt-2 max-w-xl space-y-4">
          <p className="text-sm text-[#3F4E63]">
            No direct match for{" "}
            <span className="font-medium text-[#0F1E36]">
              “{diagnostic.query}”
            </span>
            . Did you mean one of these companies from the dataset?
          </p>
          {diagnostic.hasActiveFilters && (
            <p className="text-xs text-[#556377]">
              Active state/status filters are currently applied. You can also{" "}
              <button
                type="button"
                onClick={onClearFilters}
                className="font-semibold text-[#047857] underline hover:text-[#065F46]"
              >
                clear filters
              </button>{" "}
              to search all records.
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {diagnostic.suggestions.map((suggestion) => (
              <button
                key={`${suggestion.companyNumber}-${suggestion.label}`}
                type="button"
                onClick={() => onSelectQuery(suggestion.label)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#047857]/30 bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#065F46] transition-colors hover:bg-[#D1FAE5]"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{suggestion.label}</span>
                {suggestion.source === "old_name" && (
                  <span className="text-[11px] font-normal text-[#065F46]/80">
                    (former name)
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="pt-1">
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#CFCCC2] bg-white px-4 py-2 text-xs font-semibold text-[#0F1E36] hover:bg-[#F3F2EE]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset search
            </button>
          </div>
        </div>
      )}

      {(diagnostic.reason === "no_matches" ||
        diagnostic.reason === "empty_dataset_query") && (
        <div className="mx-auto mt-2 max-w-lg space-y-4">
          <p className="text-sm text-[#3F4E63]">
            {isShortQuery
              ? `“${diagnostic.query}” is too short or ambiguous. Enter at least 3 characters of a company name, former name, or CIN.`
              : `No companies matched “${diagnostic.query}”. Check spelling, search a former name, or try a CIN prefix.`}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {SAMPLE_QUERIES.map((sample) => (
              <button
                key={sample.query}
                type="button"
                onClick={() => onSelectQuery(sample.query)}
                className="inline-flex min-h-[40px] items-center rounded-full border border-[#E5E3DC] bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-[#0F1E36] hover:border-[#047857]/40 hover:bg-[#ECFDF5] lg:min-h-[36px]"
              >
                {sample.label}
              </button>
            ))}
          </div>

          <div>
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0F1E36] px-4 py-2 text-sm font-semibold text-white hover:bg-[#047857]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset search
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
