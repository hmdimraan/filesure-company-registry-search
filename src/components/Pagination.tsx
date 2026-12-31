import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
}

function getPageWindow(currentPage: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: Array<number | "ellipsis"> = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) {
    pages.push("ellipsis");
  }
  for (let p = left; p <= right; p++) {
    pages.push(p);
  }
  if (right < totalPages - 1) {
    pages.push("ellipsis");
  }
  pages.push(totalPages);

  return pages;
}

export function Pagination({
  currentPage,
  totalPages,
  totalCount,
  onPageChange,
}: PaginationProps) {
  if (totalCount === 0 || totalPages <= 1) {
    return null;
  }

  const pageItems = getPageWindow(currentPage, totalPages);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E3DC] bg-white px-4 py-3"
    >
      <p className="text-xs font-medium text-[#556377] tabular-nums">
        Page{" "}
        <strong className="font-semibold text-[#0F1E36]">{currentPage}</strong>{" "}
        of{" "}
        <strong className="font-semibold text-[#0F1E36]">{totalPages}</strong>
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#CFCCC2] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F1E36] transition-colors hover:bg-[#F3F2EE] disabled:cursor-not-allowed disabled:opacity-45 lg:min-h-[36px]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Previous</span>
        </button>

        <div className="hidden items-center gap-1 sm:flex">
          {pageItems.map((item, idx) =>
            item === "ellipsis" ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-2 text-xs text-[#556377]"
                aria-hidden="true"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                aria-label={`Page ${item}`}
                aria-current={item === currentPage ? "page" : undefined}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border px-2.5 text-xs font-semibold tabular-nums transition-colors lg:min-h-[36px] lg:min-w-[36px] ${
                  item === currentPage
                    ? "border-[#047857] bg-[#047857] text-white"
                    : "border-[#E5E3DC] bg-white text-[#3F4E63] hover:bg-[#F3F2EE]"
                }`}
              >
                {item}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#CFCCC2] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F1E36] transition-colors hover:bg-[#F3F2EE] disabled:cursor-not-allowed disabled:opacity-45 lg:min-h-[36px]"
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
