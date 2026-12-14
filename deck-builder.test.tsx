import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DeckBuilder } from "@/components/deck/DeckBuilder";
import { ValidationReport } from "@/components/deck/ValidationReport";
import type { DeckReport } from "@/lib/deck/schema";
import { makeCard } from "./helpers";

const agumon = makeCard({ id: "BT1-010", name: "Agumon", colors: ["Red"] });
const gabumon = makeCard({ id: "BT1-054", name: "Gabumon", colors: ["Blue"] });
const botamon = makeCard({ id: "BT1-001", name: "Botamon", type: "Digi-Egg", colors: ["Red"] });

const legalReport: DeckReport = {
  valid: true,
  mainCount: 50,
  eggCount: 5,
  issues: [],
  byType: { Digimon: 50, "Digi-Egg": 5 },
  colors: ["Blue", "Red"],
};
const illegalReport: DeckReport = {
  valid: false,
  mainCount: 2,
  eggCount: 0,
  issues: [{ code: "MAIN_DECK_SIZE", message: "The main deck has 2 cards; it must have exactly 50." }],
  byType: { Digimon: 2 },
  colors: ["Red"],
};

type Handlers = {
  search?: () => Response;
  validate?: (body: unknown) => Response;
};

/** Stands in for our own Route Handlers: the browser code only ever talks to /api/*. */
function stubApi({ search, validate }: Handlers = {}) {
  const spy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.startsWith("/api/cards")) {
      return search ? search() : Response.json({ cards: [agumon, gabumon, botamon] });
    }
    if (url === "/api/deck/validate") {
      const body = JSON.parse(String(init?.body));
      return validate ? validate(body) : Response.json({ name: body.name, report: illegalReport });
    }
    throw new Error(`Unexpected request to ${url}`);
  });
  vi.stubGlobal("fetch", spy);
  return spy;
}

const callsTo = (spy: ReturnType<typeof stubApi>, prefix: string) =>
  spy.mock.calls.filter(([url]) => String(url).startsWith(prefix));

async function searchFor(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.type(screen.getByLabelText("Card name"), text);
}

async function addCard(user: ReturnType<typeof userEvent.setup>, label: string) {
  await user.click(await screen.findByRole("button", { name: `Add ${label}` }));
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("DeckBuilder: searching", () => {
  it("shows matching cards after the user stops typing", async () => {
    const api = stubApi();
    const user = userEvent.setup();
    render(<DeckBuilder />);

    await searchFor(user, "agu");

    expect(await screen.findByText("Agumon")).toBeInTheDocument();
    expect(screen.getByText("Gabumon")).toBeInTheDocument();
    expect(String(callsTo(api, "/api/cards").at(-1)?.[0])).toContain("q=agu");
  });

  it("does not search until there are at least two letters", async () => {
    const api = stubApi();
    const user = userEvent.setup();
    render(<DeckBuilder />);

    await searchFor(user, "a");
    await new Promise((resolve) => setTimeout(resolve, 450));

    expect(callsTo(api, "/api/cards")).toHaveLength(0);
    expect(screen.getByText(/search by card name/i)).toBeInTheDocument();
  });

  it("says so when nothing matches", async () => {
    stubApi({ search: () => Response.json({ cards: [] }) });
    const user = userEvent.setup();
    render(<DeckBuilder />);

    await searchFor(user, "zzz");

    expect(await screen.findByText(/no cards match/i)).toBeInTheDocument();
  });

  it("shows the server's explanation when the search fails, and can retry", async () => {
    // The query client retries a failed search once by itself, so the first two attempts fail.
    let attempts = 0;
    stubApi({
      search: () =>
        ++attempts <= 2
          ? Response.json({ error: "The Digimon card API is rate limiting requests." }, { status: 429 })
          : Response.json({ cards: [agumon] }),
    });
    const user = userEvent.setup();
    render(<DeckBuilder />);

    await searchFor(user, "agu");
    const alert = await screen.findByRole("alert", {}, { timeout: 4000 });
    expect(alert).toHaveTextContent(/rate limiting/i);

    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Agumon")).toBeInTheDocument();
  });
});

describe("DeckBuilder: building the deck", () => {
  it("adds a card once and raises its quantity when it is added again", async () => {
    stubApi();
    const user = userEvent.setup();
    render(<DeckBuilder />);
    await searchFor(user, "agu");

    await addCard(user, "Agumon (BT1-010)");
    expect(screen.getByLabelText("Copies of Agumon (BT1-010)")).toHaveTextContent("1");

    await addCard(user, "Agumon (BT1-010)");
    expect(screen.getAllByLabelText("Copies of Agumon (BT1-010)")).toHaveLength(1);
    expect(screen.getByLabelText("Copies of Agumon (BT1-010)")).toHaveTextContent("2");
  });

  it("keeps the live counters in step, counting Digi-Eggs separately", async () => {
    stubApi();
    const user = userEvent.setup();
    render(<DeckBuilder />);
    await searchFor(user, "bo");

    await addCard(user, "Agumon (BT1-010)");
    await addCard(user, "Agumon (BT1-010)");
    await addCard(user, "Botamon (BT1-001)");

    expect(screen.getByText("Main deck").nextElementSibling).toHaveTextContent("2/50");
    expect(screen.getByText("Digi-Egg deck").nextElementSibling).toHaveTextContent("1/5");
  });

  it("changes quantity with the + and − buttons and never goes below one", async () => {
    stubApi();
    const user = userEvent.setup();
    render(<DeckBuilder />);
    await searchFor(user, "agu");
    await addCard(user, "Agumon (BT1-010)");

    const minus = screen.getByRole("button", { name: /remove one copy of agumon/i });
    expect(minus).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /add one copy of agumon/i }));
    await user.click(screen.getByRole("button", { name: /add one copy of agumon/i }));
    expect(screen.getByLabelText("Copies of Agumon (BT1-010)")).toHaveTextContent("3");

    await user.click(minus);
    expect(screen.getByLabelText("Copies of Agumon (BT1-010)")).toHaveTextContent("2");
  });

  it("removes a card from the deck", async () => {
    stubApi();
    const user = userEvent.setup();
    render(<DeckBuilder />);
    await searchFor(user, "agu");
    await addCard(user, "Agumon (BT1-010)");

    await user.click(screen.getByRole("button", { name: /remove agumon \(bt1-010\) from the deck/i }));

    expect(screen.queryByLabelText("Copies of Agumon (BT1-010)")).not.toBeInTheDocument();
    expect(screen.getByText(/no cards yet/i)).toBeInTheDocument();
  });
});

