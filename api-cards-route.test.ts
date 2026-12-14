// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/digimon/api", () => ({ searchCards: vi.fn() }));

import { GET } from "@/app/api/cards/route";
import { searchCards } from "@/lib/digimon/api";
import { DigimonApiError } from "@/lib/digimon/errors";
import { makeCard } from "./helpers";

const search = vi.mocked(searchCards);
const get = (query = "") => GET(new Request(`http://localhost/api/cards${query}`));

beforeEach(() => {
  search.mockReset();
  search.mockResolvedValue([]);
});

describe("GET /api/cards", () => {
  it("returns the cards as JSON with a cache header", async () => {
    search.mockResolvedValue([makeCard({ id: "BT1-010", name: "Agumon" })]);
    const response = await get("?q=agu");

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("s-maxage");
    const body = await response.json();
    expect(body.cards).toHaveLength(1);
    expect(body.cards[0]).toMatchObject({ id: "BT1-010", name: "Agumon" });
  });

  it("passes the filters on and turns the limit into a number", async () => {
    await get("?q=agumon&color=Red&type=Digimon&limit=7");

    expect(search).toHaveBeenCalledWith({ name: "agumon", color: "Red", type: "Digimon", limit: 7 });
  });

  it("uses a default limit of 12 and ignores empty parameters", async () => {
    await get("?q=&color=");

    expect(search).toHaveBeenCalledWith({
      name: undefined,
      color: undefined,
      type: undefined,
      limit: 12,
    });
  });

  it("trims the search text", async () => {
    await get("?q=%20%20agumon%20");

    expect(search).toHaveBeenCalledWith(expect.objectContaining({ name: "agumon" }));
  });

  it("rejects an unknown color with a 400 that names the field, and never calls the API", async () => {
    const response = await get("?color=Pink");

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.details.fieldErrors).toHaveProperty("color");
    expect(search).not.toHaveBeenCalled();
  });

  it.each(["0", "51", "-1", "abc", "2.5"])("rejects the limit %s", async (limit) => {
    expect((await get(`?limit=${limit}`)).status).toBe(400);
    expect(search).not.toHaveBeenCalled();
  });

  it("rejects an over-long search text", async () => {
    expect((await get(`?q=${"a".repeat(51)}`)).status).toBe(400);
  });

  it("answers 429 with Retry-After when the card API is rate limiting us", async () => {
    search.mockRejectedValue(new DigimonApiError("busy", 429));
    const response = await get("?q=agu");

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("10");
  });

  it("answers 502 when the card API fails", async () => {
    search.mockRejectedValue(new DigimonApiError("boom", 500));
    const response = await get("?q=agu");

    expect(response.status).toBe(502);
    expect((await response.json()).error).toBe("boom");
  });

  it("answers 500 for unexpected errors without leaking details", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    search.mockRejectedValue(new Error("secret internals"));
    const response = await get("?q=agu");

    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("secret");
  });
});
