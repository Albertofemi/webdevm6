import { describe, expect, it } from "vitest";
import { cardImageUrl, isDigiEgg, normalizeCardId } from "@/lib/digimon/card-utils";

describe("normalizeCardId", () => {
  it("upper-cases and trims", () => {
    expect(normalizeCardId("  bt4-016 ")).toBe("BT4-016");
  });

  it("turns whitespace into an empty id", () => {
    expect(normalizeCardId("   ")).toBe("");
  });
});

describe("isDigiEgg", () => {
  it("is true only for Digi-Egg cards, whatever the punctuation", () => {
    expect(isDigiEgg({ type: "Digi-Egg" })).toBe(true);
    expect(isDigiEgg({ type: "digi egg" })).toBe(true);
    expect(isDigiEgg({ type: "Digimon" })).toBe(false);
    expect(isDigiEgg({ type: "Tamer" })).toBe(false);
  });
});

describe("cardImageUrl", () => {
  it("builds a .jpg url and encodes the card number", () => {
    expect(cardImageUrl("BT4-016")).toMatch(/\/BT4-016\.jpg$/);
    expect(cardImageUrl("a b/c")).toContain("a%20b%2Fc.jpg");
  });
});
