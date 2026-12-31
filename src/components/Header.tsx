import { Building2, Database } from "lucide-react";

interface HeaderProps {
  totalRecords: number;
  onResetHome: () => void;
}

export function Header({ totalRecords, onResetHome }: HeaderProps) {
  return (
    <header className="border-b border-[#E5E3DC] bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onResetHome}
          className="group flex min-h-[44px] items-center gap-2.5 rounded-lg px-1 text-left transition-colors hover:opacity-90"
          aria-label="FileSure Company Registry — return to all records"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F1E36] text-white shadow-xs transition-colors group-hover:bg-[#047857]">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="flex items-baseline gap-2">
              <span className="text-lg font-bold tracking-tight text-[#0F1E36]">
                FileSure
              </span>
              <span className="hidden rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#065F46] uppercase sm:inline-block">
                Company Registry
              </span>
            </span>
            <span className="text-xs text-[#556377] sm:hidden">
              Company Registry
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2 rounded-full border border-[#E5E3DC] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#3F4E63]">
          <Database
            className="h-3.5 w-3.5 shrink-0 text-[#047857]"
            aria-hidden="true"
          />
          <span className="tabular-nums">
            <strong className="font-semibold text-[#0F1E36]">
              {totalRecords}
            </strong>{" "}
            dataset records
          </span>
        </div>
      </div>
    </header>
  );
}
