import { act, renderHook } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { describe, expect, it, vi } from "vitest";
import { WorkspaceProvider, useWorkspace } from "@/components/triage/WorkspaceContext";
const wrapper = ({ children }: PropsWithChildren) => (
  <WorkspaceProvider>{children}</WorkspaceProvider>
);

describe("token fetch flow", () => {
  it("shows queued tokens then adds every requested token to its originating canvas", async () => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useWorkspace(), { wrapper });
      const canvasId = result.current.activeCanvas.id;
      let fetching: Promise<string[]> = Promise.resolve([]);
      act(() => {
        fetching = result.current.fetchTokens("Pull EC-2PL88310QA017 and EC-9RT55120MZ442");
      });
      expect(result.current.fetchJobs.at(-1)?.tokens).toEqual([
        "EC-2PL88310QA017",
        "EC-9RT55120MZ442",
      ]);
      expect(result.current.fetchJobs.at(-1)?.state).toBe("running");
      act(() => result.current.createCanvas());
      await act(async () => {
        await vi.runAllTimersAsync();
        await fetching;
      });
      expect(result.current.activeCanvas.cards).toEqual([]);
      const original = result.current.canvases.find((canvas) => canvas.id === canvasId);
      expect(
        original?.cards.filter((card) => card.kind === "token").map((card) => card.token),
      ).toEqual(expect.arrayContaining(["EC-2PL88310QA017", "EC-9RT55120MZ442"]));
      expect(result.current.fetchJobs.at(-1)?.state).toBe("done");
    } finally {
      vi.useRealTimers();
    }
  });
  it("does not fetch tokens already present or queued", async () => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useWorkspace(), { wrapper });
      let first: Promise<string[]> = Promise.resolve([]);
      act(() => {
        first = result.current.fetchTokens("EC-2PL88310QA017");
      });
      let duplicate: string[] = [];
      await act(async () => {
        duplicate = await result.current.fetchTokens("EC-2PL88310QA017 EC-7XK29481LM203");
      });
      expect(duplicate).toEqual([]);
      expect(result.current.fetchJobs).toHaveLength(1);
      await act(async () => {
        await vi.runAllTimersAsync();
        await first;
      });
    } finally {
      vi.useRealTimers();
    }
  });
});
