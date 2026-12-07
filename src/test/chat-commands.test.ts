import { describe, expect, it } from "vitest";
import { composerTrigger, CHAT_COMMANDS } from "@/lib/chat-commands";

describe("Composer commands", () => {
  it("opens @ reference search at the caret", () => {
    expect(composerTrigger("Inspect @PAY later", 12)).toEqual({
      symbol: "@",
      query: "pay",
      start: 8,
      end: 12,
    });
    expect(composerTrigger("mail@example.com", 16)).toBeNull();
  });
  it("opens / commands without matching file paths", () => {
    expect(composerTrigger("/trace", 6)).toEqual({ symbol: "/", query: "trace", start: 0, end: 6 });
    expect(composerTrigger("src/main", 8)).toBeNull();
    expect(CHAT_COMMANDS.find((command) => command.id === "trace")?.agent).toBe("Trace");
  });
});
