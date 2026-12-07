import { render, screen } from "@testing-library/react";
import { useContext } from "react";
import { describe, expect, it, vi } from "vitest";
import { stableBrowserContext } from "@/lib/stable-context";

describe("Workspace context during preview updates", () => {
  it("keeps a reloaded consumer connected to its already-mounted provider", async () => {
    const original = stableBrowserContext<string | null>("reload-test", null);
    vi.resetModules();
    const reloaded = await import("@/lib/stable-context");
    const updated = reloaded.stableBrowserContext<string | null>("reload-test", null);
    expect(updated).toBe(original);
    function Consumer() {
      const value = useContext(updated);
      if (!value) throw new Error("Missing provider after reload");
      return <span>{value}</span>;
    }
    render(
      <original.Provider value="Incident workspace retained">
        <Consumer />
      </original.Provider>,
    );
    expect(screen.getByText("Incident workspace retained")).toBeTruthy();
  });
  it("does not mix unrelated contexts", () => {
    expect(stableBrowserContext("workspace-a", null)).not.toBe(
      stableBrowserContext("workspace-b", null),
    );
  });
});
