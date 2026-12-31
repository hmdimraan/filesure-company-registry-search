import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const CSV_PATH = path.join(ROOT_DIR, "companies.csv");
const OUTPUT_PATH = path.join(ROOT_DIR, "src", "data", "companies.generated.json");

const EXPECTED_HEADER = [
  "company_number",
  "name",
  "old_name",
  "state",
  "incorporated",
  "status",
  "paid_up_capital_inr",
];

const EXPECTED_RECORD_COUNT = 600;
const CIN_REGEX = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const ALLOWED_STATUSES = new Set([
  "Active",
  "Amalgamated",
  "Strike Off",
  "Under Liquidation",
]);

const ALLOWED_STATES = new Set([
  "Delhi",
  "Gujarat",
  "Karnataka",
  "Kerala",
  "Maharashtra",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "West Bengal",
]);

/**
 * Parses RFC 4180 CSV text into rows of string fields.
 * Fails loudly on unclosed quotes.
 */
function parseCsv(csvText) {
  const normalized = csvText.charCodeAt(0) === 0xfeff ? csvText.slice(1) : csvText;
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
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

  if (inQuotes) {
    throw new Error("CSV parse error: unclosed quoted field detected.");
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function isValidIsoCalendarDate(value) {
  if (!ISO_DATE_REGEX.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function main() {
  if (!fs.existsSync(CSV_PATH)) {
    throw new Error(`Source CSV not found at ${CSV_PATH}`);
  }

  const rawCsv = fs.readFileSync(CSV_PATH, "utf8");
  const rows = parseCsv(rawCsv);

  if (rows.length === 0) {
    throw new Error("companies.csv is empty.");
  }

  const header = rows[0];
  if (
    header.length !== EXPECTED_HEADER.length ||
    EXPECTED_HEADER.some((col, idx) => header[idx] !== col)
  ) {
    throw new Error(
      `Invalid CSV header. Expected [${EXPECTED_HEADER.join(", ")}], got [${header.join(", ")}].`,
    );
  }

  const dataRows = rows.slice(1);
  if (dataRows.length !== EXPECTED_RECORD_COUNT) {
    throw new Error(
      `Expected ${EXPECTED_RECORD_COUNT} company records, found ${dataRows.length}.`,
    );
  }

  const seenCompanyNumbers = new Map();
  const seenFullRows = new Map();
  const nameCounts = new Map();
  const records = [];

  for (let i = 0; i < dataRows.length; i++) {
    const csvRowNumber = i + 2;
    const row = dataRows[i];

    if (row.length !== EXPECTED_HEADER.length) {
      throw new Error(
        `Row ${csvRowNumber}: expected ${EXPECTED_HEADER.length} columns, got ${row.length}.`,
      );
    }

    const [
      companyNumber,
      name,
      oldName,
      state,
      incorporated,
      status,
      paidUpCapitalRaw,
    ] = row;

    if (!companyNumber || companyNumber.trim() === "") {
      throw new Error(`Row ${csvRowNumber}: missing mandatory field "company_number".`);
    }
    if (!CIN_REGEX.test(companyNumber)) {
      throw new Error(
        `Row ${csvRowNumber}: invalid company_number "${companyNumber}" (does not match CIN pattern).`,
      );
    }
    if (seenCompanyNumbers.has(companyNumber)) {
      throw new Error(
        `Row ${csvRowNumber}: duplicate company_number "${companyNumber}" (first seen at row ${seenCompanyNumbers.get(companyNumber)}).`,
      );
    }
    seenCompanyNumbers.set(companyNumber, csvRowNumber);

    if (!name || name.trim() === "") {
      throw new Error(`Row ${csvRowNumber}: missing mandatory field "name".`);
    }

    if (!state || !ALLOWED_STATES.has(state)) {
      throw new Error(
        `Row ${csvRowNumber}: invalid or unsupported state "${state}".`,
      );
    }

    if (!incorporated || !isValidIsoCalendarDate(incorporated)) {
      throw new Error(
        `Row ${csvRowNumber}: invalid ISO date "${incorporated}" in "incorporated".`,
      );
    }

    if (!status || !ALLOWED_STATUSES.has(status)) {
      throw new Error(
        `Row ${csvRowNumber}: invalid status "${status}".`,
      );
    }

    if (!paidUpCapitalRaw || !/^\d+$/.test(paidUpCapitalRaw)) {
      throw new Error(
        `Row ${csvRowNumber}: invalid paid_up_capital_inr "${paidUpCapitalRaw}".`,
      );
    }
    const paidUpCapitalInr = Number(paidUpCapitalRaw);
    if (!Number.isSafeInteger(paidUpCapitalInr) || paidUpCapitalInr <= 0) {
      throw new Error(
        `Row ${csvRowNumber}: paid_up_capital_inr "${paidUpCapitalRaw}" must be a positive safe integer.`,
      );
    }

    const rowSignature = JSON.stringify(row);
    if (seenFullRows.has(rowSignature)) {
      throw new Error(
        `Row ${csvRowNumber}: complete duplicate row detected (first seen at row ${seenFullRows.get(rowSignature)}).`,
      );
    }
    seenFullRows.set(rowSignature, csvRowNumber);

    nameCounts.set(name, (nameCounts.get(name) || 0) + 1);

    records.push({
      company_number: companyNumber,
      name,
      old_name: oldName,
      state,
      incorporated,
      status,
      paid_up_capital_inr: paidUpCapitalInr,
    });
  }

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  const serialized = `${JSON.stringify(records, null, 2)}\n`;
  fs.writeFileSync(OUTPUT_PATH, serialized, "utf8");

  const nonEmptyOldNames = records.filter((r) => r.old_name !== "").length;
  const duplicateNameGroups = [...nameCounts.values()].filter((c) => c > 1).length;

  console.log(
    `[prepare-data] Validated ${records.length} records (${seenCompanyNumbers.size} unique CINs, ${nameCounts.size} unique names, ${duplicateNameGroups} duplicate-name groups, ${nonEmptyOldNames} old_name entries) -> ${path.relative(ROOT_DIR, OUTPUT_PATH)}`,
  );
}

main();
