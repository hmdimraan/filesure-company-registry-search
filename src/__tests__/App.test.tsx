import "@testing-library/jest-dom/vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import * as csvModule from "../lib/csv";

function getDesktopFilterScope() {
  const aside = screen.getByLabelText("Registry filters");
  return within(aside);
}

async function pasteAndSubmitQuery(
  user: ReturnType<typeof userEvent.setup>,
  input: HTMLElement,
  query: string,
) {
  await user.clear(input);
  await user.click(input);
  await user.paste(query);
  await user.keyboard("{Enter}");
}

describe("FileSure Company Search UI integration", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("loads all 600 records on initial render with 25-row pagination", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: /Indian Company Registry Search/i }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("results-summary")).toHaveTextContent(
      "Showing 1–25 of 600 companies",
    );
    expect(
      screen.getByRole("button", { name: /Export 600 registry records to CSV/i }),
    ).toBeEnabled();

    const rows = screen.getAllByRole("row");
    // 1 header row + 25 data rows
    expect(rows).toHaveLength(26);
  });

  it("searches by current company name and preserves duplicate-name entities", async () => {
    const user = userEvent.setup();
    render(<App />);

    const searchInput = screen.getByRole("searchbox", {
      name: /Search by current company name/i,
    });
    await pasteAndSubmitQuery(
      user,
      searchInput,
      "Quillon Agro India Private Limited",
    );

    const table = screen.getByRole("table");
    expect(
      within(table).getAllByText("Quillon Agro India Private Limited"),
    ).toHaveLength(2);
    expect(
      within(table).getByText("U91543WB1991PTC100411"),
    ).toBeInTheDocument();
  });

  it("searches by previous company name and explicitly identifies historical match", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: /Everline Foods Pvt Ltd/i }),
    );

    const table = screen.getByRole("table");
    expect(
      within(table).getByText("Quillon Agro India Private Limited"),
    ).toBeInTheDocument();
    expect(
      within(table).getByText("Everline Foods Pvt Ltd"),
    ).toBeInTheDocument();
    expect(within(table).getByText(/Exact Former Name/i)).toBeInTheDocument();
  });

  it("searches by exact CIN and useful CIN fragment", async () => {
    const user = userEvent.setup();
    render(<App />);

    const searchInput = screen.getByRole("searchbox", {
      name: /Search by current company name/i,
    });
    await pasteAndSubmitQuery(user, searchInput, "U63241UP2023PTC100000");

    const table = screen.getByRole("table");
    expect(within(table).getByText("U63241UP2023PTC100000")).toBeInTheDocument();
    expect(within(table).getByText("Exact CIN")).toBeInTheDocument();

    await pasteAndSubmitQuery(user, searchInput, "100685");

    expect(
      within(screen.getByRole("table")).getByText("U16488TG1997PTC100685"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("table")).getByText("CIN Fragment"),
    ).toBeInTheDocument();
  });

  it("tolerates misspelled queries such as Vasundhra Chemicls", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: /Vasundhra Chemicls/i }),
    );

    const table = screen.getByRole("table");
    expect(
      within(table).getAllByText("Vasundhra Chemicals Private Limited"),
    ).toHaveLength(5);
    expect(
      within(table).getAllByText("Typo-Tolerant Match").length,
    ).toBeGreaterThan(0);
  });

  it("preserves all five Devgiri Chemicals Private Limited entities and distinguishable details", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: /Devgiri Chemicals/i }),
    );

    const table = screen.getByRole("table");
    expect(
      within(table).getAllByText("Devgiri Chemicals Private Limited"),
    ).toHaveLength(5);

    const expectedCins = [
      "U53599GJ2003PTC105617",
      "U52469TN2007PTC116303",
      "U97758MH2006PTC122331",
      "U99128UP1986PTC150553",
      "U82121TN2018PTC174117",
    ];
    for (const cin of expectedCins) {
      expect(within(table).getByText(cin)).toBeInTheDocument();
    }
  });

  it("distinguishes same-name, same-state, same-status collisions (Manthan Logistics Telangana Active)", async () => {
    const user = userEvent.setup();
    render(<App />);

    const searchInput = screen.getByRole("searchbox", {
      name: /Search by current company name/i,
    });
    await pasteAndSubmitQuery(user, searchInput, "Manthan Logistics");

    const filters = getDesktopFilterScope();
    await user.click(filters.getByLabelText(/^Telangana/i));
    await user.click(filters.getByLabelText(/^Active/i));

    const table = screen.getByRole("table");
    expect(within(table).getByText("U16488TG1997PTC100685")).toBeInTheDocument();
    expect(within(table).getByText("23 Oct 1997")).toBeInTheDocument();
    expect(within(table).getByText("U98736TG2000PTC157129")).toBeInTheDocument();
    expect(within(table).getByText("05 Dec 2000")).toBeInTheDocument();
  });

  it("supports state-only, status-only, combined filters, chip removal, and clear filters", async () => {
    const user = userEvent.setup();
    render(<App />);

    const filters = getDesktopFilterScope();
    await user.click(filters.getByLabelText(/^Delhi/i));
    expect(screen.getByTestId("results-summary")).toHaveTextContent(
      "Showing 1–25 of 70 companies",
    );

    await user.click(filters.getByLabelText(/^Active/i));
    const activeChipRemove = screen.getByRole("button", {
      name: /Remove status filter Active/i,
    });
    expect(activeChipRemove).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Remove state filter Delhi/i }),
    ).toBeInTheDocument();

    await user.click(activeChipRemove);
    expect(screen.getByTestId("results-summary")).toHaveTextContent(
      "Showing 1–25 of 70 companies",
    );

    await user.click(
      within(screen.getByLabelText("Active search and filters")).getByRole(
        "button",
        { name: /Clear filters/i },
      ),
    );
    expect(screen.getByTestId("results-summary")).toHaveTextContent(
      "Showing 1–25 of 600 companies",
    );
  });

  it("supports sorting, pagination, and page-size selection", async () => {
    const user = userEvent.setup();
    render(<App />);

    const sortSelect = screen.getByLabelText(/Sort/i);
    await user.selectOptions(sortSelect, "capital_desc");
    const firstRow = screen.getAllByRole("row")[1]!;
    expect(within(firstRow).getByText("₹4.99 Cr")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Next page/i }));
    expect(screen.getByTestId("results-summary")).toHaveTextContent(
      "Showing 26–50 of 600 companies",
    );

    const rowsSelect = screen.getByLabelText(/Rows:/i);
    await user.selectOptions(rowsSelect, "50");
    expect(screen.getByTestId("results-summary")).toHaveTextContent(
      "Showing 1–50 of 600 companies",
    );
  });

  it("shows helpful empty-search guidance, zero-result suggestions, and filter-conflict recovery", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText(/Dataset Overview:/i)).toBeInTheDocument();
    expect(screen.getByText(/Supports typo tolerance/i)).toBeInTheDocument();

    const searchInput = screen.getByRole("searchbox", {
      name: /Search by current company name/i,
    });
    await pasteAndSubmitQuery(user, searchInput, "Bluepeak Pharmaceuticals");
    expect(screen.getByText(/No matching companies found/i)).toBeInTheDocument();
    expect(screen.getByText(/Did you mean/i)).toBeInTheDocument();

    // Filter conflict explanation + recovery
    await pasteAndSubmitQuery(user, searchInput, "Devgiri Chemicals");
    const filters = getDesktopFilterScope();
    await user.click(filters.getByLabelText(/^Kerala/i));

    expect(screen.getByText(/Your active filters hid/i)).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /Clear filters \(6 available\)/i }),
    );
    expect(screen.getByTestId("results-summary")).toHaveTextContent(
      "Showing 1–6 of 6 companies",
    );
  });

  it("restores state from URL and synchronizes browser Back/Forward navigation", async () => {
    window.history.replaceState(
      null,
      "",
      "/?q=Devgiri+Chemicals&state=Maharashtra&sort=capital_desc",
    );
    render(<App />);

    expect(screen.getByTestId("results-summary")).toHaveTextContent(
      "Showing 1–1 of 1 company",
    );
    expect(screen.getByText("U97758MH2006PTC122331")).toBeInTheDocument();

    act(() => {
      window.history.replaceState(null, "", "/");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    await waitFor(() => {
      expect(screen.getByTestId("results-summary")).toHaveTextContent(
        "Showing 1–25 of 600 companies",
      );
    });
  });

  it("exports filtered CSV records accurately and disables export on zero results", async () => {
    const user = userEvent.setup();
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;

    URL.createObjectURL = vi.fn(() => "blob:filesure-test");
    URL.revokeObjectURL = vi.fn();
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    const downloadSpy = vi.spyOn(csvModule, "downloadCompaniesCsv");

    try {
      render(<App />);

      const searchInput = screen.getByRole("searchbox", {
        name: /Search by current company name/i,
      });
      await pasteAndSubmitQuery(
        user,
        searchInput,
        "Devgiri Chemicals Private Limited",
      );

      const exportBtn = screen.getByRole("button", {
        name: /Export 6 filtered records to CSV/i,
      });
      await user.click(exportBtn);

      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(downloadSpy).toHaveBeenCalledTimes(1);
      expect(downloadSpy.mock.calls[0]?.[0]).toHaveLength(6);
      expect(screen.getByText("Exported (6)")).toBeInTheDocument();
      const csvText = downloadSpy.mock.results[0]?.value as string;
      const lines = csvText.replace(/^\uFEFF/, "").trimEnd().split("\r\n");
      expect(lines[0]).toBe(
        "company_number,name,old_name,state,incorporated,status,paid_up_capital_inr",
      );
      expect(lines).toHaveLength(7);

      // Zero results disables export and clears any stale "Exported" label
      await pasteAndSubmitQuery(user, searchInput, "zzzzqqqqxxxx");
      const disabledBtn = screen.getByRole("button", {
        name: /Export CSV unavailable/i,
      });
      expect(disabledBtn).toBeDisabled();
      expect(disabledBtn).toHaveTextContent("Export CSV (0)");
      expect(screen.queryByText(/Exported/i)).not.toBeInTheDocument();
    } finally {
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });

  it("copies CIN with visible and accessible confirmation", async () => {
    const user = userEvent.setup();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(navigator.clipboard, "writeText").mockImplementation(writeTextMock);

    render(<App />);

    const copyButton = screen.getAllByRole("button", {
      name: /Copy CIN /i,
    })[0]!;
    await user.click(copyButton);

    expect(writeTextMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Copied")).toBeInTheDocument();
  });

  it("handles long queries safely and supports keyboard shortcuts (/ and Escape)", async () => {
    const user = userEvent.setup();
    render(<App />);

    const searchInput = screen.getByRole("searchbox", {
      name: /Search by current company name/i,
    });

    // '/' focuses search when focus is on body
    fireEvent.keyDown(window, { key: "/" });
    expect(searchInput).toHaveFocus();

    // Long query (320 chars, clamped safely by maxLength=256)
    const longText = "Devgiri ".repeat(40);
    await pasteAndSubmitQuery(user, searchInput, longText);
    expect((searchInput as HTMLInputElement).value.length).toBeLessThanOrEqual(
      256,
    );

    // Escape clears query when input has value
    await user.keyboard("{Escape}");
    expect((searchInput as HTMLInputElement).value).toBe("");
    expect(screen.getByTestId("results-summary")).toHaveTextContent(
      "Showing 1–25 of 600 companies",
    );
  });

  it("manages mobile filter drawer open, focus, Escape close, and filter application", async () => {
    const user = userEvent.setup();
    render(<App />);

    const trigger = screen.getByRole("button", { name: /^Filters/i });
    await user.click(trigger);

    const dialog = screen.getByRole("dialog", {
      name: /Filter registry companies/i,
    });
    expect(dialog).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: /Close filters drawer/i }),
    ).toHaveFocus();

    await user.click(within(dialog).getByLabelText(/^Delhi/i));
    expect(
      within(dialog).getByRole("button", { name: /Show 70 results/i }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: /Filter registry companies/i }),
    ).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(screen.getByTestId("results-summary")).toHaveTextContent(
      "Showing 1–25 of 70 companies",
    );
  });
});
