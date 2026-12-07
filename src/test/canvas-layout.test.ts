import { describe, expect, it } from "vitest";
import { arrangeBoard, boardBounds, cardHeight, CARD_WIDTH, CODE_WIDTH } from "@/lib/canvas-layout";
import { initialCanvases } from "@/lib/triage-data";

describe("Board organization", () => {
  it.each(initialCanvases)("arranges $id without overlapping independent cards", (canvas) => {
    const cards = arrangeBoard(canvas.cards);
    expect(cards.map((card) => card.id)).toEqual(canvas.cards.map((card) => card.id));
    cards.forEach((a, index) =>
      cards.slice(index + 1).forEach((b) => {
        if (a.kind === "token" && b.kind === "token") return;
        const widthA = a.kind === "code" ? CODE_WIDTH : CARD_WIDTH;
        const widthB = b.kind === "code" ? CODE_WIDTH : CARD_WIDTH;
        const separated =
          a.x + widthA <= b.x ||
          b.x + widthB <= a.x ||
          a.y + cardHeight(a) <= b.y ||
          b.y + cardHeight(b) <= a.y;
        expect(separated, `${a.id} must not overlap ${b.id}`).toBe(true);
      }),
    );
  });
  it("leaves space for a resized code card when arranging again", () => {
    const source = initialCanvases[0]?.cards ?? [];
    const code = source.find((card) => card.kind === "code");
    if (!code) throw new Error("Missing demo code card");
    const second = { ...code, id: "second-code" };
    const result = arrangeBoard([...source, second], { [code.id]: 800 });
    const first = result.find((card) => card.id === code.id);
    expect(result.find((card) => card.id === second.id)?.y).toBe((first?.y ?? 0) + 840);
    expect(boardBounds(result).width).toBeGreaterThanOrEqual(CODE_WIDTH);
  });
});
