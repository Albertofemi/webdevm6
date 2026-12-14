import { z } from "zod";
import { searchCards } from "@/lib/digimon/api";
import { CARD_COLORS, CARD_TYPES } from "@/lib/digimon/constants";
import { jsonError, upstreamErrorResponse } from "@/lib/http";

const querySchema = z.object({
  q: z.string().trim().min(1).max(50).optional(),
  color: z.enum(CARD_COLORS).optional(),
  type: z.enum(CARD_TYPES).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

/** GET /api/cards?q=agumon&color=Red&type=Digimon&limit=12 */
export async function GET(request: Request) {
  const raw: Record<string, string> = {};
  for (const [key, value] of new URL(request.url).searchParams) {
    if (value.trim() !== "") raw[key] = value;
  }

  const parsed = querySchema.safeParse(raw);
  if (!parsed.success) {
    return jsonError(400, "Invalid search parameters.", {
      details: z.flattenError(parsed.error),
    });
  }

  const { q, color, type, limit } = parsed.data;
  try {
    const cards = await searchCards({ name: q, color, type, limit });
    return Response.json(
      { cards },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
    );
  } catch (error) {
    return upstreamErrorResponse(error);
  }
}
