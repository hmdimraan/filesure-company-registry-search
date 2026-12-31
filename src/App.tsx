import { Info } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActiveFiltersBar } from "./components/ActiveFiltersBar";
import { EmptyState } from "./components/EmptyState";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { FilterPanel } from "./components/FilterPanel";
import { Header } from "./components/Header";
import { MobileFilterDrawer } from "./components/MobileFilterDrawer";
import { Pagination } from "./components/Pagination";
import { ResultsList } from "./components/ResultsList";
import { SearchBar } from "./components/SearchBar";
import { DATASET_SUMMARY, useCompanySearch } from "./hooks/useCompanySearch";
import { useUrlState } from "./hooks/useUrlState";

function RegistryAppContent() {
  const {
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
  } = useUrlState();

  const {
    response,
    pagedResults,
    clampedPage,
    totalPages,
    startIndex,
    endIndex,
    pageSize,
  } = useCompanySearch(committedState);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [actionAnnouncement, setActionAnnouncement] = useState("");

  const exportRecords = useMemo(
    () => response.results.map((r) => r.record),
    [response.results],
  );

  const isDefaultBrowse =
    committedState.query.trim() === "" &&
    committedState.states.length === 0 &&
    committedState.statuses.length === 0;

  const resultAnnouncement = useMemo(() => {
    if (response.totalCount === 0) {
      return "0 matching companies found.";
    }
    return `Showing ${startIndex} to ${endIndex} of ${response.totalCount} ${
      response.totalCount === 1 ? "company" : "companies"
    }.`;
  }, [response.totalCount, startIndex, endIndex]);

  useEffect(() => {
    setActionAnnouncement("");
  }, [committedState]);

  const handleCopyCin = useCallback((cin: string) => {
    setActionAnnouncement(`Copied CIN ${cin} to clipboard.`);
  }, []);

  const handleExportComplete = useCallback((count: number, filename: string) => {
    setActionAnnouncement(
      `Exported ${count} ${count === 1 ? "company" : "companies"} to ${filename}.`,
    );
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#0F1E36]">
      <a
        href="#registry-results"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#047857] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to results
      </a>

      <Header
        totalRecords={DATASET_SUMMARY.totalRecords}
        onResetHome={resetAll}
      />

      <main className="flex-1">
        <SearchBar
          value={inputQuery}
          onChange={handleQueryInputChange}
          onCommit={commitQueryNow}
          totalRecords={DATASET_SUMMARY.totalRecords}
        />

        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
            <aside
              aria-label="Registry filters"
              className="hidden w-56 shrink-0 rounded-xl border border-[#E5E3DC] bg-white p-4 shadow-2xs lg:block xl:w-64"
            >
              <FilterPanel
                idPrefix="desktop"
                selectedStates={committedState.states}
                selectedStatuses={committedState.statuses}
                facets={response.facets}
                onToggleState={toggleStateFilter}
                onToggleStatus={toggleStatusFilter}
                onClearFilters={clearFilters}
              />
            </aside>

            <section
              id="registry-results"
              aria-label="Search results"
              className="min-w-0 flex-1 space-y-4"
            >
              {isDefaultBrowse && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2.5 text-xs text-[#3F4E63]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F1E36]">
                    <Info
                      className="h-3.5 w-3.5 text-[#047857]"
                      aria-hidden="true"
                    />
                    Dataset Overview:
                  </span>
                  <span className="tabular-nums">
                    <strong className="font-semibold text-[#0F1E36]">
                      {DATASET_SUMMARY.totalRecords}
                    </strong>{" "}
                    companies
                  </span>
                  <span className="tabular-nums">
                    <strong className="font-semibold text-[#0F1E36]">
                      {DATASET_SUMMARY.uniqueNames}
                    </strong>{" "}
                    unique names (distinct entities preserved)
                  </span>
                  <span className="tabular-nums">
                    <strong className="font-semibold text-[#0F1E36]">
                      {DATASET_SUMMARY.withPreviousNames}
                    </strong>{" "}
                    with former names
                  </span>
                  <span className="tabular-nums">
                    <strong className="font-semibold text-[#0F1E36]">
                      {DATASET_SUMMARY.totalStates}
                    </strong>{" "}
                    states ·{" "}
                    <strong className="font-semibold text-[#0F1E36]">
                      {DATASET_SUMMARY.totalStatuses}
                    </strong>{" "}
                    statuses
                  </span>
                </div>
              )}

              <ActiveFiltersBar
                query={committedState.query}
                states={committedState.states}
                statuses={committedState.statuses}
                sort={committedState.sort}
                pageSize={pageSize}
                totalCount={response.totalCount}
                startIndex={startIndex}
                endIndex={endIndex}
                exportRecords={exportRecords}
                onClearQuery={() => commitQueryNow("")}
                onRemoveState={toggleStateFilter}
                onRemoveStatus={toggleStatusFilter}
                onClearAllFilters={clearFilters}
                onSortChange={setSort}
                onPageSizeChange={setPageSize}
                onOpenMobileFilters={() => setMobileFiltersOpen(true)}
                onExportComplete={handleExportComplete}
              />

              <div className="sr-only" aria-live="polite" aria-atomic="true">
                {actionAnnouncement || resultAnnouncement}
              </div>

              {response.totalCount === 0 && response.diagnostic ? (
                <EmptyState
                  diagnostic={response.diagnostic}
                  onSelectQuery={commitQueryNow}
                  onClearFilters={clearFilters}
                  onResetAll={resetAll}
                />
              ) : (
                <>
                  <ResultsList
                    results={pagedResults}
                    onCopyCin={handleCopyCin}
                  />
                  <Pagination
                    currentPage={clampedPage}
                    totalPages={totalPages}
                    totalCount={response.totalCount}
                    onPageChange={setPage}
                  />
                </>
              )}
            </section>
          </div>
        </div>
      </main>

      <MobileFilterDrawer
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        selectedStates={committedState.states}
        selectedStatuses={committedState.statuses}
        facets={response.facets}
        totalCount={response.totalCount}
        onToggleState={toggleStateFilter}
        onToggleStatus={toggleStatusFilter}
        onClearFilters={clearFilters}
      />

      <footer className="border-t border-[#E5E3DC] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-[#556377] sm:px-6 lg:px-8">
          <p>
            FileSure Company Search · Supplied fictional registry dataset (
            {DATASET_SUMMARY.totalRecords} companies).
          </p>
          <p>
            Offline client-side search; not affiliated with MCA or live
            government filings.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary onReset={() => window.history.replaceState(null, "", window.location.pathname)}>
      <RegistryAppContent />
    </ErrorBoundary>
  );
}
