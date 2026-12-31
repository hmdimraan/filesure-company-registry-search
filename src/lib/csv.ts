import type { CompanyRecord } from "../types/company";

export const CSV_COLUMNS = [
  "company_number",
  "name",
  "old_name",
  "state",
  "incorporated",
  "status",
  "paid_up_capital_inr",
] as const;

export interface CsvExportOptions {
  /**
   * Prepends UTF-8 BOM (\uFEFF) by default so Microsoft Excel on Windows
   * opens UTF-8 CSV files without encoding corruption.
   */
  includeBom?: boolean;
  /** Deterministic line ending (RFC 4180 defaults to CRLF). */
  lineEnding?: "\r\n" | "\n";
}

// Detects dangerous formula prefixes (=, +, -, @, \t, \r) even when preceded by
// ASCII whitespace or control characters (0x00-0x20, e.g., spaces, tabs, NUL, VT).
const FORMULA_INJECTION_REGEX = /^[\s\u0000-\u0020]*[=+\-@\t\r]/;

/**
 * Neutralizes spreadsheet formula injection (CSV/DDE injection) by prefixing
 * dangerous payloads with a single apostrophe ('). Leaves ordinary values untouched.
 */
export function sanitizeCsvCell(rawValue: string): string {
  if (rawValue === "") {
    return "";
  }
  if (FORMULA_INJECTION_REGEX.test(rawValue)) {
    return `'${rawValue}`;
  }
  return rawValue;
}

/**
 * Escapes a single CSV field according to RFC 4180 after formula neutralization.
 * Quotes fields containing commas, double quotes, newlines, carriage returns,
 * or leading/trailing whitespace.
 */
export function escapeCsvField(rawValue: string | number): string {
  const stringValue = String(rawValue);
  const safeValue = sanitizeCsvCell(stringValue);

  const needsQuoting =
    /[,"\r\n]/.test(safeValue) ||
    safeValue !== safeValue.trim();

  if (!needsQuoting) {
    return safeValue;
  }

  return `"${safeValue.replace(/"/g, '""')}"`;
}

/**
 * Serializes the supplied CompanyRecord array to a secure, RFC 4180-compliant CSV string
 * preserving the exact 7-column schema and original record order without mutating inputs.
 */
export function serializeCompaniesToCsv(
  records: readonly CompanyRecord[],
  options: CsvExportOptions = {},
): string {
  const { includeBom = true, lineEnding = "\r\n" } = options;

  const lines: string[] = [CSV_COLUMNS.join(",")];

  for (const record of records) {
    const row = [
      escapeCsvField(record.company_number),
      escapeCsvField(record.name),
      escapeCsvField(record.old_name),
      escapeCsvField(record.state),
      escapeCsvField(record.incorporated),
      escapeCsvField(record.status),
      escapeCsvField(record.paid_up_capital_inr),
    ];
    lines.push(row.join(","));
  }

  const body = `${lines.join(lineEnding)}${lineEnding}`;
  return includeBom ? `\uFEFF${body}` : body;
}

/**
 * Generates a predictable, deterministic export filename using the UTC calendar date.
 */
export function buildExportFilename(
  isFiltered: boolean,
  date: Date = new Date(),
): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const scope = isFiltered ? "filtered" : "all";
  return `filesure-companies-${scope}-${yyyy}-${mm}-${dd}.csv`;
}

/**
 * Triggers a browser file download for the serialized CSV content.
 * Separated from serializeCompaniesToCsv so serialization remains pure and Node-testable.
 */
export function downloadCompaniesCsv(
  records: readonly CompanyRecord[],
  filename: string,
  options?: CsvExportOptions,
): string {
  const csvContent = serializeCompaniesToCsv(records, options);
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return csvContent;
}
