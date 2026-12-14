import { isDigiEgg, normalizeCardId } from "@/lib/digimon/card-utils";
import type { Card } from "@/lib/digimon/schema";
import type { DeckEntry, DeckIssue, DeckReport } from "./schema";

/**
 * Deck construction limits implemented by this app.
 * Verify them against the official rulebook: banned / restricted lists, colour
 * limits and cards with their own copy limits are intentionally NOT modelled.
 */
export const DECK_RULES = {
  mainDeckSize: 50,
  maxEggDeckSize: 5,
  maxCopies: 4,
} as const;

/**
 * Pure deck check. `cardsById` is keyed by normalised card number (see `normalizeCardId`).
 * Entries that repeat a card number are merged before copy limits are applied.
 */
export function validateDeck(
  entries: readonly DeckEntry[],
  cardsById: ReadonlyMap<string, Card>,
): DeckReport {
  const issues: DeckIssue[] = [];

  const qtyById = new Map<string, number>();
  for (const entry of entries) {
    const id = normalizeCardId(entry.cardId);
    if (!Number.isInteger(entry.qty) || entry.qty < 1) {
      issues.push({
        code: "INVALID_QUANTITY",
        cardId: id,
        message: `${id}: quantity must be a whole number of at least 1.`,
      });
      continue;
    }
    qtyById.set(id, (qtyById.get(id) ?? 0) + entry.qty);
  }

  let mainCount = 0;
  let eggCount = 0;
  const byType: Record<string, number> = {};
  const colors = new Set<string>();

  for (const [id, qty] of qtyById) {
    const card = cardsById.get(id);
    if (!card) {
      issues.push({
        code: "UNKNOWN_CARD",
        cardId: id,
        message: `${id} was not found in the card database.`,
      });
      continue;
    }

    if (qty > DECK_RULES.maxCopies) {
      issues.push({
        code: "TOO_MANY_COPIES",
        cardId: id,
        message: `${card.name} (${id}) has ${qty} copies; the limit is ${DECK_RULES.maxCopies}.`,
      });
    }

    if (isDigiEgg(card)) eggCount += qty;
    else mainCount += qty;

    byType[card.type] = (byType[card.type] ?? 0) + qty;
    for (const color of card.colors) colors.add(color);
  }

  if (mainCount !== DECK_RULES.mainDeckSize) {
    issues.push({
      code: "MAIN_DECK_SIZE",
      message: `The main deck has ${mainCount} cards; it must have exactly ${DECK_RULES.mainDeckSize}.`,
    });
  }
  if (eggCount > DECK_RULES.maxEggDeckSize) {
    issues.push({
      code: "EGG_DECK_SIZE",
      message: `The Digi-Egg deck has ${eggCount} cards; it can have at most ${DECK_RULES.maxEggDeckSize}.`,
    });
  }

  return {
    valid: issues.length === 0,
    mainCount,
    eggCount,
    issues,
    byType,
    colors: [...colors].sort(),
  };
}
