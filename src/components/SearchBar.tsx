import { Search, Sparkles, X } from "lucide-react";
import { useEffect, useRef, type FormEvent, type KeyboardEvent } from "react";

export interface SampleQueryOption {
  label: string;
  query: string;
  hint: string;
}

export const SAMPLE_QUERIES: readonly SampleQueryOption[] = [
  {
    label: "Devgiri Chemicals",
    query: "Devgiri Chemicals",
    hint: "Shared name (5 entities)",
  },
  {
    label: "Everline Foods Pvt Ltd",
    query: "Everline Foods Pvt Ltd",
    hint: "Previous name",
  },
  {
    label: "U63241UP2023PTC100000",
    query: "U63241UP2023PTC100000",
    hint: "Exact CIN",
  },
  {
    label: "Vasundhra Chemicls",
    query: "Vasundhra Chemicls",
    hint: "Typo tolerance",
  },
];

interface SearchBarProps {
  value: string;
  onChange: (nextValue: string) => void;
  onCommit: (nextValue: string) => void;
  totalRecords: number;
}

function isEditableElement(el: Element | null): boolean {
  if (!el) {
    return false;
  }
  const tag = el.tagName.toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") {
    return true;
  }
  return (el as HTMLElement).isContentEditable === true;
}

export function SearchBar({
  value,
  onChange,
  onCommit,
  totalRecords,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }
      if (isEditableElement(document.activeElement)) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onCommit(value);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && value !== "") {
      event.preventDefault();
      onCommit("");
    }
  };

  return (
    <section
      aria-labelledby="registry-search-heading"
      className="border-b border-[#E5E3DC] bg-white/80"
    >
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="max-w-3xl">
          <h1
            id="registry-search-heading"
            className="text-2xl font-bold tracking-tight text-[#0F1E36] sm:text-3xl"
          >
            Indian Company Registry Search
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#3F4E63] sm:text-base">
            Identify exact corporate entities across {totalRecords} supplied
            registry records by current name, former name, or 21-character CIN.
          </p>
        </div>

        <form
          role="search"
          onSubmit={handleSubmit}
          className="mt-5 max-w-4xl"
        >
          <label htmlFor="company-search-input" className="sr-only">
            Search by current company name, previous name, or CIN
          </label>
          <div className="relative flex min-w-0 items-center rounded-xl border border-[#CFCCC2] bg-white shadow-xs transition-colors focus-within:border-[#047857] focus-within:ring-2 focus-within:ring-[#047857]/20">
            <Search
              className="pointer-events-none ml-3.5 h-5 w-5 shrink-0 text-[#556377]"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id="company-search-input"
              type="search"
              name="q"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleInputKeyDown}
              maxLength={256}
              autoComplete="off"
              spellCheck={false}
              placeholder="Search by company name, former name (Pvt Ltd / Private Limited), or CIN..."
              aria-describedby="search-guidance-text"
              className="min-h-[48px] w-full min-w-0 bg-transparent px-3 py-3 text-sm text-[#0F1E36] placeholder:text-[#556377]/80 focus:outline-none sm:text-base [&::-webkit-search-cancel-button]:hidden"
            />

            {value !== "" ? (
              <button
                type="button"
                onClick={() => {
                  onCommit("");
                  inputRef.current?.focus();
                }}
                aria-label="Clear search query"
                className="mr-1.5 inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg text-[#556377] transition-colors hover:bg-[#F3F2EE] hover:text-[#0F1E36]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="mr-3 hidden shrink-0 rounded border border-[#E5E3DC] bg-[#FAF9F6] px-2 py-0.5 font-mono text-xs font-medium text-[#556377] sm:inline-block"
              >
                /
              </kbd>
            )}

            <button
              type="submit"
              className="mr-1.5 inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg bg-[#0F1E36] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#047857]"
            >
              Search
            </button>
          </div>
        </form>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#556377]">
            <Sparkles className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
            Try:
          </span>
          {SAMPLE_QUERIES.map((sample) => (
            <button
              key={sample.query}
              type="button"
              onClick={() => onCommit(sample.query)}
              className="inline-flex min-h-[40px] max-w-full items-center gap-1.5 rounded-full border border-[#E5E3DC] bg-[#FAF9F6] px-3 py-1 text-xs text-[#0F1E36] transition-colors hover:border-[#047857]/40 hover:bg-[#ECFDF5] lg:min-h-[34px]"
            >
              <span className="truncate font-medium">{sample.label}</span>
              <span className="hidden text-[#556377] sm:inline">
                · {sample.hint}
              </span>
            </button>
          ))}
        </div>

        <p
          id="search-guidance-text"
          className="mt-2.5 text-xs text-[#556377]"
        >
          Supports typo tolerance, <code className="font-mono">Pvt Ltd</code> /{" "}
          <code className="font-mono">Private Limited</code> and{" "}
          <code className="font-mono">(India)</code> equivalence, historical
          previous-name lookup, and CIN prefix/fragment matching. Press{" "}
          <kbd className="rounded border border-[#E5E3DC] bg-[#FAF9F6] px-1 font-mono text-[11px]">
            /
          </kbd>{" "}
          to focus or{" "}
          <kbd className="rounded border border-[#E5E3DC] bg-[#FAF9F6] px-1 font-mono text-[11px]">
            Esc
          </kbd>{" "}
          to clear.
        </p>
      </div>
    </section>
  );
}
