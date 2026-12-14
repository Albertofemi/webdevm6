import { describe, expect, it } from "vitest";
import {
  MAX_LIMIT,
  MAX_QUERY_LENGTH,
  PAGE_SIZE,
  browseHref,
  hasMoreResults,
  parseBrowseQuery,
  toCardSearch,
  type BrowseQuery,
} from "@/lib/digimon/query";

const base: BrowseQuery = { q: "", color: null, type: null, limit: PAGE_SIZE };

describe("parseBrowseQuery", () => {
  it("falls back to defaults for an empty URL", () => {
    expect(parseBrowseQuery({})).toEqual(base);
  });

  it("trims the search text and cuts it to the maximum length", () => {
    expect(parseBrowseQuery({ q: "  agumon  " }).q).toBe("agumon");
    expect(parseBrowseQuery({ q: "a".repeat(200) }).q).toHaveLength(MAX_QUERY_LENGTH);
  });

  it("matches color and type case-insensitively and returns the canonical spelling", () => {
    const query = parseBrowseQuery({ color: "rEd", type: "digi-egg" });
    expect(query.color).toBe("Red");
    expect(query.type).toBe("Digi-Egg");
  });

  it("ignores values that are not a known color or type", () => {
    const query = parseBrowseQuery({ color: "Pink", type: "Spell" });
    expect(query.color).toBeNull();
    expect(query.type).toBeNull();
  });

  it.each([
    ["48", 48],
    ["24", 24],
    ["5", PAGE_SIZE],
    ["-10", PAGE_SIZE],
    ["abc", PAGE_SIZE],
    ["", PAGE_SIZE],
    ["9999", MAX_LIMIT],
    ["48.9", 48],
  ])("reads limit %j as %i", (limit, expected) => {
    expect(parseBrowseQuery({ limit }).limit).toBe(expected);
  });

  it("uses the first value when a parameter is repeated", () => {
    const query = parseBrowseQuery({ q: ["agumon", "gabumon"], color: ["Blue", "Red"] });
    expect(query.q).toBe("agumon");
    expect(query.color).toBe("Blue");
  });
});

describe("toCardSearch", () => {
  it("leaves unset filters out instead of sending empty strings", () => {
    expect(toCardSearch(base)).toEqual({
      name: undefined,
      color: undefined,
      type: undefined,
      limit: PAGE_SIZE,
    });
  });

  it("maps the search text to the API's name filter", () => {
    expect(toCardSearch({ ...base, q: "agumon", color: "Red", type: "Digimon" })).toMatchObject({
      name: "agumon",
      color: "Red",
      type: "Digimon",
    });
  });
});

describe("browseHref", () => {
  it("is just / when everything is at its default", () => {
    expect(browseHref(base)).toBe("/");
  });

  it("keeps only the non-default values and encodes them", () => {
    expect(browseHref({ q: "metal garurumon", color: "Blue", type: null, limit: 48 })).toBe(
      "/?q=metal+garurumon&color=Blue&limit=48",
    );
  });

  it("round-trips through parseBrowseQuery", () => {
    const query: BrowseQuery = { q: "wargreymon & co", color: "Yellow", type: "Tamer", limit: 72 };
    const url = new URL(browseHref(query), "http://localhost");
    expect(parseBrowseQuery(Object.fromEntries(url.searchParams))).toEqual(query);
  });
});

describe("hasMoreResults", () => {
  it("is false when fewer cards than requested came back", () => {
    expect(hasMoreResults(base, PAGE_SIZE - 1)).toBe(false);
  });

  it("is true when a full page came back", () => {
    expect(hasMoreResults(base, PAGE_SIZE)).toBe(true);
  });

  it("stops at the maximum limit", () => {
    expect(hasMoreResults({ ...base, limit: MAX_LIMIT }, MAX_LIMIT)).toBe(false);
  });
});
