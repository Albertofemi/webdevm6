import type { Card } from "@/lib/digimon/schema";
import { CardTile } from "./CardTile";

export function CardGrid({ cards }: { cards: readonly Card[] }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {cards.map((card) => (
        <li key={card.id}>
          <CardTile card={card} />
        </li>
      ))}
    </ul>
  );
}

export function CardGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <ul
      aria-hidden="true"
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6"
    >
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="panel aspect-[5/8] motion-safe:animate-pulse" />
      ))}
    </ul>
  );
}
