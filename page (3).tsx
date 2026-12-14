import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CardImage } from "@/components/CardImage";
import { ColorDots } from "@/components/ColorDots";
import { getCard } from "@/lib/digimon/api";
import { cardIdSchema, type Card } from "@/lib/digimon/schema";

export async function generateMetadata({
  params,
}: PageProps<"/cards/[id]">): Promise<Metadata> {
  const { id } = await params;
  const parsed = cardIdSchema.safeParse(id);
  const card = parsed.success ? await getCard(parsed.data) : null;
  if (!card) return { title: "Card not found" };
  return {
    title: `${card.name} (${card.id})`,
    description: `${card.type} card ${card.id}: ${card.name}.`,
  };
}

export default function CardPage({ params }: PageProps<"/cards/[id]">) {
  return (
    <div className="grid gap-6">
      <Link href="/" className="w-fit underline underline-offset-4">
        Back to the card browser
      </Link>
      <Suspense fallback={<CardDetailSkeleton />}>
        <CardDetail params={params} />
      </Suspense>
    </div>
  );
}

async function CardDetail({ params }: { params: PageProps<"/cards/[id]">["params"] }) {
  const { id } = await params;
  const parsed = cardIdSchema.safeParse(id);
  if (!parsed.success) notFound();

  const card = await getCard(parsed.data);
  if (!card) notFound();

  return (
    <article className="grid gap-8 md:grid-cols-[minmax(0,18rem)_1fr]">
      <CardImage cardId={card.id} name={card.name} priority />
      <div className="grid content-start gap-6">
        <header className="grid gap-2">
          <p className="font-display text-xl text-muted">{card.id}</p>
          <h1 className="font-display text-4xl font-bold leading-tight">{card.name}</h1>
          <p className="flex flex-wrap items-center gap-2">
            <ColorDots colors={card.colors} />
            <span className="font-semibold">{card.type}</span>
          </p>
        </header>

        <Stats card={card} />

        <Effect title="Main effect" text={card.mainEffect} />
        <Effect title="Source effect" text={card.sourceEffect} />
        <Effect title="Alt effect" text={card.altEffect} />

        {card.setNames.length > 0 && (
          <section className="grid gap-1">
            <h2 className="font-display text-2xl">Found in</h2>
            <ul className="list-inside list-disc">
              {card.setNames.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </section>
        )}

        <Link href="/deck" className="btn btn-primary w-fit">
          Open the deck builder
        </Link>
      </div>
    </article>
  );
}

function Stats({ card }: { card: Card }) {
  const rows: [string, string | number | null][] = [
    ["Level", card.level],
    ["Play cost", card.playCost],
    ["DP", card.dp],
    ["Attribute", card.attribute],
    ["Digi-type", card.digiTypes.length ? card.digiTypes.join(", ") : null],
    ["Rarity", card.rarity],
  ];
  const present = rows.filter(([, value]) => value !== null);
  if (present.length === 0) return null;

  return (
    <dl className="panel grid grid-cols-2 gap-x-6 gap-y-3 p-4 sm:grid-cols-3">
      {present.map(([label, value]) => (
        <div key={label}>
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="font-display text-xl">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Effect({ title, text }: { title: string; text: string | null }) {
  if (!text) return null;
  return (
    <section className="grid gap-1">
      <h2 className="font-display text-2xl">{title}</h2>
      <p className="max-w-prose whitespace-pre-line leading-relaxed">{text}</p>
    </section>
  );
}

function CardDetailSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-8 md:grid-cols-[minmax(0,18rem)_1fr]">
      <div className="panel aspect-[5/7] motion-safe:animate-pulse" />
      <div className="grid content-start gap-4">
        <div className="panel h-10 motion-safe:animate-pulse" />
        <div className="panel h-28 motion-safe:animate-pulse" />
        <div className="panel h-40 motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
