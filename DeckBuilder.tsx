"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { QueryClient, QueryClientProvider, useMutation } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { ColorDots } from "@/components/ColorDots";
import { postDeckValidation } from "@/lib/api-client";
import { DECK_RULES, validateDeck } from "@/lib/deck/rules";
import { deckSchema, type DeckInput } from "@/lib/deck/schema";
import { normalizeCardId } from "@/lib/digimon/card-utils";
import type { Card } from "@/lib/digimon/schema";
import { CardSearchPanel } from "./CardSearchPanel";
import { ValidationReport } from "./ValidationReport";

/** Buttons stop at 10 copies; the server rule (4) is what actually decides legality. */
const MAX_QTY_IN_UI = 10;

export function DeckBuilder() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <DeckBuilderContent />
    </QueryClientProvider>
  );
}

function DeckBuilderContent() {
  // Card details needed to display the deck; the form itself only stores { cardId, qty }.
  const [knownCards, setKnownCards] = useState<Record<string, Card>>({});

  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<DeckInput>({
    resolver: zodResolver(deckSchema),
    defaultValues: { name: "", entries: [] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "entries" });
  const entries = useWatch({ control, name: "entries" });
  const name = useWatch({ control, name: "name" });

  const validation = useMutation({ mutationFn: postDeckValidation });
  const { reset: resetValidation } = validation;

  // A result only describes the deck it was computed for.
  const signature = JSON.stringify([name, entries]);
  useEffect(() => {
    resetValidation();
  }, [signature, resetValidation]);

  // Live counters reuse the same pure rule function the server runs.
  const cardsById = useMemo(() => new Map(Object.entries(knownCards)), [knownCards]);
  const counts = useMemo(() => validateDeck(entries ?? [], cardsById), [entries, cardsById]);

  function setQty(index: number, qty: number) {
    const clamped = Math.min(Math.max(qty, 1), MAX_QTY_IN_UI);
    setValue(`entries.${index}.qty`, clamped, { shouldDirty: true });
  }

  function addCard(card: Card) {
    const id = normalizeCardId(card.id);
    setKnownCards((previous) => ({ ...previous, [id]: card }));

    const current = getValues("entries");
    const index = current.findIndex((entry) => normalizeCardId(entry.cardId) === id);
    if (index === -1) append({ cardId: card.id, qty: 1 });
    else setQty(index, current[index].qty + 1);
  }

  const onSubmit = handleSubmit((values) => validation.mutate(values));
  const entriesError = errors.entries?.root?.message ?? errors.entries?.message;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <CardSearchPanel onAdd={addCard} />

      <form onSubmit={onSubmit} noValidate className="panel grid content-start gap-4 p-4">
        <h2 className="font-display text-2xl">Your deck</h2>

        <div className="grid gap-1">
          <label htmlFor="deck-name" className="font-semibold">
            Deck name
          </label>
          <input
            id="deck-name"
            type="text"
            autoComplete="off"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "deck-name-error" : undefined}
            className="field"
            {...register("name")}
          />
          {errors.name && (
            <p id="deck-name-error" role="alert" className="text-alert">
              {errors.name.message}
            </p>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-3 text-center">
          <Counter
            label="Main deck"
            value={counts.mainCount}
            target={DECK_RULES.mainDeckSize}
            over={counts.mainCount > DECK_RULES.mainDeckSize}
          />
          <Counter
            label="Digi-Egg deck"
            value={counts.eggCount}
            target={DECK_RULES.maxEggDeckSize}
            over={counts.eggCount > DECK_RULES.maxEggDeckSize}
          />
        </dl>

        {fields.length === 0 ? (
          <p className="text-muted">No cards yet. Search on the left and press Add.</p>
        ) : (
          <ul className="grid gap-2" aria-label="Cards in your deck">
            {fields.map((field, index) => {
              const card = knownCards[normalizeCardId(field.cardId)];
              const qty = entries?.[index]?.qty ?? field.qty;
              const label = card ? `${card.name} (${card.id})` : field.cardId;
              return (
                <li
                  key={field.id}
                  className="flex items-center justify-between gap-3 border-2 border-ink bg-screen px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{card?.name ?? field.cardId}</p>
                    <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
                      <span className="font-display text-base">{field.cardId}</span>
                      {card && <ColorDots colors={card.colors} />}
                      {card && <span>{card.type}</span>}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      className="btn px-3"
                      aria-label={`Remove one copy of ${label}`}
                      disabled={qty <= 1}
                      onClick={() => setQty(index, qty - 1)}
                    >
                      −
                    </button>
                    <span
                      aria-label={`Copies of ${label}`}
                      className="min-w-8 text-center font-display text-xl"
                    >
                      {qty}
                    </span>
                    <button
                      type="button"
                      className="btn px-3"
                      aria-label={`Add one copy of ${label}`}
                      disabled={qty >= MAX_QTY_IN_UI}
                      onClick={() => setQty(index, qty + 1)}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      className="btn"
                      aria-label={`Remove ${label} from the deck`}
                      onClick={() => remove(index)}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {entriesError && (
          <p role="alert" className="text-alert">
            {entriesError}
          </p>
        )}

        <button type="submit" className="btn btn-primary w-fit" disabled={validation.isPending}>
          {validation.isPending ? "Checking…" : "Check deck"}
        </button>

        {validation.isError && (
          <p role="alert" className="text-alert">
            Could not check the deck. {validation.error.message}
          </p>
        )}
        {validation.isSuccess && <ValidationReport report={validation.data} />}
      </form>
    </div>
  );
}

function Counter({
  label,
  value,
  target,
  over,
}: {
  label: string;
  value: number;
  target: number;
  over: boolean;
}) {
  return (
    <div className="border-2 border-ink bg-screen px-2 py-2">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`font-display text-3xl ${over ? "text-alert" : ""}`}>
        {value}/{target}
      </dd>
    </div>
  );
}
