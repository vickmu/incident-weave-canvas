import { describe, expect, it } from "vitest";
import { extractTokens, sampleToken } from "@/lib/token-demo";

describe("sample token requests", () => {
  it("extracts multiple tokens from a request or paste", () => {
    expect(extractTokens("Pull EC-2PL88310QA017, EC-9RT55120MZ442 and ec-2pl88310qa017")).toEqual([
      "EC-2PL88310QA017",
      "EC-9RT55120MZ442",
    ]);
  });
  it("returns the exact requested token with sample checkout events", () => {
    const card = sampleToken("EC-2PL88310QA017");
    expect(card.token).toBe("EC-2PL88310QA017");
    expect(card.kind).toBe("token");
    expect(card.events.length).toBeGreaterThan(0);
    expect(card.events.at(-1)?.step).toBe("Capture (acquirer-eu)");
  });
});
