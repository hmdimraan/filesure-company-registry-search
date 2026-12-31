import { Check, Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { buildExportFilename, downloadCompaniesCsv } from "../lib/csv";
import type { CompanyRecord } from "../types/company";

interface ExportButtonProps {
  records: readonly CompanyRecord[];
  isFiltered: boolean;
  onExportComplete?: (count: number, filename: string) => void;
}

export function ExportButton({
  records,
  isFiltered,
  onExportComplete,
}: ExportButtonProps) {
  const [exportedCount, setExportedCount] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setExportedCount(null);
  }, [records]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleExport = () => {
    if (records.length === 0) {
      return;
    }
    const filename = buildExportFilename(isFiltered);
    downloadCompaniesCsv(records, filename);
    setExportedCount(records.length);
    onExportComplete?.(records.length, filename);

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setExportedCount(null);
    }, 2400);
  };

  const disabled = records.length === 0;
  const showSuccess = exportedCount !== null && !disabled;

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={disabled}
      aria-label={
        disabled
          ? "Export CSV unavailable with zero matching records"
          : `Export ${records.length} ${
              isFiltered ? "filtered" : "registry"
            } records to CSV`
      }
      className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
        disabled
          ? "cursor-not-allowed border-[#E5E3DC] bg-[#F3F2EE] text-[#556377]/60"
          : showSuccess
            ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
            : "border-[#047857] bg-[#047857] text-white hover:bg-[#065F46]"
      }`}
    >
      {showSuccess ? (
        <>
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">Exported ({exportedCount})</span>
        </>
      ) : (
        <>
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">Export CSV ({records.length})</span>
        </>
      )}
    </button>
  );
}
