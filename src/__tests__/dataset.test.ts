import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import generatedData from "../data/companies.generated.json";
import {
  formatIncorporatedDate,
  formatInrCompact,
  formatInrExact,
} from "../lib/format";
import {
  COMPANY_STATES,
  COMPANY_STATUSES,
  type CompanyRecord,
} from "../types/company";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..", "..");
const CSV_PATH = path.join(ROOT_DIR, "companies.csv");

const CIN_REGEX = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;

function parseCsvIndependent(csvText: string): string[][] {
  const normalized = csvText.charCodeAt(0) === 0xfeff ? csvText.slice(1) : csvText;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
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
      row.push(field);
      field = "";
    } else if (ch === "\r") {
      if (normalized[i + 1] === "\n") {
        i++;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

describe("Dataset foundation and parity with companies.csv", () => {
  const rawCsv = fs.readFileSync(CSV_PATH, "utf8");
  const csvRows = parseCsvIndependent(rawCsv);
  const csvHeader = csvRows[0] ?? [];
  const csvDataRows = csvRows.slice(1);
  const records = generatedData as CompanyRecord[];

  it("matches the exact 7-column CSV header and 600-record count", () => {
    expect(csvHeader).toEqual([
      "company_number",
      "name",
      "old_name",
      "state",
      "incorporated",
      "status",
      "paid_up_capital_inr",
    ]);
    expect(csvDataRows).toHaveLength(600);
    expect(records).toHaveLength(600);
  });

  it("preserves every CSV record field-for-field in generated JSON", () => {
    csvDataRows.forEach((row, index) => {
      expect(row).toHaveLength(7);
      const record = records[index];
      expect(record).toBeDefined();
      expect(record!.company_number).toBe(row[0]);
      expect(record!.name).toBe(row[1]);
      expect(record!.old_name).toBe(row[2]);
      expect(record!.state).toBe(row[3]);
      expect(record!.incorporated).toBe(row[4]);
      expect(record!.status).toBe(row[5]);
      expect(record!.paid_up_capital_inr).toBe(Number(row[6]));
      expect(Number.isSafeInteger(record!.paid_up_capital_inr)).toBe(true);
      expect(record!.paid_up_capital_inr).toBeGreaterThan(0);
    });
  });

  it("verifies 600 unique valid CIN company_numbers and 0 complete row duplicates", () => {
    const companyNumbers = new Set(records.map((r) => r.company_number));
    expect(companyNumbers.size).toBe(600);

    for (const record of records) {
      expect(typeof record.company_number).toBe("string");
      expect(record.company_number).toMatch(CIN_REGEX);
    }

    const serializedRows = new Set(csvDataRows.map((row) => JSON.stringify(row)));
    expect(serializedRows.size).toBe(600);
  });

  it("verifies 424 unique current names and preserves all 132 duplicate-name groups (308 records)", () => {
    const nameCounts = new Map<string, number>();
    for (const record of records) {
      expect(record.name.trim().length).toBeGreaterThan(0);
      nameCounts.set(record.name, (nameCounts.get(record.name) ?? 0) + 1);
    }

    expect(nameCounts.size).toBe(424);

    const duplicateGroups = [...nameCounts.entries()].filter(([, count]) => count > 1);
    expect(duplicateGroups).toHaveLength(132);

    const duplicateRecordTotal = duplicateGroups.reduce((sum, [, count]) => sum + count, 0);
    expect(duplicateRecordTotal).toBe(308);

    const devgiriGroup = records.filter(
      (r) => r.name === "Devgiri Chemicals Private Limited",
    );
    expect(devgiriGroup).toHaveLength(5);
    expect(new Set(devgiriGroup.map((r) => r.company_number)).size).toBe(5);
  });

  it("verifies 90 non-empty old_name records and 510 empty string old_name records", () => {
    const nonEmptyOldNames = records.filter((r) => r.old_name !== "");
    const emptyOldNames = records.filter((r) => r.old_name === "");
    expect(nonEmptyOldNames).toHaveLength(90);
    expect(emptyOldNames).toHaveLength(510);
  });

  it("verifies 10 distinct states and 4 distinct statuses matching domain constants", () => {
    const states = new Set(records.map((r) => r.state));
    const statuses = new Set(records.map((r) => r.status));

    expect(states.size).toBe(10);
    expect([...states].sort()).toEqual([...COMPANY_STATES].sort());

    expect(statuses.size).toBe(4);
    expect([...statuses].sort()).toEqual([...COMPANY_STATUSES].sort());
  });
});

describe("INR and date formatting helpers", () => {
  it("formats exact INR values using Indian numbering without losing precision", () => {
    expect(formatInrExact(46700000)).toBe("₹4,67,00,000");
    expect(formatInrExact(200000)).toBe("₹2,00,000");
    expect(formatInrExact(50000)).toBe("₹50,000");
  });

  it("formats compact INR values in Lakhs and Crores", () => {
    expect(formatInrCompact(46700000)).toBe("₹4.67 Cr");
    expect(formatInrCompact(4000000)).toBe("₹40 L");
    expect(formatInrCompact(200000)).toBe("₹2 L");
    expect(formatInrCompact(50000)).toBe("₹50,000");
  });

  it("formats ISO incorporation dates cleanly in UTC", () => {
    expect(formatIncorporatedDate("1992-08-08")).toBe("08 Aug 1992");
    expect(formatIncorporatedDate("2023-01-05")).toBe("05 Jan 2023");
    expect(() => formatIncorporatedDate("2023-02-29")).toThrow(RangeError);
  });
});