describe("DeckBuilder: checking the deck", () => {
  it("explains what is missing and does not call the server for an empty form", async () => {
    const api = stubApi();
    const user = userEvent.setup();
    render(<DeckBuilder />);

    await user.click(screen.getByRole("button", { name: "Check deck" }));

    expect(await screen.findByText("Give your deck a name")).toBeInTheDocument();
    expect(screen.getByText("Add at least one card")).toBeInTheDocument();
    expect(callsTo(api, "/api/deck/validate")).toHaveLength(0);
  });

  it("treats a name made only of spaces as missing", async () => {
    const api = stubApi();
    const user = userEvent.setup();
    render(<DeckBuilder />);
    await searchFor(user, "agu");
    await addCard(user, "Agumon (BT1-010)");

    await user.type(screen.getByLabelText("Deck name"), "   ");
    await user.click(screen.getByRole("button", { name: "Check deck" }));

    expect(await screen.findByText("Give your deck a name")).toBeInTheDocument();
    expect(callsTo(api, "/api/deck/validate")).toHaveLength(0);
  });

  it("sends only card numbers and quantities, then shows the problems the server found", async () => {
    const api = stubApi();
    const user = userEvent.setup();
    render(<DeckBuilder />);
    await searchFor(user, "agu");
    await addCard(user, "Agumon (BT1-010)");
    await addCard(user, "Agumon (BT1-010)");
    await user.type(screen.getByLabelText("Deck name"), "  Rush  ");

    await user.click(screen.getByRole("button", { name: "Check deck" }));

    expect(await screen.findByText("1 problem to fix")).toBeInTheDocument();
    expect(screen.getByText(/must have exactly 50/i)).toBeInTheDocument();

    const [, init] = callsTo(api, "/api/deck/validate")[0];
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      name: "Rush",
      entries: [{ cardId: "BT1-010", qty: 2 }],
    });
  });

  it("congratulates a legal deck", async () => {
    stubApi({ validate: (body) => Response.json({ name: (body as { name: string }).name, report: legalReport }) });
    const user = userEvent.setup();
    render(<DeckBuilder />);
    await searchFor(user, "agu");
    await addCard(user, "Agumon (BT1-010)");
    await user.type(screen.getByLabelText("Deck name"), "Rush");

    await user.click(screen.getByRole("button", { name: "Check deck" }));

    expect(await screen.findByText("This deck is legal")).toBeInTheDocument();
  });

  it("removes an old result as soon as the deck changes", async () => {
    stubApi();
    const user = userEvent.setup();
    render(<DeckBuilder />);
    await searchFor(user, "agu");
    await addCard(user, "Agumon (BT1-010)");
    await user.type(screen.getByLabelText("Deck name"), "Rush");
    await user.click(screen.getByRole("button", { name: "Check deck" }));
    await screen.findByText("1 problem to fix");

    await addCard(user, "Gabumon (BT1-054)");

    await waitFor(() => expect(screen.queryByText("1 problem to fix")).not.toBeInTheDocument());
  });

  it("tells the user when the check itself fails", async () => {
    stubApi({ validate: () => Response.json({ error: "The Digimon card API is down." }, { status: 502 }) });
    const user = userEvent.setup();
    render(<DeckBuilder />);
    await searchFor(user, "agu");
    await addCard(user, "Agumon (BT1-010)");
    await user.type(screen.getByLabelText("Deck name"), "Rush");

    await user.click(screen.getByRole("button", { name: "Check deck" }));

    expect(await screen.findByText(/could not check the deck/i)).toHaveTextContent("The Digimon card API is down.");
  });
});

describe("ValidationReport", () => {
  it("uses the singular for one problem and the plural for several", () => {
    const { rerender } = render(<ValidationReport report={illegalReport} />);
    expect(screen.getByRole("heading", { name: "1 problem to fix" })).toBeInTheDocument();

    rerender(
      <ValidationReport
        report={{
          ...illegalReport,
          issues: [...illegalReport.issues, { code: "UNKNOWN_CARD", message: "ZZ9-999 was not found in the card database." }],
        }}
      />,
    );
    expect(screen.getByRole("heading", { name: "2 problems to fix" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("lists no problems for a legal deck and shows the breakdown", () => {
    render(<ValidationReport report={legalReport} />);

    expect(screen.getByRole("heading", { name: "This deck is legal" })).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
    expect(screen.getByText(/main deck 50, digi-egg deck 5/i)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Blue" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Red" })).toBeInTheDocument();
  });
});
