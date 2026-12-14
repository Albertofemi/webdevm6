import { Suspense } from "react";
import { CardGridSkeleton } from "@/components/CardGrid";
import { CardResults } from "@/components/CardResults";
import { FilterForm } from "@/components/FilterForm";
import { parseBrowseQuery } from "@/lib/digimon/query";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <div className="grid gap-6">
      <header className="grid gap-2">
        <h1 className="font-display text-4xl font-bold">Card browser</h1>
        <p className="max-w-prose text-muted">
          Search the Digimon Card Game by name, color or type. Open a card to read its full text,
          then build a deck from the ones you like.
        </p>
      </header>
      <Suspense fallback={<CardGridSkeleton />}>
        <Browse searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** Reads the URL (a request-time API), so it lives inside Suspense. */
async function Browse({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const query = parseBrowseQuery(await searchParams);
  return (
    <>
      <FilterForm query={query} />
      <Suspense fallback={<CardGridSkeleton />}>
        <CardResults query={query} />
      </Suspense>
    </>
  );
}
