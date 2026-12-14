// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

import {
  DigimonApiError,
  buildSearchUrl,
  fetchCards,
  getCard,
  getCardsByIds,
  searchCards,
} from "@/lib/digimon/api";
import { rawApiCard } from "./helpers";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

function stubFetch(handler: (url: string) => Response | Promise<Response>) {
  const spy = vi.fn(async (input: RequestInfo | URL) => handler(String(input)));
  vi.stubGlobal("fetch", spy);
  return spy;
}

const requestedIds = (url: string) => (new URL(url).searchParams.get("card") ?? "").split(",");

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("buildSearchUrl", () => {
  it("always limits the search to the main card game and sorts by name", () => {
    const params = new URL(buildSearchUrl({})).searchParams;

    expect(params.get("series")).toBe("Digimon Card Game");
    expect(params.get("sort")).toBe("name");
    expect(params.get("sortdirection")).toBe("asc");
  });

  it("maps our filters onto the API's parameter names", () => {
    const params = new URL(
      buildSearchUrl({ name: "metal garurumon", color: "Blue", type: "Digimon", limit: 12 }),
    ).searchParams;

    expect(params.get("n")).toBe("metal garurumon");
    expect(params.get("color")).toBe("Blue");
    expect(params.get("type")).toBe("Digimon");
    expect(params.get("limit")).toBe("12");
  });

  it("joins several card numbers with commas and leaves unset filters out", () => {
    const params = new URL(buildSearchUrl({ cardIds: ["BT1-010", "BT4-016"] })).searchParams;

    expect(params.get("card")).toBe("BT1-010,BT4-016");
    expect(params.has("n")).toBe(false);
    expect(params.has("color")).toBe(false);
    expect(params.has("limit")).toBe(false);
  });
});

describe("fetchCards", () => {
  it("returns validated, normalised cards", async () => {
    stubFetch(() => json([rawApiCard()]));
    const result = await fetchCards("https://example.test/search");

    expect(result).toMatchObject({ ok: true });
    expect(result.ok && result.cards[0]).toMatchObject({ id: "BT4-016", playCost: 8 });
  });

  it("treats the API's 400 'No cards found' as an empty result, not an error", async () => {
    stubFetch(() => json({ error: "No cards found for this search." }, 400));

    expect(await fetchCards("https://example.test/search")).toEqual({ ok: true, cards: [] });
  });

  it("reports any other 400 as a failure", async () => {
    stubFetch(() => json({ error: "No search parameters provided." }, 400));
    const result = await fetchCards("https://example.test/search");

    expect(result).toMatchObject({ ok: false, status: 400 });
  });

  it("reports rate limiting with status 429", async () => {
    stubFetch(() => new Response("slow down", { status: 429 }));
    const result = await fetchCards("https://example.test/search");

    expect(result).toMatchObject({ ok: false, status: 429 });
    expect(!result.ok && result.message).toMatch(/rate limit/i);
  });

  it("reports server errors with their status", async () => {
    stubFetch(() => new Response("boom", { status: 503 }));

    expect(await fetchCards("https://example.test/search")).toMatchObject({
      ok: false,
      status: 503,
    });
  });

  it("reports a network failure without a status", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));

    expect(await fetchCards("https://example.test/search")).toMatchObject({
      ok: false,
      status: null,
    });
  });

  it("rejects a response that is not a list", async () => {
    stubFetch(() => json({ cards: [] }));

    expect(await fetchCards("https://example.test/search")).toMatchObject({ ok: false });
  });

  it("rejects a 200 response whose body is not JSON", async () => {
    stubFetch(() => new Response("<html>oops</html>", { status: 200 }));

    expect(await fetchCards("https://example.test/search")).toMatchObject({ ok: false });
  });

  it("drops malformed records, keeps the valid ones and logs how many it dropped", async () => {
    stubFetch(() => json([rawApiCard(), { name: "No id or type" }, rawApiCard({ id: "BT1-010" })]));
    const result = await fetchCards("https://example.test/search");

    expect(result.ok && result.cards.map((card) => card.id)).toEqual(["BT4-016", "BT1-010"]);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("1 malformed"));
  });
});

