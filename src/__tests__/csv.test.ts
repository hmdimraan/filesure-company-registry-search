import { describe, expect, it } from "vitest";
import generatedData from "../data/companies.generated.json";
import {
  CSV_COLUMNS,
  buildExportFilename,
  escapeCsvField,
  sanitizeCsvCell,
  serializeCompaniesToCsv,
} from "../lib/csv";
import type { CompanyRecord } from "../types/company";

const dataset = generatedData as CompanyRecord[];

function parseCsvRow(line: string): string[] {
  const fields: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(field);
      field = "";
    } else {
      field += ch;
    }
  }
  fields.push(field);
  return fields;
}

describe("CSV security and RFC 4180 serialization", () => {
  it("exports exact 7-column header and preserves all 600 records when unfiltered", () => {
    const csv = serializeCompaniesToCsv(dataset, { includeBom: true });
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv.endsWith("\r\n")).toBe(true);

    const withoutBom = csv.slice(1);
    const lines = withoutBom.slice(0, -2).split("\r\n");
    expect(lines).toHaveLength(601);
    expect(parseCsvRow(lines[0]!)).toEqual([...CSV_COLUMNS]);

    const firstRow = parseCsvRow(lines[1]!);
    expect(firstRow).toEqual([
      dataset[0]!.company_number,
      dataset[0]!.name,
      dataset[0]!.old_name,
      dataset[0]!.state,
      dataset[0]!.incorporated,
      dataset[0]!.status,
      String(dataset[0]!.paid_up_capital_inr),
    ]);
  });

  it("exports exactly the supplied filtered records without dropping duplicate names", () => {
    const devgiriFive = dataset.filter(
      (r) => r.name === "Devgiri Chemicals Private Limited",
    );
    expect(devgiriFive).toHaveLength(5);

    const csv = serializeCompaniesToCsv(devgiriFive, { includeBom: false });
    const lines = csv.trimEnd().split("\r\n");
    expect(lines).toHaveLength(6); // 1 header + 5 distinct records
    const exportedCins = lines.slice(1).map((line) => parseCsvRow(line)[0]);
    expect(exportedCins).toEqual(devgiriFive.map((r) => r.company_number));
  });

  it("escapes commas, double quotes, whitespace, CRLF, and embedded newlines per RFC 4180", () => {
    expect(escapeCsvField("Acme, Inc.")).toBe('"Acme, Inc."');
    expect(escapeCsvField('Say "Hello"')).toBe('"Say ""Hello"""');
    expect(escapeCsvField("  padded  ")).toBe('"  padded  "');
    expect(escapeCsvField("line1\nline2")).toBe('"line1\nline2"');
    expect(escapeCsvField("line1\r\nline2")).toBe('"line1\r\nline2"');
    expect(escapeCsvField("Plain Company Limited")).toBe("Plain Company Limited");
  });

  it("neutralizes spreadsheet formula injection including leading whitespace/control characters", () => {
    const payloads = [
      "=CMD|' /C calc'!A0",
      "+1+1",
      "-2+3",
      "@SUM(1+1)",
      "\t=1+1",
      "\r=1+1",
      "   =HYPERLINK(\"http://evil.example\")",
      "\u0000\t+cmd",
      "\u00a0=1+1",
    ];

    for (const payload of payloads) {
      const sanitized = sanitizeCsvCell(payload);
      expect(sanitized.startsWith("'")).toBe(true);
      expect(sanitized.slice(1)).toBe(payload);
    }

    // Ordinary values remain completely untouched
    expect(sanitizeCsvCell("U63241UP2023PTC100000")).toBe("U63241UP2023PTC100000");
    expect(sanitizeCsvCell("14200000")).toBe("14200000");
    expect(sanitizeCsvCell("")).toBe("");
  });

  it("does not mutate input records or arrays", () => {
    const sample = dataset.slice(0, 5).map((r) => Object.freeze({ ...r }));
    const frozenArray = Object.freeze([...sample]);
    expect(() => serializeCompaniesToCsv(frozenArray)).not.toThrow();
  });

  it("builds predictable UTC-dated export filenames", () => {
    const fixedDate = new Date("2026-12-31T10:00:00Z");
    expect(buildExportFilename(false, fixedDate)).toBe(
      "filesure-companies-all-2026-12-31.csv",
    );
    expect(buildExportFilename(true, fixedDate)).toBe(
      "filesure-companies-filtered-2026-12-31.csv",
    );
  });
});
