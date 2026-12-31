import { describe, expect, it } from "vitest";
import generatedData from "../data/companies.generated.json";
import {
  computeFacetCounts,
  createCompanySearchIndex,
  executeCompanySearch,
  filterSearchResults,
  getQuerySuggestions,
  searchCompanies,
  sortSearchResults,
} from "../lib/search";
import {
  COMPANY_STATES,
  COMPANY_STATUSES,
  type CompanyRecord,
} from "../types/company";

const records = generatedData as CompanyRecord[];
const index = createCompanySearchIndex(records);

describe("Search engine over the full 600-record dataset", () => {
  it("indexes all 600 records strictly by company_number without deduplication", () => {
    expect(index.size).toBe(600);
    expect(index.byCompanyNumber.size).toBe(600);
  });

  it("returns every record sharing a current name across all 424 unique names", () => {
    const expectedByName = new Map<string, string[]>();
    for (const record of records) {
      const list = expectedByName.get(record.name) ?? [];
      list.push(record.company_number);
      expectedByName.set(record.name, list);
    }
    expect(expectedByName.size).toBe(424);

    let totalReturnedForExactNames = 0;
    for (const [companyName, expectedCins] of expectedByName.entries()) {
      const results = searchCompanies(index, companyName);
      const exactNameResults = results.filter(
        (r) => r.matchSource === "name" && r.record.name === companyName,
      );
      expect(exactNameResults.map((r) => r.record.company_number).sort()).toEqual(
        [...expectedCins].sort(),
      );
      totalReturnedForExactNames += exactNameResults.length;
    }
    expect(totalReturnedForExactNames).toBe(600);
  });

  it("supports case-insensitive and extra-whitespace-tolerant searches", () => {
    const canonical = searchCompanies(index, "Devgiri Chemicals Private Limited");
    const messy = searchCompanies(
      index,
      "   dEvGiRi   cHeMiCaLs   pRiVaTe   lImItEd   ",
    );
    expect(messy.map((r) => r.record.company_number)).toEqual(
      canonical.map((r) => r.record.company_number),
    );
  });

  it("treats Pvt Ltd and Private Limited as equivalent without altering display data", () => {
    const full = searchCompanies(index, "Devgiri Chemicals Private Limited");
    const abbr = searchCompanies(index, "Devgiri Chemicals Pvt Ltd");
    const dotted = searchCompanies(index, "Devgiri Chemicals Pvt. Ltd.");

    expect(abbr).toHaveLength(6);
    expect(dotted).toHaveLength(6);
    expect(abbr.map((r) => r.record.company_number).sort()).toEqual(
      full.map((r) => r.record.company_number).sort(),
    );
    const currentFive = abbr.filter((r) => r.matchSource === "name");
    expect(currentFive).toHaveLength(5);
    expect(currentFive[0]!.record.name).toBe("Devgiri Chemicals Private Limited");

    // Also matches old_name containing "Pvt Ltd" when user searches "Private Limited"
    const oldAsFull = searchCompanies(index, "Everline Foods Private Limited");
    expect(
      oldAsFull.some(
        (r) =>
          r.record.company_number === "U91543WB1991PTC100411" &&
          r.matchSource === "old_name",
      ),
    ).toBe(true);
  });

  it("matches (India) and India equivalently across all 7 dataset pairs without merging records", () => {
    const pairs = [
      ["Indrayani Packaging (India) Private Limited", "Indrayani Packaging India Private Limited"],
      ["Jaldhara Infra (India) Private Limited", "Jaldhara Infra India Private Limited"],
      ["Aarohan Infra (India) Private Limited", "Aarohan Infra India Private Limited"],
      ["Orchidale Steels (India) Private Limited", "Orchidale Steels India Private Limited"],
      ["Everline Textiles (India) Private Limited", "Everline Textiles India Private Limited"],
      ["Yashodeep Healthcare (India) Private Limited", "Yashodeep Healthcare India Private Limited"],
      ["Udayan Agro (India) Limited", "Udayan Agro India Limited"],
    ] as const;

    for (const [withParens, withoutParens] of pairs) {
      const resA = searchCompanies(index, withParens);
      const resB = searchCompanies(index, withoutParens);

      const expectedCount = records.filter(
        (r) => r.name === withParens || r.name === withoutParens,
      ).length;

      expect(resA.filter((r) => r.matchSource === "name")).toHaveLength(expectedCount);
      expect(resB.filter((r) => r.matchSource === "name")).toHaveLength(expectedCount);
      // Verbatim punctuation variant ranks first while preserving all distinct records
      expect(resA[0]!.record.name).toBe(withParens);
      expect(resB[0]!.record.name).toBe(withoutParens);
    }
  });

  it("finds every one of the 90 previous-name records and surfaces old_name metadata", () => {
    const oldNameRecords = records.filter((r) => r.old_name !== "");
    expect(oldNameRecords).toHaveLength(90);

    for (const rec of oldNameRecords) {
      const results = searchCompanies(index, rec.old_name);
      const found = results.find(
        (r) => r.record.company_number === rec.company_number,
      );
      expect(found).toBeDefined();
      expect(found!.matchSource).toBe("old_name");
      expect(found!.matchedFieldValue).toBe(rec.old_name);
    }
  });

  it("ranks current-name matches strictly above old_name matches across all 30 collision records", () => {
    const currentNamesSet = new Set(records.map((r) => r.name.toLowerCase()));
    const collidingOldRecords = records.filter(
      (r) =>
        r.old_name !== "" &&
        currentNamesSet.has(r.old_name.toLowerCase()) &&
        r.old_name.toLowerCase() !== r.name.toLowerCase(),
    );

    expect(collidingOldRecords).toHaveLength(30);

    for (const oldHolder of collidingOldRecords) {
      const results = searchCompanies(index, oldHolder.old_name);
      const currentNameMatches = results.filter(
        (r) =>
          r.matchSource === "name" &&
          r.record.name.toLowerCase() === oldHolder.old_name.toLowerCase(),
      );
      const oldNameMatch = results.find(
        (r) => r.record.company_number === oldHolder.company_number,
      );

      expect(currentNameMatches.length).toBeGreaterThan(0);
      expect(oldNameMatch).toBeDefined();
      expect(oldNameMatch!.matchSource).toBe("old_name");

      const lowestCurrentScore = Math.min(...currentNameMatches.map((m) => m.score));
      expect(lowestCurrentScore).toBeGreaterThan(oldNameMatch!.score);
    }
  });

  it("supports exact CIN, CIN prefix, fragment, and bounded CIN typo searches", () => {
    const exact = searchCompanies(index, "U63241UP2023PTC100000");
    expect(exact).toHaveLength(1);
    expect(exact[0]!.matchSource).toBe("company_number");
    expect(exact[0]!.score).toBe(1000);

    const prefix = searchCompanies(index, "U63241UP");
    expect(prefix.some((r) => r.record.company_number === "U63241UP2023PTC100000")).toBe(
      true,
    );

    const fragment = searchCompanies(index, "100685");
    expect(fragment).toHaveLength(1);
    expect(fragment[0]!.record.company_number).toBe("U16488TG1997PTC100685");

    const typoCin = searchCompanies(index, "U63241UP2023PTC100001");
    expect(
      typoCin.some(
        (r) =>
          r.record.company_number === "U63241UP2023PTC100000" &&
          r.matchSource === "company_number" &&
          r.matchType === "fuzzy",
      ),
    ).toBe(true);

    // Arbitrary short numeric query must not match all CINs
    expect(searchCompanies(index, "10")).toHaveLength(0);
  });

  it("tolerates misspellings including Vasundhra Chemicls and transpositions", () => {
    const misspelled = searchCompanies(index, "Vasundhra Chemicls");
    const vasundhraChemRecords = misspelled.filter(
      (r) => r.record.name === "Vasundhra Chemicals Private Limited",
    );
    expect(vasundhraChemRecords).toHaveLength(5);
    expect(vasundhraChemRecords[0]!.matchType).toBe("fuzzy");

    const transposed = searchCompanies(index, "Manthan Logistcis");
    expect(
      transposed.filter((r) => r.record.name === "Manthan Logistics Private Limited"),
    ).toHaveLength(5);
  });

  it("preserves all 5 distinct Devgiri Chemicals Private Limited entities", () => {
    const results = searchCompanies(index, "Devgiri Chemicals Private Limited");
    const exactCurrent = results.filter((r) => r.matchSource === "name");
    expect(exactCurrent).toHaveLength(5);
    expect(new Set(exactCurrent.map((r) => r.record.company_number)).size).toBe(5);
    expect(exactCurrent.every((r) => r.duplicateNameCount === 5)).toBe(true);

    // Also surfaces the 1 historical old_name ("Devgiri Chemicals Limited") ranked strictly below
    const oldMatch = results.find((r) => r.matchSource === "old_name");
    expect(oldMatch?.record.company_number).toBe("U79601GJ1996PLC163431");
    expect(exactCurrent[4]!.score).toBeGreaterThan(oldMatch!.score);
  });

  it("preserves all 8 same-name, same-state, same-status collision pairs including Manthan Logistics in Telangana (Active)", () => {
    const manthanTelanganaActive = executeCompanySearch(index, {
      query: "Manthan Logistics",
      states: ["Telangana"],
      statuses: ["Active"],
      sort: "relevance",
    });

    const exactManthan = manthanTelanganaActive.results.filter(
      (r) => r.record.name === "Manthan Logistics Private Limited",
    );
    expect(exactManthan).toHaveLength(2);
    expect(exactManthan.map((r) => r.record.company_number).sort()).toEqual([
      "U16488TG1997PTC100685",
      "U98736TG2000PTC157129",
    ]);

    // Exhaustive verification of all (name, state, status) collision groups in dataset
    const groups = new Map<string, CompanyRecord[]>();
    for (const r of records) {
      const key = `${r.name}|${r.state}|${r.status}`;
      const list = groups.get(key) ?? [];
      list.push(r);
      groups.set(key, list);
    }
    const collisionGroups = [...groups.values()].filter((g) => g.length > 1);
    expect(collisionGroups).toHaveLength(8);

    for (const group of collisionGroups) {
      const sample = group[0]!;
      const response = executeCompanySearch(index, {
        query: sample.name,
        states: [sample.state],
        statuses: [sample.status],
        sort: "relevance",
      });
      const matching = response.results.filter((r) => r.record.name === sample.name);
      expect(matching).toHaveLength(group.length);
      expect(new Set(matching.map((m) => m.record.company_number)).size).toBe(
        group.length,
      );
    }
  });

  it("handles empty, short, excessively long, and special-character queries safely", () => {
    const empty = searchCompanies(index, "");
    expect(empty).toHaveLength(600);
    expect(empty.every((r) => r.matchSource === null && r.matchType === "none")).toBe(
      true,
    );

    const spaces = searchCompanies(index, "    ");
    expect(spaces).toHaveLength(600);

    // 1-char query only matches exact/start-of-first-word prefix, not broad fuzzy
    const singleChar = searchCompanies(index, "x");
    expect(singleChar).toHaveLength(0);

    const specialChars = searchCompanies(index, "!@#$%^&*()");
    expect(specialChars).toHaveLength(0);

    const hugeQuery = "Devgiri ".repeat(200);
    expect(() => searchCompanies(index, hugeQuery)).not.toThrow();
  });
});

