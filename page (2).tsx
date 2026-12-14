import type { Metadata } from "next";
import { DeckBuilder } from "@/components/deck/DeckBuilder";

export const metadata: Metadata = {
  title: "Deck builder",
  description: "Pick cards, set quantities and check your deck against the build rules.",
};

export default function DeckPage() {
  return (
    <div className="grid gap-6">
      <header className="grid gap-2">
        <h1 className="font-display text-4xl font-bold">Deck builder</h1>
        <p className="max-w-prose text-muted">
          Search for cards, add them to your deck, then check it. The server looks every card up
          again, so the result never depends on what the browser claims.
        </p>
      </header>
      <DeckBuilder />
    </div>
  );
}
