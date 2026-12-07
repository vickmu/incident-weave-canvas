import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  WorkspaceProvider,
  useWorkspace,
  type ChatThread,
} from "@/components/triage/WorkspaceContext";
import { newCard, initialCanvases } from "@/lib/triage-data";
import { taskFromFinding, canvasPostmortem } from "@/lib/postmortem";

describe("Investigation follow-through", () => {
  it("turns a finding into an owned task with its source retained", () => {
    const note = newCard("note", 0, 0);
    const task = taskFromFinding(note);
    expect(task.sourceIds).toEqual([note.id]);
    expect(task.status).toBe("To do");
    expect(task.owner).toBe("");
    expect(task.text).toBe(`Follow up: ${note.title}`);
  });
  it.each(["Confirmed", "Ruled out"] as const)("retains the %s hypothesis state", (state) => {
    const { result } = renderHook(() => useWorkspace(), {
      wrapper: ({ children }) => <WorkspaceProvider>{children}</WorkspaceProvider>,
    });
    const card = newCard("hypothesis", 0, 0);
    act(() => result.current.setActiveCards((cards) => [...cards, card]));
    act(() => result.current.updateCard(card.id, { state }));
    const saved = result.current.activeCanvas.cards.find((item) => item.id === card.id);
    expect(saved?.kind === "hypothesis" && saved.state).toBe(state);
  });
  it("keeps checked runbook steps independent of the remaining steps", () => {
    const { result } = renderHook(() => useWorkspace(), {
      wrapper: ({ children }) => <WorkspaceProvider>{children}</WorkspaceProvider>,
    });
    const card = newCard("runbook", 0, 0);
    if (card.kind !== "runbook") throw new Error("Missing runbook");
    act(() => result.current.setActiveCards(() => [card]));
    act(() =>
      result.current.updateCard(card.id, {
        steps: card.steps.map((step, index) => ({ ...step, done: index === 0 })),
      }),
    );
    const saved = result.current.activeCanvas.cards[0];
    expect(saved?.kind === "runbook" && saved.steps.map((step) => step.done)).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });
  it("exports owners, states, steps and only the incident's chats", () => {
    const original = initialCanvases[0];
    if (!original) throw new Error("Missing canvas");
    const chats: ChatThread[] = [
      {
        id: "included",
        canvasId: original.id,
        title: "Acquirer evidence",
        messages: [
          {
            id: "m",
            role: "assistant",
            parts: [{ type: "text", text: "Latency correlates with retries" }],
            refs: [],
          },
        ],
      },
      {
        id: "excluded",
        canvasId: "another-incident",
        title: "Private other incident",
        messages: [],
      },
    ];
    const report = canvasPostmortem(original, chats);
    expect(report).toContain("Owner: Vick Almuallem");
    expect(report).toContain("Investigating · Retry amplification");
    expect(report).toContain("[x] Check acquirer latency");
    expect(report).toContain("Latency correlates with retries");
    expect(report).not.toContain("Private other incident");
  });
});

describe("evidence cards", () => {
  it("exports the alert window, query results, pinned message and log lines", () => {
    const canvas = initialCanvases[0];
    if (!canvas) throw new Error("Missing canvas");
    const md = canvasPostmortem(canvas, []);
    expect(md).toContain("threshold > 5 %, peak 10.2 %");
    expect(md).toContain("Started 03:52, stopped 04:46");
    expect(md).toContain("| Zalando DE | 1 284 | 3 012 |");
    expect(md).toContain("> Zalando is seeing buyers charged twice");
    expect(md).toContain("ERROR payments-core: Capture failed");
  });
});
