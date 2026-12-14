import { describe, expect, it } from "vitest";
import { apiCardSchema } from "@/lib/digimon/schema";
import { rawApiCard } from "./helpers";

describe("apiCardSchema", () => {
  it("turns an API record into our own camelCase card", () => {
    const card = apiCardSchema.parse(rawApiCard());

    expect(card).toEqual({
      id: "BT4-016",
      name: "Aldamon",
      type: "Digimon",
      colors: ["Red"],
      level: 5,
      playCost: 8,
      dp: 7000,
      rarity: "sr",
      digiTypes: ["Wizard"],
      attribute: "Variable",
      mainEffect: "This Digimon checks 1 additional security card.",
      sourceEffect: null,
      altEffect: null,
      setNames: ["BT-04: Booster Great Legend"],
    });
  });

  it("keeps both colors of a dual-color card and skips the missing one", () => {
    expect(apiCardSchema.parse(rawApiCard({ color2: "Blue" })).colors).toEqual(["Red", "Blue"]);
    expect(apiCardSchema.parse(rawApiCard({ color: null, color2: null })).colors).toEqual([]);
  });

  it("reads numbers that arrive as text and treats blanks and nonsense as missing", () => {
    const card = apiCardSchema.parse(rawApiCard({ level: "4", dp: "", play_cost: "abc" }));

    expect(card.level).toBe(4);
    expect(card.dp).toBeNull();
    expect(card.playCost).toBeNull();
  });

  it("accepts a set name sent as a single string or not sent at all", () => {
    expect(apiCardSchema.parse(rawApiCard({ set_name: "ST-1" })).setNames).toEqual(["ST-1"]);
    expect(apiCardSchema.parse(rawApiCard({ set_name: undefined })).setNames).toEqual([]);
  });

  it("trims text and turns blank text into null", () => {
    const card = apiCardSchema.parse(rawApiCard({ name: "  Aldamon ", attribute: "   " }));

    expect(card.name).toBe("Aldamon");
    expect(card.attribute).toBeNull();
  });

  it.each(["id", "name", "type"])("rejects a record without %s", (field) => {
    expect(apiCardSchema.safeParse(rawApiCard({ [field]: undefined })).success).toBe(false);
    expect(apiCardSchema.safeParse(rawApiCard({ [field]: "  " })).success).toBe(false);
  });
});
