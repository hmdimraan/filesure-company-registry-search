import type { CompanySearchResult } from "../types/company";
import { CompanyRow } from "./CompanyRow";

interface ResultsListProps {
  results: readonly CompanySearchResult[];
  onCopyCin?: (cin: string) => void;
}

export function ResultsList({ results, onCopyCin }: ResultsListProps) {
  return (
    <div className="xl:overflow-x-auto xl:rounded-xl xl:border xl:border-[#E5E3DC] xl:bg-white xl:shadow-2xs">
      <table className="block w-full border-collapse text-left xl:table">
        <caption className="sr-only">
          Company registry search results showing registered name, CIN, status,
          state, incorporation date, and paid-up capital.
        </caption>
        <thead className="hidden border-b border-[#E5E3DC] bg-[#F3F2EE] xl:table-header-group">
          <tr>
            <th
              scope="col"
              className="px-4 py-3 text-xs font-semibold tracking-wider text-[#3F4E63] uppercase"
            >
              Company Name &amp; History
            </th>
            <th
              scope="col"
              className="px-4 py-3 text-xs font-semibold tracking-wider text-[#3F4E63] uppercase"
            >
              CIN
            </th>
            <th
              scope="col"
              className="px-4 py-3 text-xs font-semibold tracking-wider text-[#3F4E63] uppercase"
            >
              Status
            </th>
            <th
              scope="col"
              className="px-4 py-3 text-xs font-semibold tracking-wider text-[#3F4E63] uppercase"
            >
              State
            </th>
            <th
              scope="col"
              className="px-4 py-3 text-xs font-semibold tracking-wider text-[#3F4E63] uppercase"
            >
              Incorporated
            </th>
            <th
              scope="col"
              className="px-4 py-3 text-right text-xs font-semibold tracking-wider text-[#3F4E63] uppercase"
            >
              Paid-up Capital
            </th>
          </tr>
        </thead>
        <tbody className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:table-row-group xl:gap-0">
          {results.map((result) => (
            <CompanyRow
              key={result.record.company_number}
              result={result}
              onCopyCin={onCopyCin}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
