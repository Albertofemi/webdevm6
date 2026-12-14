import { z } from "zod";
import { cardSchema, type Card } from "@/lib/digimon/schema";
import { deckReportSchema, type DeckInput, type DeckReport } from "@/lib/deck/schema";

const cardsResponseSchema = z.object({ cards: z.array(cardSchema) });
const validateResponseSchema = z.object({ name: z.string(), report: deckReportSchema });
const errorBodySchema = z.object({ error: z.string() });

async function readBody(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function failureMessage(body: unknown, status: number): string {
  const parsed = errorBodySchema.safeParse(body);
  return parsed.success ? parsed.data.error : `The request failed (status ${status}).`;
}

/** Browser-side call to our own GET /api/cards. */
export async function fetchCardSearch(term: string, signal?: AbortSignal): Promise<Card[]> {
  const params = new URLSearchParams({ q: term, limit: "12" });
  const response = await fetch(`/api/cards?${params}`, { signal });
  const body = await readBody(response);
  if (!response.ok) throw new Error(failureMessage(body, response.status));
  return cardsResponseSchema.parse(body).cards;
}

/** Browser-side call to our own POST /api/deck/validate. */
export async function postDeckValidation(deck: DeckInput): Promise<DeckReport> {
  const response = await fetch("/api/deck/validate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(deck),
  });
  const body = await readBody(response);
  if (!response.ok) throw new Error(failureMessage(body, response.status));
  return validateResponseSchema.parse(body).report;
}
