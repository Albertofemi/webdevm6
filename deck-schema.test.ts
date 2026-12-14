import { describe, expect, it } from "vitest";
import { DECK_LIMITS, deckSchema } from "@/lib/deck/schema";

const validDeck = { name: "Rush", entries: [{ cardId: "BT1-010", qty: 4 }] };

function messages(input: unknown): string[] {
  const result = deckSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe("deckSchema", () => {
  it("accepts a normal deck and trims the name and card numbers", () => {
    const result = deckSchema.parse({
      name: "  Rush  ",
      entries: [{ cardId: " BT1-010 ", qty: 4 }],
    });

    expect(result.name).toBe("Rush");
    expect(result.entries[0].cardId).toBe("BT1-010");
  });

  it("rejects an empty or whitespace-only name with a helpful message", () => {
    expect(messages({ ...validDeck, name: "" })).toContain("Give your deck a name");
    expect(messages({ ...validDeck, name: "   " })).toContain("Give your deck a name");
  });

  it("accepts a name of exactly the maximum length and rejects one more character", () => {
    expect(messages({ ...validDeck, name: "a".repeat(DECK_LIMITS.nameMax) })).toEqual([]);
    expect(messages({ ...validDeck, name: "a".repeat(DECK_LIMITS.nameMax + 1) })).toHaveLength(1);
  });

  it("requires at least one card", () => {
    expect(messages({ ...validDeck, entries: [] })).toContain("Add at least one card");
  });

  it("rejects more distinct cards than any legal deck could contain", () => {
    const entries = Array.from({ length: DECK_LIMITS.maxEntries + 1 }, (_, index) => ({
      cardId: `T1-${index}`,
      qty: 1,
    }));
    expect(messages({ ...validDeck, entries })).toHaveLength(1);
  });

  it.each([0, -1, 1.5, DECK_LIMITS.maxQtyPerEntry + 1])("rejects the quantity %s", (qty) => {
    expect(messages({ ...validDeck, entries: [{ cardId: "BT1-010", qty }] })).toHaveLength(1);
  });

  it("rejects a quantity sent as text instead of a number", () => {
    expect(messages({ ...validDeck, entries: [{ cardId: "BT1-010", qty: "4" }] })).toEqual([
      "Quantity must be a number",
    ]);
  });

  it.each(["", "BT1 010", "BT1/010", "BT1-010!", "x".repeat(25)])(
    "rejects the card number %j",
    (cardId) => {
      expect(messages({ ...validDeck, entries: [{ cardId, qty: 1 }] })).toHaveLength(1);
    },
  );

  it.each(["BT4-016", "ST1-01", "P-001", "EX2-072"])("accepts the card number %s", (cardId) => {
    expect(messages({ ...validDeck, entries: [{ cardId, qty: 1 }] })).toEqual([]);
  });

  it("rejects input that is not an object at all", () => {
    expect(deckSchema.safeParse(null).success).toBe(false);
    expect(deckSchema.safeParse("deck").success).toBe(false);
  });
});
