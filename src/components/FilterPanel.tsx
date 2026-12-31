import { Filter, RotateCcw } from "lucide-react";
import {
  COMPANY_STATES,
  COMPANY_STATUSES,
  type CompanyState,
  type CompanyStatus,
  type FacetCounts,
} from "../types/company";
import { StatusBadge } from "./StatusBadge";

interface FilterPanelProps {
  selectedStates: readonly CompanyState[];
  selectedStatuses: readonly CompanyStatus[];
  facets: FacetCounts;
  onToggleState: (state: CompanyState) => void;
  onToggleStatus: (status: CompanyStatus) => void;
  onClearFilters: () => void;
  idPrefix?: string;
  hideHeader?: boolean;
}

export function FilterPanel({
  selectedStates,
  selectedStatuses,
  facets,
  onToggleState,
  onToggleStatus,
  onClearFilters,
  idPrefix = "desktop",
  hideHeader = false,
}: FilterPanelProps) {
  const activeCount = selectedStates.length + selectedStatuses.length;

  return (
    <div className="space-y-5">
      {!hideHeader && (
        <div className="flex items-center justify-between border-b border-[#E5E3DC] pb-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-[#047857]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#0F1E36]">Filters</h2>
            {activeCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#ECFDF5] px-1.5 text-xs font-semibold text-[#065F46] tabular-nums">
                {activeCount}
              </span>
            )}
          </div>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:text-[#065F46] hover:underline"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      )}

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold tracking-wider text-[#556377] uppercase">
          Registration Status
        </legend>
        <div className="space-y-1 pt-1">
          {COMPANY_STATUSES.map((status) => {
            const checked = selectedStatuses.includes(status);
            const count = facets.statuses[status];
            const inputId = `${idPrefix}-status-${status.toLowerCase().replace(/\s+/g, "-")}`;

            return (
              <label
                key={status}
                htmlFor={inputId}
                className={`flex min-h-[40px] cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                  checked
                    ? "border-[#047857]/40 bg-[#ECFDF5]/60"
                    : "border-transparent hover:bg-[#F3F2EE]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleStatus(status)}
                    className="h-4 w-4 rounded border-[#CFCCC2] accent-[#047857]"
                  />
                  <StatusBadge status={status} compact />
                </span>
                <span className="text-xs font-medium text-[#556377] tabular-nums">
                  {count}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="space-y-2 border-t border-[#E5E3DC] pt-4">
        <legend className="text-xs font-semibold tracking-wider text-[#556377] uppercase">
          State / Jurisdiction ({COMPANY_STATES.length})
        </legend>
        <div className="space-y-0.5 pt-1">
          {COMPANY_STATES.map((state) => {
            const checked = selectedStates.includes(state);
            const count = facets.states[state];
            const inputId = `${idPrefix}-state-${state.toLowerCase().replace(/\s+/g, "-")}`;

            return (
              <label
                key={state}
                htmlFor={inputId}
                className={`flex min-h-[38px] cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1 text-sm transition-colors ${
                  checked
                    ? "border-[#047857]/40 bg-[#ECFDF5]/60 font-medium text-[#0F1E36]"
                    : "border-transparent text-[#3F4E63] hover:bg-[#F3F2EE]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleState(state)}
                    className="h-4 w-4 shrink-0 rounded border-[#CFCCC2] accent-[#047857]"
                  />
                  <span className="truncate">{state}</span>
                </span>
                <span className="shrink-0 text-xs font-medium text-[#556377] tabular-nums">
                  {count}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
