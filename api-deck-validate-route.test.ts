// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/digimon/api", () => ({ getCardsByIds: vi.fn() }));

import { POST } from "@/app/api/deck/validate/route";
import { getCardsByIds } from "@/lib/digimon/api";
import { DigimonApiError } from "@/lib/digimon/errors";
import { cardMap, makeCard } from "./helpers";

const lookup = vi.mocked(getCardsByIds);

function post(body: unknown, raw = false) {
  return POST(
    new Request("http://localhost/api/deck/validate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: raw ? String(body) : JSON.stringify(body),
    }),
  );
}

/** 13 different cards: twelve playsets of 4 and one pair = 50 cards. */
const fiftyCards = Array.from({ length: 13 }, (_, index) =>
  makeCard({ id: `T1-${String(index + 1).padStart(3, "0")}`, name: `Mon ${index + 1}` }),
);
const fiftyEntries = fiftyCards.map((card, index) => ({ cardId: card.id, qty: index < 12 ? 4 : 2 }));

beforeEach(() => {
  lookup.mockReset();
  lookup.mockResolvedValue(cardMap(fiftyCards));
});

describe("POST /api/deck/validate", () => {
  it("answers 200 with a legal report for a legal deck", async () => {
    const response = await post({ name: "Rush", entries: fiftyEntries });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.name).toBe("Rush");
    expect(body.report).toMatchObject({ valid: true, mainCount: 50, eggCount: 0, issues: [] });
  });

  it("looks up each card number once, using the trimmed values", async () => {
    await post({ name: "Rush", entries: [{ cardId: " T1-001 ", qty: 4 }] });

    expect(lookup).toHaveBeenCalledWith(["T1-001"]);
  });

  it("answers 200 (not an error) when the deck is illegal, with the reasons", async () => {
    const response = await post({
      name: "Too small",
      entries: [{ cardId: "T1-001", qty: 4 }],
    });

    expect(response.status).toBe(200);
    const { report } = await response.json();
    expect(report.valid).toBe(false);
    expect(report.issues[0].code).toBe("MAIN_DECK_SIZE");
  });

  it("decides card types from the database, not from what the client sends", async () => {
    const response = await post({
      name: "Sneaky",
      entries: [{ cardId: "T1-001", qty: 4, type: "Digi-Egg" }],
    });
    const { report } = await response.json();

    expect(report.eggCount).toBe(0);
    expect(report.mainCount).toBe(4);
  });

  it("flags card numbers the database does not know", async () => {
    const response = await post({ name: "Ghost", entries: [{ cardId: "ZZ9-999", qty: 1 }] });
    const { report } = await response.json();

    expect(report.issues.map((issue: { code: string }) => issue.code)).toContain("UNKNOWN_CARD");
  });

  it("answers 400 for a body that is not JSON", async () => {
    const response = await post("{not json", true);

    expect(response.status).toBe(400);
    expect(lookup).not.toHaveBeenCalled();
  });

  it("answers 400 with field errors for an invalid deck, without calling the card API", async () => {
    const response = await post({ name: "", entries: [] });

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.details.fieldErrors.name).toContain("Give your deck a name");
    expect(body.details.fieldErrors.entries).toContain("Add at least one card");
    expect(lookup).not.toHaveBeenCalled();
  });

  it("answers 400 for a quantity that is not a whole number", async () => {
    const response = await post({ name: "Rush", entries: [{ cardId: "T1-001", qty: 2.5 }] });

    expect(response.status).toBe(400);
  });

  it("passes rate limiting on as 429 and other upstream failures as 502", async () => {
    const entries = [{ cardId: "T1-001", qty: 1 }];

    lookup.mockRejectedValueOnce(new DigimonApiError("busy", 429));
    expect((await post({ name: "Rush", entries })).status).toBe(429);

    lookup.mockRejectedValueOnce(new DigimonApiError("down", 503));
    expect((await post({ name: "Rush", entries })).status).toBe(502);
  });
});
