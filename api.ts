import { cacheLife } from "next/cache";
import {
  API_BASE_URL,
  LOOKUP_CHUNK_SIZE,
  REQUEST_TIMEOUT_MS,
  SERIES,
} from "./constants";
import { normalizeCardId } from "./card-utils";
import { DigimonApiError } from "./errors";
import { apiCardSchema, type Card } from "./schema";

export { DigimonApiError };

export type CardSearch = {
  name?: string;
  color?: string;
  type?: string;
  cardIds?: string[];
  limit?: number;
  sort?: "name" | "code" | "level" | "playcost";
  sortDirection?: "asc" | "desc";
};

/**
 * Plain, serializable outcome of one upstream request. Failures are returned
 * (not thrown) because errors lose their class when they cross a `use cache`
 * boundary, and we want to keep the HTTP status.
 */
export type FetchResult =
  | { ok: true; cards: Card[] }
  | { ok: false; status: number | null; message: string };

export function buildSearchUrl(search: CardSearch): string {
  const url = new URL(`${API_BASE_URL}/search`);
  const params = url.searchParams;
  params.set("series", SERIES);
  if (search.name) params.set("n", search.name);
  if (search.color) params.set("color", search.color);
  if (search.type) params.set("type", search.type);
  if (search.cardIds?.length) params.set("card", search.cardIds.join(","));
  if (search.limit) params.set("limit", String(search.limit));
  params.set("sort", search.sort ?? "name");
  params.set("sortdirection", search.sortDirection ?? "asc");
  return url.toString();
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function isNoCardsFound(body: unknown): boolean {
  if (typeof body !== "object" || body === null || !("error" in body)) return false;
  const { error } = body as { error: unknown };
  return typeof error === "string" && /no cards found/i.test(error);
}

/**
 * One request to the API, validated with Zod. Never throws.
 * - 400 "No cards found" is an empty result, not an error.
 * - Records that fail validation are dropped so one bad card cannot break a page.
 */
export async function fetchCards(url: string): Promise<FetchResult> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    console.warn(`digimon api: request failed (${reason})`);
    return { ok: false, status: null, message: "Could not reach the Digimon card API." };
  }

  if (response.status === 429) {
    return {
      ok: false,
      status: 429,
      message: "The Digimon card API is rate limiting requests. Try again in a few seconds.",
    };
  }
  if (response.status === 400) {
    const body = await readJson(response);
    if (isNoCardsFound(body)) return { ok: true, cards: [] };
    return { ok: false, status: 400, message: "The Digimon card API rejected the search." };
  }
  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      message: `The Digimon card API answered with status ${response.status}.`,
    };
  }

  const body = await readJson(response);
  if (!Array.isArray(body)) {
    return {
      ok: false,
      status: response.status,
      message: "The Digimon card API returned an unexpected response.",
    };
  }

  const cards: Card[] = [];
  let dropped = 0;
  for (const item of body) {
    const parsed = apiCardSchema.safeParse(item);
    if (parsed.success) cards.push(parsed.data);
    else dropped += 1;
  }
  if (dropped > 0) console.warn(`digimon api: dropped ${dropped} malformed card record(s)`);
  return { ok: true, cards };
}

/**
 * Cached layer: the same URL is served from Next's cache for an hour, which keeps
 * us far below the upstream rate limit. Failures are cached for one second only.
 */
async function loadCards(url: string): Promise<FetchResult> {
  "use cache";
  const result = await fetchCards(url);
  if (result.ok) cacheLife("hours");
  else cacheLife("seconds");
  return result;
}

async function load(search: CardSearch): Promise<Card[]> {
  const result = await loadCards(buildSearchUrl(search));
  if (!result.ok) throw new DigimonApiError(result.message, result.status);
  return result.cards;
}

export function searchCards(search: CardSearch): Promise<Card[]> {
  return load(search);
}

/** Looks up one card by its number (for example BT4-016); null when it does not exist. */
export async function getCard(id: string): Promise<Card | null> {
  const wanted = normalizeCardId(id);
  if (!wanted) return null;
  const cards = await load({ cardIds: [wanted] });
  return cards.find((card) => normalizeCardId(card.id) === wanted) ?? null;
}

/**
 * Resolves many card numbers with a few batched requests (10 numbers each).
 * The result is keyed by normalised card number; unknown numbers are simply absent.
 */
export async function getCardsByIds(ids: readonly string[]): Promise<Map<string, Card>> {
  const unique = [...new Set(ids.map(normalizeCardId).filter(Boolean))].sort();
  const chunks: string[][] = [];
  for (let i = 0; i < unique.length; i += LOOKUP_CHUNK_SIZE) {
    chunks.push(unique.slice(i, i + LOOKUP_CHUNK_SIZE));
  }
  const results = await Promise.all(chunks.map((chunk) => load({ cardIds: chunk })));

  const byId = new Map<string, Card>();
  for (const card of results.flat()) {
    const key = normalizeCardId(card.id);
    if (!byId.has(key)) byId.set(key, card);
  }
  return byId;
}
