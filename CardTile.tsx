import Link from "next/link";
import type { Card } from "@/lib/digimon/schema";
import { CardImage } from "./CardImage";
import { ColorDots } from "./ColorDots";

export function CardTile({ card }: { card: Card }) {
  const stats = [
    card.level !== null ? `Lv. ${card.level}` : null,
    card.playCost !== null ? `Cost ${card.playCost}` : null,
    card.dp !== null ? `${card.dp} DP` : null,
  ].filter(Boolean);

  return (
    <Link
      href={`/cards/${encodeURIComponent(card.id)}`}
      className="panel group flex h-full flex-col gap-2 p-2 hover:translate-x-px hover:translate-y-px hover:shadow-pixel-sm"
    >
      <CardImage cardId={card.id} name={card.name} />
      <div className="flex flex-1 flex-col gap-1 px-1 pb-1">
        <p className="font-display text-base leading-tight text-muted">{card.id}</p>
        <h3 className="line-clamp-2 font-semibold leading-snug">{card.name}</h3>
        <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-sm">
          <ColorDots colors={card.colors} />
          <span>{card.type}</span>
          {stats.length > 0 && <span className="text-muted">{stats.join(", ")}</span>}
        </div>
      </div>
    </Link>
  );
}
