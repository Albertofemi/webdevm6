"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import { cardImageUrl } from "@/lib/digimon/card-utils";

type Props = {
  cardId: string;
  name: string;
  priority?: boolean;
  className?: string;
};

/** Card artwork with a plain fallback tile, because the artwork host is not part of the documented API. */
export function CardImage({ cardId, name, priority = false, className = "" }: Props) {
  const [failed, setFailed] = useState(false);

  // An image can fail before React hydrates, so onError alone would miss it.
  const checkLoaded = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={`${name}: artwork unavailable`}
        className={`grid aspect-[5/7] place-items-center border-2 border-ink bg-screen p-2 text-center font-display text-lg ${className}`}
      >
        {cardId}
      </div>
    );
  }

  return (
    <Image
      ref={checkLoaded}
      src={cardImageUrl(cardId)}
      alt={name}
      width={250}
      height={350}
      unoptimized
      priority={priority}
      onError={() => setFailed(true)}
      className={`aspect-[5/7] w-full border-2 border-ink bg-screen object-cover ${className}`}
    />
  );
}
