import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import type {
  CompanyState,
  CompanyStatus,
  FacetCounts,
} from "../types/company";
import { FilterPanel } from "./FilterPanel";

interface MobileFilterDrawerProps {
  open: boolean;
  onClose: () => void;
  selectedStates: readonly CompanyState[];
  selectedStatuses: readonly CompanyStatus[];
  facets: FacetCounts;
  totalCount: number;
  onToggleState: (state: CompanyState) => void;
  onToggleStatus: (status: CompanyStatus) => void;
  onClearFilters: () => void;
}

export function MobileFilterDrawer({
  open,
  onClose,
  selectedStates,
  selectedStatuses,
  facets,
  totalCount,
  onToggleState,
  onToggleStatus,
  onClearFilters,
}: MobileFilterDrawerProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusables = [
          ...dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          ),
        ];
        if (focusables.length === 0) {
          return;
        }
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Filter registry companies"
    >
      <div
        className="fixed inset-0 bg-[#091426]/45"
        aria-hidden="true"
        onClick={onClose}
      />

      <div
        ref={dialogRef}
        className="relative z-10 flex h-full w-full max-w-sm flex-col bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-[#E5E3DC] px-4 py-3.5">
          <h2 className="text-base font-semibold text-[#0F1E36]">
            Filter Companies
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close filters drawer"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#556377] hover:bg-[#F3F2EE] hover:text-[#0F1E36]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          <FilterPanel
            idPrefix="mobile"
            hideHeader
            selectedStates={selectedStates}
            selectedStatuses={selectedStatuses}
            facets={facets}
            onToggleState={onToggleState}
            onToggleStatus={onToggleStatus}
            onClearFilters={onClearFilters}
          />
        </div>

        <div className="flex items-center gap-3 border-t border-[#E5E3DC] bg-[#FAF9F6] px-4 py-3">
          <button
            type="button"
            onClick={onClearFilters}
            className="min-h-[44px] flex-1 rounded-lg border border-[#CFCCC2] bg-white px-4 py-2 text-sm font-semibold text-[#0F1E36] hover:bg-[#F3F2EE]"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] flex-1 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#065F46] tabular-nums"
          >
            Show {totalCount} {totalCount === 1 ? "result" : "results"}
          </button>
        </div>
      </div>
    </div>
  );
}
