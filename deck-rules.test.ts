import { describe, expect, it } from "vitest";
import { DECK_RULES, validateDeck } from "@/lib/deck/rules";
import { cardMap, makeCard } from "./helpers";

/** 13 different Digimon: twelve playsets of 4 plus one pair = exactly 50 cards. */
function legalMainDeck() {
  const cards = Array.from({ length: 13 }, (_, index) =>
    makeCard({ id: `T1-${String(index + 1).padStart(3, "0")}`, name: `Mon ${index + 1}` }),
  );
  const entries = cards.map((card, index) => ({ cardId: card.id, qty: index < 12 ? 4 : 2 }));
  return { cards, entries };
}

const eggs = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    makeCard({ id: `E1-${String(index + 1).padStart(3, "0")}`, name: `Egg ${index + 1}`, type: "Digi-Egg", colors: ["Blue"] }),
  );

describe("validateDeck: main deck size", () => {
  it("accepts exactly 50 cards and reports the counts", () => {
    const { cards, entries } = legalMainDeck();
    const report = validateDeck(entries, cardMap(cards));

    expect(report.valid).toBe(true);
    expect(report.issues).toEqual([]);
    expect(report.mainCount).toBe(50);
    expect(report.eggCount).toBe(0);
  });

  it("rejects 49 cards and says how many there are", () => {
    const { cards, entries } = legalMainDeck();
    entries[12] = { cardId: entries[12].cardId, qty: 1 };
    const report = validateDeck(entries, cardMap(cards));

    expect(report.valid).toBe(false);
    expect(report.mainCount).toBe(49);
    expect(report.issues).toHaveLength(1);
    expect(report.issues[0]).toMatchObject({ code: "MAIN_DECK_SIZE" });
    expect(report.issues[0].message).toContain("49");
  });

  it("rejects 51 cards", () => {
    const { cards, entries } = legalMainDeck();
    entries[12] = { cardId: entries[12].cardId, qty: 3 };
    const report = validateDeck(entries, cardMap(cards));

    expect(report.mainCount).toBe(51);
    expect(report.issues.map((issue) => issue.code)).toEqual(["MAIN_DECK_SIZE"]);
  });

  it("treats an empty deck as 0 of 50, not as a crash", () => {
    const report = validateDeck([], new Map());

    expect(report.valid).toBe(false);
    expect(report.mainCount).toBe(0);
    expect(report.issues[0].message).toContain("0 cards");
  });
});

describe("validateDeck: Digi-Egg deck", () => {
  it("keeps Digi-Eggs out of the 50-card main deck", () => {
    const { cards, entries } = legalMainDeck();
    const eggCards = eggs(5);
    const report = validateDeck(
      [...entries, ...eggCards.map((egg) => ({ cardId: egg.id, qty: 1 }))],
      cardMap([...cards, ...eggCards]),
    );

    expect(report.valid).toBe(true);
    expect(report.mainCount).toBe(50);
    expect(report.eggCount).toBe(5);
  });

  it("accepts an empty egg deck and rejects a sixth egg", () => {
    const { cards, entries } = legalMainDeck();
    const eggCards = eggs(2);
    const six = [
      { cardId: eggCards[0].id, qty: 3 },
      { cardId: eggCards[1].id, qty: 3 },
    ];
    const report = validateDeck([...entries, ...six], cardMap([...cards, ...eggCards]));

    expect(report.eggCount).toBe(6);
    expect(report.issues.map((issue) => issue.code)).toEqual(["EGG_DECK_SIZE"]);
  });

  it.each(["Digi-Egg", "digi-egg", "DIGI EGG", "DigiEgg"])("recognises the type %j as an egg", (type) => {
    const egg = makeCard({ id: "E1-001", type });
    const report = validateDeck([{ cardId: "E1-001", qty: 1 }], cardMap([egg]));

    expect(report.eggCount).toBe(1);
    expect(report.mainCount).toBe(0);
  });
});

