import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CardBody } from "@/components/triage/CardBody";
import {
  CARD_KINDS,
  KIND_LABEL,
  initialCanvases,
  isCardKind,
  newCard,
  refLabel,
  type NoteCard,
} from "@/lib/triage-data";

describe("Markdown note component", () => {
  it("is a selectable component kind", () => {
    expect(isCardKind("note")).toBe(true);
    expect(CARD_KINDS).toContain("note");
    expect(KIND_LABEL.note).toBe("Markdown note");
  });

  it("creates a note with editable markdown source", () => {
    const card = newCard("note", 10, 20) as NoteCard;
    expect(card.kind).toBe("note");
    expect(card.body).toContain("## Note");
    expect(refLabel(card)).toBe("Triage note");
  });

  it("ships a demo note on the first incident canvas", () => {
    const canvas = initialCanvases[0];
    expect(canvas).toBeDefined();
    const note = canvas?.cards.find((card) => card.kind === "note") as NoteCard | undefined;
    expect(note?.title).toBe("Capture retry hypothesis");
    expect(note?.body).toContain("### Next steps");
  });

  it("renders the note as markdown and switches to the source editor", () => {
    const card = newCard("note", 0, 0) as NoteCard;
    render(<CardBody card={card} all={[card]} update={() => {}} />);

    expect(screen.getByRole("heading", { name: "Note" })).toBeTruthy();
    expect(screen.getByText("What we know")).toBeTruthy();

    act(() => screen.getByRole("button", { name: /Edit/i }).click());
    expect(screen.getByLabelText("Markdown source")).toBeTruthy();
  });
});