describe("Filtering, facets, sorting, and zero-result diagnostics", () => {
  it("supports state-only, status-only, and combined multi-filters without mutating input", () => {
    const allResults = searchCompanies(index, "");
    const snapshot = allResults.map((r) => r.record.company_number);

    const delhiOnly = filterSearchResults(allResults, ["Delhi"], []);
    expect(delhiOnly).toHaveLength(70);

    const activeOnly = filterSearchResults(allResults, [], ["Active"]);
    expect(activeOnly).toHaveLength(339);

    const combined = filterSearchResults(
      allResults,
      ["Delhi", "Gujarat"],
      ["Active", "Strike Off"],
    );
    expect(
      combined.every(
        (r) =>
          (r.record.state === "Delhi" || r.record.state === "Gujarat") &&
          (r.record.status === "Active" || r.record.status === "Strike Off"),
      ),
    ).toBe(true);
    expect(allResults.map((r) => r.record.company_number)).toEqual(snapshot);
  });

  it("computes cross-filtered state and status facet counts accurately", () => {
    const allResults = searchCompanies(index, "");
    const unfilteredFacets = computeFacetCounts(allResults, [], []);

    const stateSum = COMPANY_STATES.reduce(
      (sum, s) => sum + unfilteredFacets.states[s],
      0,
    );
    const statusSum = COMPANY_STATUSES.reduce(
      (sum, st) => sum + unfilteredFacets.statuses[st],
      0,
    );
    expect(stateSum).toBe(600);
    expect(statusSum).toBe(600);

    // With state=Delhi selected: state facets still show all 10 states (cross-filtered),
    // while status facets reflect only Delhi's 70 records.
    const delhiFacets = computeFacetCounts(allResults, ["Delhi"], []);
    expect(delhiFacets.states.Gujarat).toBe(67);
    const delhiStatusSum = COMPANY_STATUSES.reduce(
      (sum, st) => sum + delhiFacets.statuses[st],
      0,
    );
    expect(delhiStatusSum).toBe(70);
  });

  it("sorts cleanly in every supported direction without mutating inputs", () => {
    const base = searchCompanies(index, "Devgiri Chemicals");
    const origOrder = base.map((r) => r.record.company_number);

    const byName = sortSearchResults(base, "name_asc", true);
    for (let i = 1; i < byName.length; i++) {
      expect(
        byName[i - 1]!.record.name.localeCompare(byName[i]!.record.name, "en"),
      ).toBeLessThanOrEqual(0);
    }

    const newest = sortSearchResults(base, "incorporated_desc", true);
    for (let i = 1; i < newest.length; i++) {
      expect(newest[i - 1]!.record.incorporated >= newest[i]!.record.incorporated).toBe(
        true,
      );
    }

    const oldest = sortSearchResults(base, "incorporated_asc", true);
    for (let i = 1; i < oldest.length; i++) {
      expect(oldest[i - 1]!.record.incorporated <= oldest[i]!.record.incorporated).toBe(
        true,
      );
    }

    const capDesc = sortSearchResults(base, "capital_desc", true);
    for (let i = 1; i < capDesc.length; i++) {
      expect(
        capDesc[i - 1]!.record.paid_up_capital_inr >=
          capDesc[i]!.record.paid_up_capital_inr,
      ).toBe(true);
    }

    const capAsc = sortSearchResults(base, "capital_asc", true);
    for (let i = 1; i < capAsc.length; i++) {
      expect(
        capAsc[i - 1]!.record.paid_up_capital_inr <=
          capAsc[i]!.record.paid_up_capital_inr,
      ).toBe(true);
    }

    expect(base.map((r) => r.record.company_number)).toEqual(origOrder);
  });

  it("provides accurate zero-result diagnostics and grounded suggestions", () => {
    // 1. Search matched before filters, eliminated by active filter (Devgiri Chemicals is not in Kerala)
    const filteredOut = executeCompanySearch(index, {
      query: "Devgiri Chemicals",
      states: ["Kerala"],
      statuses: [],
      sort: "relevance",
    });
    expect(filteredOut.totalCount).toBe(0);
    expect(filteredOut.unfilteredMatchCount).toBe(6);
    expect(filteredOut.diagnostic?.reason).toBe("filtered_out");
    expect(filteredOut.diagnostic?.availableStatesInUnfiltered).toEqual([
      "Gujarat",
      "Maharashtra",
      "Tamil Nadu",
      "Uttar Pradesh",
    ]);

    // 2. Misspelled / partial mismatch yields real dataset-grounded suggestions
    const misspelled = executeCompanySearch(index, {
      query: "Bluepeak Pharmaceuticals",
      states: [],
      statuses: [],
      sort: "relevance",
    });
    expect(misspelled.totalCount).toBe(0);
    expect(misspelled.diagnostic?.reason).toBe("misspelled_suggestion");
    expect(misspelled.diagnostic?.suggestions.length).toBeGreaterThan(0);
    const validNames = new Set(
      records.flatMap((r) => (r.old_name ? [r.name, r.old_name] : [r.name])),
    );
    for (const suggestion of misspelled.diagnostic!.suggestions) {
      expect(validNames.has(suggestion.label)).toBe(true);
    }

    // 3. Unrelated garbage or short query yields no_matches and empty suggestions
    const noMatch = executeCompanySearch(index, {
      query: "zzzzqqqqxxxx",
      states: [],
      statuses: [],
      sort: "relevance",
    });
    expect(noMatch.totalCount).toBe(0);
    expect(noMatch.diagnostic?.reason).toBe("no_matches");
    expect(noMatch.diagnostic?.suggestions).toEqual([]);
    expect(getQuerySuggestions(index, "xy")).toEqual([]);
  });
});
