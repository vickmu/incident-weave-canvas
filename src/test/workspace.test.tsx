import { act, renderHook } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { describe, expect, it } from "vitest";
import { WorkspaceProvider, useWorkspace } from "@/components/triage/WorkspaceContext";
import { initialCanvases, newCard } from "@/lib/triage-data";

const wrapper = ({ children }: PropsWithChildren) => <WorkspaceProvider>{children}</WorkspaceProvider>;

describe("Incident canvases", () => {
  it("keeps card edits isolated when creating and switching canvases", () => {
    const { result } = renderHook(() => useWorkspace(), { wrapper });
    const originalId = result.current.activeCanvas.id;
    const originalCards = result.current.activeCanvas.cards;

    act(() => result.current.createCanvas());
    expect(result.current.canvases).toHaveLength(initialCanvases.length + 1);
    expect(result.current.activeCanvas.id).not.toBe(originalId);
    expect(result.current.activeCanvas.cards).toEqual([]);

    act(() => result.current.setActiveCards(() => [newCard("jira", 20, 30)]));
    expect(result.current.activeCanvas.cards).toHaveLength(1);

    act(() => result.current.setActiveCanvasId(originalId));
    expect(result.current.activeCanvas.cards).toEqual(originalCards);
  });

  it("renames only the active canvas", () => {
    const { result } = renderHook(() => useWorkspace(), { wrapper });
    const activeId = result.current.activeCanvas.id;
    const other = result.current.canvases.find((canvas) => canvas.id !== activeId)!;

    act(() => result.current.renameActiveCanvas("INC-4999 · Payments degradation"));

    expect(result.current.activeCanvas.name).toBe("INC-4999 · Payments degradation");
    expect(result.current.canvases.find((canvas) => canvas.id === other.id)?.name).toBe(other.name);
  });
});