describe("validateDeck: copy limit", () => {
  it("allows exactly 4 copies of a card", () => {
    const card = makeCard({ id: "T1-001" });
    const report = validateDeck([{ cardId: "T1-001", qty: DECK_RULES.maxCopies }], cardMap([card]));

    expect(report.issues.some((issue) => issue.code === "TOO_MANY_COPIES")).toBe(false);
  });

  it("flags 5 copies and names the card", () => {
    const card = makeCard({ id: "T1-001", name: "Agumon" });
    const report = validateDeck([{ cardId: "T1-001", qty: 5 }], cardMap([card]));
    const issue = report.issues.find((item) => item.code === "TOO_MANY_COPIES");

    expect(issue).toBeDefined();
    expect(issue?.cardId).toBe("T1-001");
    expect(issue?.message).toContain("Agumon");
    expect(issue?.message).toContain("5");
  });

  it("adds up entries that repeat the same card number before checking the limit", () => {
    const card = makeCard({ id: "T1-001" });
    const report = validateDeck(
      [
        { cardId: "T1-001", qty: 2 },
        { cardId: "T1-001", qty: 3 },
      ],
      cardMap([card]),
    );

    expect(report.mainCount).toBe(5);
    expect(report.issues.some((issue) => issue.code === "TOO_MANY_COPIES")).toBe(true);
  });

  it("matches card numbers case-insensitively and ignores stray spaces", () => {
    const card = makeCard({ id: "BT1-010" });
    const report = validateDeck(
      [
        { cardId: "bt1-010", qty: 2 },
        { cardId: " BT1-010 ", qty: 3 },
      ],
      cardMap([card]),
    );

    expect(report.issues.some((issue) => issue.code === "UNKNOWN_CARD")).toBe(false);
    expect(report.issues.some((issue) => issue.code === "TOO_MANY_COPIES")).toBe(true);
    expect(report.mainCount).toBe(5);
  });
});

describe("validateDeck: bad input", () => {
  it("flags unknown cards and does not count them", () => {
    const { cards, entries } = legalMainDeck();
    const report = validateDeck([...entries, { cardId: "ZZ9-999", qty: 2 }], cardMap(cards));

    expect(report.mainCount).toBe(50);
    expect(report.issues).toEqual([
      expect.objectContaining({ code: "UNKNOWN_CARD", cardId: "ZZ9-999" }),
    ]);
  });

  it.each([0, -1, 1.5, Number.NaN])("flags the quantity %s and ignores that line", (qty) => {
    const card = makeCard({ id: "T1-001" });
    const report = validateDeck([{ cardId: "T1-001", qty }], cardMap([card]));

    expect(report.issues.map((issue) => issue.code)).toContain("INVALID_QUANTITY");
    expect(report.mainCount).toBe(0);
  });

  it("reports every problem at once instead of stopping at the first", () => {
    const card = makeCard({ id: "T1-001" });
    const report = validateDeck(
      [
        { cardId: "T1-001", qty: 5 },
        { cardId: "NOPE-1", qty: 1 },
      ],
      cardMap([card]),
    );

    expect(report.issues.map((issue) => issue.code).sort()).toEqual([
      "MAIN_DECK_SIZE",
      "TOO_MANY_COPIES",
      "UNKNOWN_CARD",
    ]);
  });
});

describe("validateDeck: summary", () => {
  it("counts copies per type and lists each color once, sorted", () => {
    const red = makeCard({ id: "T1-001", colors: ["Red"] });
    const dual = makeCard({ id: "T1-002", colors: ["Red", "Blue"] });
    const tamer = makeCard({ id: "T1-003", type: "Tamer", colors: ["Yellow"] });
    const report = validateDeck(
      [
        { cardId: "T1-001", qty: 3 },
        { cardId: "T1-002", qty: 2 },
        { cardId: "T1-003", qty: 4 },
      ],
      cardMap([red, dual, tamer]),
    );

    expect(report.byType).toEqual({ Digimon: 5, Tamer: 4 });
    expect(report.colors).toEqual(["Blue", "Red", "Yellow"]);
  });
});
