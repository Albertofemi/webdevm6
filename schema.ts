import { z } from "zod";
import { cardIdSchema } from "@/lib/digimon/schema";

export const DECK_LIMITS = {
  nameMax: 40,
  /** A legal deck has at most 50 + 5 distinct card numbers; this leaves headroom. */
  maxEntries: 60,
  maxQtyPerEntry: 50,
} as const;

/** One line of a deck: a card number and how many copies. Shared by the form and the API. */
export const deckEntrySchema = z.object({
  cardId: cardIdSchema,
  qty: z
    .number("Quantity must be a number")
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(DECK_LIMITS.maxQtyPerEntry, `Quantity cannot exceed ${DECK_LIMITS.maxQtyPerEntry}`),
});

export const deckSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Give your deck a name")
    .max(DECK_LIMITS.nameMax, `Keep the name under ${DECK_LIMITS.nameMax} characters`),
  entries: z
    .array(deckEntrySchema)
    .min(1, "Add at least one card")
    .max(DECK_LIMITS.maxEntries, `A deck can list at most ${DECK_LIMITS.maxEntries} different cards`),
});

export type DeckEntry = z.infer<typeof deckEntrySchema>;
export type DeckInput = z.infer<typeof deckSchema>;

export const deckIssueCodes = [
  "MAIN_DECK_SIZE",
  "EGG_DECK_SIZE",
  "TOO_MANY_COPIES",
  "UNKNOWN_CARD",
  "INVALID_QUANTITY",
] as const;

export const deckIssueSchema = z.object({
  code: z.enum(deckIssueCodes),
  message: z.string(),
  cardId: z.string().optional(),
});

/** What POST /api/deck/validate returns inside `report`. */
export const deckReportSchema = z.object({
  valid: z.boolean(),
  mainCount: z.number(),
  eggCount: z.number(),
  issues: z.array(deckIssueSchema),
  byType: z.record(z.string(), z.number()),
  colors: z.array(z.string()),
});

export type DeckIssue = z.infer<typeof deckIssueSchema>;
export type DeckReport = z.infer<typeof deckReportSchema>;
