"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { ColorDots } from "@/components/ColorDots";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { fetchCardSearch } from "@/lib/api-client";
import type { Card } from "@/lib/digimon/schema";

const MIN_TERM_LENGTH = 2;

export function CardSearchPanel({ onAdd }: { onAdd: (card: Card) => void }) {
  const inputId = useId();
  const [term, setTerm] = useState("");
  const debounced = useDebouncedValue(term.trim(), 300);
  const enabled = debounced.length >= MIN_TERM_LENGTH;

  const search = useQuery({
    queryKey: ["cards", debounced],
    queryFn: ({ signal }) => fetchCardSearch(debounced, signal),
    enabled,
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  });

  return (
    <section aria-labelledby={`${inputId}-title`} className="panel grid content-start gap-4 p-4">
      <h2 id={`${inputId}-title`} className="font-display text-2xl">
        Find cards
      </h2>
      <div className="grid gap-1">
        <label htmlFor={inputId} className="font-semibold">
          Card name
        </label>
        <input
          id={inputId}
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Type at least 2 letters"
          autoComplete="off"
          className="field"
        />
      </div>

      <div aria-live="polite">
        {!enabled && <p className="text-muted">Search by card name to see matching cards.</p>}

        {enabled && search.isPending && <p className="text-muted">Searching…</p>}

        {enabled && search.isError && (
          <div role="alert" className="grid gap-2">
            <p className="text-alert">Could not load cards. {search.error.message}</p>
            <button type="button" onClick={() => search.refetch()} className="btn w-fit">
              Try again
            </button>
          </div>
        )}

        {enabled && search.isSuccess && search.data.length === 0 && (
          <p className="text-muted">No cards match “{debounced}”.</p>
        )}
      </div>

      {enabled && search.isSuccess && search.data.length > 0 && (
        <ul className="grid gap-2">
          {search.data.map((card) => (
            <li
              key={card.id}
              className="flex items-center justify-between gap-3 border-2 border-ink bg-screen px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold">{card.name}</p>
                <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
                  <span className="font-display text-base">{card.id}</span>
                  <ColorDots colors={card.colors} />
                  <span>{card.type}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAdd(card)}
                aria-label={`Add ${card.name} (${card.id})`}
                className="btn shrink-0"
              >
                Add
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
