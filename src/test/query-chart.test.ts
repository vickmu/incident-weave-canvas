import { describe, expect, it } from "vitest";
import { chartableColumns, chartSeries, parseCell } from "@/lib/query-chart";

describe("query result diagrams", () => {
  it("parses grouped numbers", () => {
    expect(parseCell("1 284")).toBe(1284);
    expect(parseCell("Zalando DE")).toBeNull();
  });
  it("offers only numeric columns and labels bars by the first column", () => {
    const cols = ["merchant", "failed", "region"];
    const rows = [["Zalando DE", "1 284", "EU"], ["Fnac FR", "611", "EU"]];
    expect(chartableColumns(cols, rows)).toEqual(["failed"]);
    expect(chartSeries(cols, rows, "failed").map((b) => [b.label, b.value])).toEqual([["Zalando DE", 1284], ["Fnac FR", 611]]);
  });
});