describe("searchCards", () => {
  it("throws a DigimonApiError that keeps the HTTP status", async () => {
    stubFetch(() => new Response("slow down", { status: 429 }));

    await expect(searchCards({ name: "agumon" })).rejects.toMatchObject({
      name: "DigimonApiError",
      status: 429,
    });
    await expect(searchCards({ name: "agumon" })).rejects.toBeInstanceOf(DigimonApiError);
  });

  it("returns an empty list when nothing matches", async () => {
    stubFetch(() => json({ error: "No cards found for this search." }, 400));

    expect(await searchCards({ name: "zzzz" })).toEqual([]);
  });
});

describe("getCard", () => {
  it("returns the card whose number matches, ignoring case", async () => {
    stubFetch(() => json([rawApiCard({ id: "BT4-017", name: "Other" }), rawApiCard()]));

    expect((await getCard("bt4-016"))?.name).toBe("Aldamon");
  });

  it("returns null when the API finds nothing", async () => {
    stubFetch(() => json({ error: "No cards found for this search." }, 400));

    expect(await getCard("XX9-999")).toBeNull();
  });

  it("returns null when the API only finds other cards", async () => {
    stubFetch(() => json([rawApiCard({ id: "BT4-017" })]));

    expect(await getCard("BT4-016")).toBeNull();
  });

  it("does not call the API for a blank card number", async () => {
    const spy = stubFetch(() => json([]));

    expect(await getCard("   ")).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });

  it("lets API failures through as errors, so the page can show an error state", async () => {
    stubFetch(() => new Response("boom", { status: 500 }));

    await expect(getCard("BT4-016")).rejects.toMatchObject({ status: 500 });
  });
});

describe("getCardsByIds", () => {
  it("does nothing for an empty list", async () => {
    const spy = stubFetch(() => json([]));

    expect((await getCardsByIds([])).size).toBe(0);
    expect(spy).not.toHaveBeenCalled();
  });

  it("splits long lists into batches of 10 to respect the rate limit", async () => {
    const ids = Array.from({ length: 25 }, (_, index) => `T1-${String(index).padStart(3, "0")}`);
    const spy = stubFetch(() => json([]));
    await getCardsByIds(ids);

    const batches = spy.mock.calls.map(([url]) => requestedIds(String(url)).length);
    expect(batches.sort((a, b) => b - a)).toEqual([10, 10, 5]);
  });

  it("asks for each card number once, however it was written", async () => {
    const spy = stubFetch(() => json([]));
    await getCardsByIds(["bt1-010", "BT1-010", " BT1-010 "]);

    expect(spy).toHaveBeenCalledTimes(1);
    expect(requestedIds(String(spy.mock.calls[0][0]))).toEqual(["BT1-010"]);
  });

  it("keys the result by upper-case card number and keeps the first of duplicate prints", async () => {
    stubFetch(() =>
      json([
        rawApiCard({ id: "BT1-010", name: "Agumon" }),
        rawApiCard({ id: "BT1-010", name: "Agumon (alt art)" }),
      ]),
    );
    const cards = await getCardsByIds(["bt1-010", "ZZ9-999"]);

    expect([...cards.keys()]).toEqual(["BT1-010"]);
    expect(cards.get("BT1-010")?.name).toBe("Agumon");
  });

  it("fails as a whole if one batch fails, instead of returning a partial deck check", async () => {
    let calls = 0;
    stubFetch(() => (++calls === 2 ? new Response("boom", { status: 502 }) : json([])));
    const ids = Array.from({ length: 15 }, (_, index) => `T1-${String(index).padStart(3, "0")}`);

    await expect(getCardsByIds(ids)).rejects.toMatchObject({ status: 502 });
  });
});
