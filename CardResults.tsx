import Link from "next/link";
import { searchCards } from "@/lib/digimon/api";
import {
  PAGE_SIZE,
  browseHref,
  hasMoreResults,
  toCardSearch,
  type BrowseQuery,
} from "@/lib/digimon/query";
import { CardGrid } from "./CardGrid";

/** Async Server Component: fetches on the server and streams the grid in. */
export async function CardResults({ query }: { query: BrowseQuery }) {
  const cards = await searchCards(toCardSearch(query));

  if (cards.length === 0) {
    return (
      <div className="panel p-6">
        <h2 className="font-display text-2xl">No cards found</h2>
        <p className="mt-2 text-muted">
          Nothing matches that search. Try a shorter name, or set color and type back to “Any”.
        </p>
        <Link href="/" className="btn mt-4">
          Clear the search
        </Link>
      </div>
    );
  }

  return (
    <section aria-label="Search results" className="grid gap-6">
      <p aria-live="polite" className="text-muted">
        Showing {cards.length} {cards.length === 1 ? "card" : "cards"}, sorted by name.
      </p>
      <CardGrid cards={cards} />
      {hasMoreResults(query, cards.length) && (
        <div>
          <Link
            href={browseHref({ ...query, limit: query.limit + PAGE_SIZE })}
            scroll={false}
            className="btn"
          >
            Show {PAGE_SIZE} more
          </Link>
        </div>
      )}
    </section>
  );
}
