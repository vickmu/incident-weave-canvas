import { describe, expect, it } from "vitest";
import { codeDiff } from "@/lib/code-diff";

describe("PR code changes", () => {
  it("distinguishes added and removed Java lines with original and new line numbers", () => {
    expect(
      codeDiff(
        "class Retry {\n  attempts = 5;\n}",
        "class Retry {\n  attempts = 3;\n  key = auth.id();\n}",
      ),
    ).toEqual([
      { kind: "context", text: "class Retry {", before: 1, after: 1 },
      { kind: "removed", text: "  attempts = 5;", before: 2 },
      { kind: "added", text: "  attempts = 3;", after: 2 },
      { kind: "added", text: "  key = auth.id();", after: 3 },
      { kind: "context", text: "}", before: 3, after: 4 },
    ]);
  });
  it("recomputes changes after editing rather than displaying stale additions", () => {
    expect(codeDiff("attempts = 5;", "attempts = 5;")).toEqual([
      { kind: "context", text: "attempts = 5;", before: 1, after: 1 },
    ]);
    expect(codeDiff("", "key = auth.id();")).toEqual([
      { kind: "added", text: "key = auth.id();", after: 1 },
    ]);
  });
});
