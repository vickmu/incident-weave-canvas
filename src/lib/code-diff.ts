import { diffLines } from "diff";

export interface CodeDiffLine {
  kind: "added" | "removed" | "context";
  text: string;
  before?: number;
  after?: number;
}

export function codeDiff(before: string, after: string): CodeDiffLine[] {
  let oldLine = 1;
  let newLine = 1;
  return diffLines(before, after).flatMap((change) => {
    const lines = change.value.split("\n");
    if (lines.at(-1) === "") lines.pop();
    return lines.map((text): CodeDiffLine => {
      if (change.added) return { kind: "added", text, after: newLine++ };
      if (change.removed) return { kind: "removed", text, before: oldLine++ };
      return { kind: "context", text, before: oldLine++, after: newLine++ };
    });
  });
}
