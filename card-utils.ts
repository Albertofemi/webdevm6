import { CARD_IMAGE_BASE_URL } from "./constants";
import type { Card } from "./schema";

/** Card numbers are compared case-insensitively and without stray spaces. */
export function normalizeCardId(id: string): string {
  return id.trim().toUpperCase();
}

/** Digi-Eggs live in their own deck, so the type check ignores case and punctuation. */
export function isDigiEgg(card: Pick<Card, "type">): boolean {
  return card.type.toLowerCase().replace(/[^a-z]/g, "") === "digiegg";
}

export function cardImageUrl(id: string): string {
  return `${CARD_IMAGE_BASE_URL}/${encodeURIComponent(id)}.jpg`;
}
