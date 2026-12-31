import { History, Layers } from "lucide-react";
import {
  formatIncorporatedDate,
  formatInrCompact,
  formatInrExact,
} from "../lib/format";
import type { CompanySearchResult } from "../types/company";
import { CopyButton } from "./CopyButton";
import { StatusBadge } from "./StatusBadge";

interface CompanyRowProps {
  result: CompanySearchResult;
  onCopyCin?: (cin: string) => void;
}

function formatMatchReason(result: CompanySearchResult): string | null {
  if (!result.matchSource || result.matchType === "none") {
    return null;
  }
  if (result.matchSource === "company_number") {
    switch (result.matchType) {
      case "exact":
        return "Exact CIN";
      case "prefix":
        return "CIN Prefix";
      case "fragment":
        return "CIN Fragment";
      case "fuzzy":
        return "CIN Typo Match";
      default:
        return "CIN Match";
    }
  }
  if (result.matchSource === "old_name") {
    switch (result.matchType) {
      case "exact":
        return "Exact Former Name";
      case "fuzzy":
        return "Former Name (Typo Match)";
      default:
        return "Former Name Match";
    }
  }
  switch (result.matchType) {
    case "exact":
      return "Exact Name";
    case "prefix":
      return "Name Prefix";
    case "phrase":
      return "Phrase Match";
    case "fuzzy":
      return "Typo-Tolerant Match";
    case "fragment":
      return "Partial Match";
    case "token":
      return "Keyword Match";
    default:
      return null;
  }
}

export function CompanyRow({ result, onCopyCin }: CompanyRowProps) {
  const { record, matchSource, duplicateNameCount } = result;
  const matchReason = formatMatchReason(result);
  const isOldNameMatch = matchSource === "old_name";

  return (
    <tr className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl border border-[#E5E3DC] bg-white p-4 shadow-2xs transition-colors hover:bg-[#FAF9F6]/90 xl:table-row xl:rounded-none xl:border-0 xl:border-b xl:p-0 xl:shadow-none">
      {/* Column 1: Registered Name, Former Name, Duplicate & Match Context */}
      <td className="col-span-2 min-w-0 xl:table-cell xl:px-4 xl:py-3.5 xl:align-top">
        <div className="flex flex-col gap-1.5">
          <div className="text-sm font-semibold leading-snug text-[#0F1E36] break-words">
            {record.name}
          </div>

          {record.old_name !== "" && (
            <div
              className={`inline-flex w-fit max-w-full items-start gap-1.5 rounded-md px-2 py-0.5 text-xs ${
                isOldNameMatch
                  ? "border border-[#FDE68A] bg-[#FFFBEB] font-medium text-[#92400E]"
                  : "bg-[#F3F2EE] text-[#3F4E63]"
              }`}
            >
              <History
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span className="break-words">
                <span className="font-medium">Previously:</span>{" "}
                {record.old_name}
              </span>
            </div>
          )}

          {(duplicateNameCount > 1 || matchReason !== null) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {matchReason !== null && (
                <span
                  className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium ${
                    isOldNameMatch
                      ? "bg-[#FFFBEB] text-[#92400E]"
                      : "bg-[#ECFDF5] text-[#065F46]"
                  }`}
                >
                  {matchReason}
                </span>
              )}
              {duplicateNameCount > 1 && (
                <span className="inline-flex items-center gap-1 rounded bg-[#F3F2EE] px-1.5 py-0.5 text-[11px] font-medium text-[#556377]">
                  <Layers className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">
                    Shared name ({duplicateNameCount} entities)
                  </span>
                </span>
              )}
            </div>
          )}
        </div>
      </td>

      {/* Column 2: CIN (Company Number) + Copy */}
      <td className="col-span-2 xl:table-cell xl:px-4 xl:py-3.5 xl:align-top">
        <div className="text-[11px] font-medium tracking-wide text-[#556377] uppercase xl:hidden">
          CIN
        </div>
        <div className="mt-0.5 flex flex-nowrap items-center gap-1.5 xl:mt-0">
          <code className="font-mono text-xs font-medium tracking-tight text-[#0F1E36] tabular-nums whitespace-nowrap">
            {record.company_number}
          </code>
          <CopyButton value={record.company_number} onCopied={onCopyCin} />
        </div>
      </td>

      {/* Column 3: Status */}
      <td className="col-span-1 xl:table-cell xl:px-4 xl:py-3.5 xl:align-top">
        <div className="mb-1 text-[11px] font-medium tracking-wide text-[#556377] uppercase xl:hidden">
          Status
        </div>
        <StatusBadge status={record.status} />
      </td>

      {/* Column 4: State */}
      <td className="col-span-1 xl:table-cell xl:px-4 xl:py-3.5 xl:align-top">
        <div className="text-[11px] font-medium tracking-wide text-[#556377] uppercase xl:hidden">
          State
        </div>
        <span className="text-sm text-[#3F4E63]">{record.state}</span>
      </td>

      {/* Column 5: Incorporated */}
      <td className="col-span-1 xl:table-cell xl:px-4 xl:py-3.5 xl:align-top">
        <div className="text-[11px] font-medium tracking-wide text-[#556377] uppercase xl:hidden">
          Incorporated
        </div>
        <span className="text-sm text-[#3F4E63] tabular-nums whitespace-nowrap">
          {formatIncorporatedDate(record.incorporated)}
        </span>
      </td>

      {/* Column 6: Paid-up Capital */}
      <td className="col-span-1 xl:table-cell xl:px-4 xl:py-3.5 xl:text-right xl:align-top">
        <div className="text-[11px] font-medium tracking-wide text-[#556377] uppercase xl:hidden">
          Paid-up Capital
        </div>
        <div className="flex flex-col xl:items-end">
          <span className="text-sm font-semibold text-[#0F1E36] tabular-nums whitespace-nowrap">
            {formatInrCompact(record.paid_up_capital_inr)}
          </span>
          <span className="text-[11px] text-[#556377] tabular-nums whitespace-nowrap">
            {formatInrExact(record.paid_up_capital_inr)}
          </span>
        </div>
      </td>
    </tr>
  );
}
