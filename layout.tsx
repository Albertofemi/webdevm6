import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import "./globals.css";

const pixel = localFont({
  src: "../fonts/PixelifySans.woff2",
  variable: "--font-pixel",
  display: "swap",
  weight: "400 700",
});

export const metadata: Metadata = {
  title: { default: "Digideck", template: "%s | Digideck" },
  description:
    "Browse the Digimon Card Game and check your deck against the construction rules.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={pixel.variable}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-10 focus:bg-ink focus:px-3 focus:py-2 focus:text-screen"
        >
          Skip to content
        </a>
        <header className="border-b-2 border-ink bg-panel">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/" className="font-display text-3xl font-bold leading-none">
              Digideck
            </Link>
            <nav aria-label="Main" className="flex items-center gap-5 font-semibold">
              <Link href="/" className="underline-offset-4 hover:underline">
                Browse cards
              </Link>
              <Link href="/deck" className="btn btn-primary">
                Deck builder
              </Link>
            </nav>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          {children}
        </main>
        <footer className="border-t-2 border-ink bg-panel">
          <p className="mx-auto max-w-6xl px-4 py-4 text-sm text-muted">
            Card data comes from digimoncard.io. This is an unofficial fan project, not affiliated
            with Bandai or Toei Animation.
          </p>
        </footer>
      </body>
    </html>
  );
}
