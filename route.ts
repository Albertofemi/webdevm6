import { z } from "zod";
import { getCardsByIds } from "@/lib/digimon/api";
import { validateDeck } from "@/lib/deck/rules";
import { deckSchema } from "@/lib/deck/schema";
import { jsonError, upstreamErrorResponse } from "@/lib/http";

/**
 * POST /api/deck/validate  { name, entries: [{ cardId, qty }] }
 *
 * The browser only sends card numbers and quantities. Card types come from the
 * card database, never from the client, so a tampered request cannot pass as legal.
 * An illegal deck is a normal 200 answer with `report.valid === false`.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Request body must be valid JSON.");
  }

  const parsed = deckSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "Invalid deck.", { details: z.flattenError(parsed.error) });
  }

  try {
    const cardsById = await getCardsByIds(parsed.data.entries.map((entry) => entry.cardId));
    const report = validateDeck(parsed.data.entries, cardsById);
    return Response.json({ name: parsed.data.name, report });
  } catch (error) {
    return upstreamErrorResponse(error);
  }
}
