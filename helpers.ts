import type { Card } from "@/lib/digimon/schema";
import { normalizeCardId } from "@/lib/digimon/card-utils";

export function makeCard(overrides: Partial<Card> = {}): Card {
  return {
    id: "T1-001",
    name: "Test Digimon",
    type: "Digimon",
    colors: ["Red"],
    level: 3,
    playCost: 3,
    dp: 3000,
    rarity: "c",
    digiTypes: [],
    attribute: null,
    mainEffect: null,
    sourceEffect: null,
    altEffect: null,
    setNames: [],
    ...overrides,
  };
}

/** Builds the lookup map the rules expect: keyed by normalised card number. */
export function cardMap(cards: readonly Card[]): Map<string, Card> {
  return new Map(cards.map((card) => [normalizeCardId(card.id), card]));
}

/** A raw record shaped like digimoncard.io's JSON. */
export function rawApiCard(overrides: Record<string, unknown> = {}) {
  return {
    name: "Aldamon",
    type: "Digimon",
    id: "BT4-016",
    level: 5,
    play_cost: 8,
    evolution_cost: 3,
    evolution_color: "Red",
    evolution_level: 4,
    color: "Red",
    color2: null,
    digi_type: "Wizard",
    digi_type2: null,
    dp: 7000,
    attribute: "Variable",
    rarity: "sr",
    main_effect: "This Digimon checks 1 additional security card.",
    source_effect: "",
    alt_effect: "",
    series: "Digimon Card Game",
    set_name: ["BT-04: Booster Great Legend"],
    ...overrides,
  };
}
