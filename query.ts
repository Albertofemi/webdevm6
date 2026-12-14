import {
  CARD_COLORS,
  CARD_TYPES,
  type CardColor,
  type CardType,
} from "./constants";
import type { CardSearch } from "./api";

export const PAGE_SIZE = 24;
export const MAX_LIMIT = 120;
export const MAX_QUERY_LENGTH = 50;

export type BrowseQuery = {
  q: string;
  color: CardColor | null;
  type: CardType | null;
  limit: number;
};

type RawParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function matchOption<T extends string>(options: readonly T[], value: string): T | null {
  const wanted = value.trim().toLowerCase();
  return options.find((option) => option.toLowerCase() === wanted) ?? null;
}

/**
 * Lenient on purpose: a hand-edited URL never breaks the page, bad values fall
 * back to defaults. (The JSON API, in contrast, rejects bad input with a 400.)
 */
export function parseBrowseQuery(raw: RawParams): BrowseQuery {
  const q = firstValue(raw.q).trim().slice(0, MAX_QUERY_LENGTH);
  const parsedLimit = Number.parseInt(firstValue(raw.limit), 10);
  const limit = Number.isNaN(parsedLimit)
    ? PAGE_SIZE
    : Math.min(Math.max(parsedLimit, PAGE_SIZE), MAX_LIMIT);

  return {
    q,
    color: matchOption(CARD_COLORS, firstValue(raw.color)),
    type: matchOption(CARD_TYPES, firstValue(raw.type)),
    limit,
  };
}

export function toCardSearch(query: BrowseQuery): CardSearch {
  return {
    name: query.q || undefined,
    color: query.color ?? undefined,
    type: query.type ?? undefined,
    limit: query.limit,
  };
}

/** URL of the browse page for a query; defaults are left out to keep links short. */
export function browseHref(query: BrowseQuery): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.color) params.set("color", query.color);
  if (query.type) params.set("type", query.type);
  if (query.limit !== PAGE_SIZE) params.set("limit", String(query.limit));
  const queryString = params.toString();
  return queryString ? `/?${queryString}` : "/";
}

/** Whether another "show more" page may exist: the API returned a full page. */
export function hasMoreResults(query: BrowseQuery, received: number): boolean {
  return received >= query.limit && query.limit < MAX_LIMIT;
}
