import { describe, expect, it } from "vitest";
import { initialCards, newCard } from "@/lib/triage-data";
import { hypothesisCandidates, toggleHypothesisAttachment } from "@/lib/hypothesis-attachments";
import { canvasPostmortem } from "@/lib/postmortem";

describe("Hypothesis attachments", () => {
  it("offers only tokens and correlation IDs from the provided canvas", () => {
    expect(hypothesisCandidates(initialCards).map((card) => card.id)).toEqual(["c3", "c5"]);
    expect(hypothesisCandidates(initialCards, "EC-7XK29481LM203").map((card) => card.id)).toEqual([
      "c3",
    ]);
    expect(hypothesisCandidates(initialCards, "9f3a1c").map((card) => card.id)).toEqual(["c5"]);
    expect(hypothesisCandidates([])).toEqual([]);
  });
  it("attaches once and detaches without removing other evidence", () => {
    const token = hypothesisCandidates(initialCards)[0];
    if (!token) throw new Error("Missing token");
    expect(toggleHypothesisAttachment(["c5"], token, true)).toEqual(["c5", "c3"]);
    expect(toggleHypothesisAttachment(["c5", "c3"], token, true)).toEqual(["c5", "c3"]);
    expect(toggleHypothesisAttachment(["c5", "c3"], token, false)).toEqual(["c5"]);
    expect(toggleHypothesisAttachment(["c5"], newCard("note", 0, 0), true)).toEqual(["c5"]);
  });
  it("exports the full token and correlation IDs with the hypothesis", () => {
    const hypothesis = newCard("hypothesis", 0, 0);
    if (hypothesis.kind !== "hypothesis") throw new Error("Missing hypothesis");
    const report = canvasPostmortem(
      {
        id: "test",
        name: "Test",
        cards: [
          ...initialCards.filter((card) => card.kind !== "hypothesis"),
          { ...hypothesis, sourceIds: ["c3", "c5"] },
        ],
        links: [],
      },
      [],
    );
    expect(report).toContain("Attachments: EC-7XK29481LM203, 9f3a1c");
  });
});
