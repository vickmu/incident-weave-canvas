import { act, renderHook } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { describe, expect, it } from "vitest";
import {
  CHATS_STORAGE_KEY,
  WorkspaceProvider,
  parseSavedChats,
  useWorkspace,
} from "@/components/triage/WorkspaceContext";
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

describe("Saved chats", () => {
  it("keeps separate chats per canvas and saves them in this browser", async () => {
    localStorage.clear();
    const { result } = renderHook(() => useWorkspace(), { wrapper });
    let first = "";
    act(() => {
      first = result.current.createChat();
    });
    act(() => {
      result.current.createChat();
      result.current.setChatMessages(first, () => [
        { id: "m1", role: "user", parts: [{ type: "text", text: "Why are EU checkouts failing?" }], refs: [] },
      ]);
    });
    expect(result.current.chats).toHaveLength(2);
    expect(result.current.chats[0]?.title).toBe("Why are EU checkouts failing?");
    const saved = parseSavedChats(localStorage.getItem(CHATS_STORAGE_KEY));
    expect(saved).toHaveLength(2);
    expect(saved[0]?.messages[0]?.id).toBe("m1");
  });

  it("keeps the switched-to agent on its own chat", () => {
    localStorage.clear();
    const { result } = renderHook(() => useWorkspace(), { wrapper });
    let chat = "";
    act(() => {
      chat = result.current.createChat(undefined, "Trace");
    });
    expect(result.current.chats.find((item) => item.id === chat)?.agent).toBe("Trace");
    act(() => result.current.setChatAgent(chat, "Code"));
    expect(result.current.chats.find((item) => item.id === chat)?.agent).toBe("Code");
    const saved = parseSavedChats(localStorage.getItem(CHATS_STORAGE_KEY));
    expect(saved.find((item) => item.id === chat)?.agent).toBe("Code");
  });

  it("drops unfinished replies' running state when restoring", () => {
    const restored = parseSavedChats(
      JSON.stringify([
        { id: "c", canvasId: "x", title: "t", messages: [{ id: "a", role: "assistant", parts: [], refs: [], running: true, fetching: "running" }] },
      ]),
    );
    expect(restored[0]?.messages[0]?.running).toBeUndefined();
    expect(restored[0]?.messages[0]?.fetching).toBe("done");
  });
});
