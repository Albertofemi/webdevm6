# Digideck: a Digimon Card Game deck builder

**M6 · Final Boss: Next.js** (U6, The Next.js framework). A Next.js 16 app (App Router) that combines
Server Components, a dynamic route and its own Route Handlers.

- **Production URL:** _add the Vercel URL here after deploying (bonus)_
- **Card data:** [digimoncard.io public API](https://digimoncard.io/api-documentation) (free, no key)

## What it does

1. **Card browser** (`/`): search cards by name, color and type. Rendered on the server.
2. **Card page** (`/cards/BT4-016`): one card with its stats and effect text. This is the dynamic route.
3. **Deck builder** (`/deck`): search cards, add them to a deck, change quantities, then press
   _Check deck_. The server checks the deck against the build rules and explains every problem.

## Where each requirement lives

| Requirement | Where |
| --- | --- |
| Server Components | `src/app/page.tsx`, `src/components/CardResults.tsx`: async components that fetch on the server and stream in |
| Dynamic route | `src/app/cards/[id]/page.tsx` (`await params`, `notFound()`, `generateMetadata`) |
| Own Route Handlers (mini-API) | `src/app/api/cards/route.ts` (GET) and `src/app/api/deck/validate/route.ts` (POST) |
| Client Components (only where needed) | `src/components/deck/*` (form and search), `src/components/CardImage.tsx` |
| Error and empty states | `src/app/error.tsx`, `src/app/not-found.tsx`, `Suspense` skeletons, "no results" states |
| From M2 | `fetch` + `async`/`await` against a public API, loading and error states |
| From M3 | React 19 components, props, state, effects and a custom hook (`useDebouncedValue`) |
| From M4 | React Hook Form + Zod (`zodResolver`), TanStack Query v5, `safeParse` on API responses |
| From M5 | Tailwind CSS v4 (`@theme`, design tokens, dark mode with `prefers-color-scheme`) |
| Extra (U7) | Vitest + React Testing Library, see [Testing](#testing) |

## Run it

Needs Node.js 20.9 or newer.

```powershell
npm install
npm run dev        # http://localhost:3000
npm test           # Vitest, one run
npm run typecheck  # tsc --noEmit
npm run lint       # ESLint
npm run build      # production build
npm start          # serve the production build
```

Optional environment variable (not needed for normal use):

| Name | Purpose |
| --- | --- |
| `DIGIMON_API_BASE_URL` | Points the app at another server that speaks the same API, for example a local stand-in. Defaults to `https://digimoncard.io/api-public`. |

## How it works

```
Browser                          Next.js server                          digimoncard.io
-------                          --------------                          --------------
GET /?q=agumon          ──►  page.tsx (Server Component)
                              └─ CardResults ── searchCards() ──────────►  GET /search?n=agumon
                                                 (use cache, 1 hour)  ◄──  JSON array
GET /cards/BT4-016      ──►  cards/[id]/page.tsx ── getCard() ──────────►  GET /search?card=BT4-016

type in the search box  ──►  GET /api/cards?q=agu  (Route Handler) ─────►  (same cached lookup)
press "Check deck"      ──►  POST /api/deck/validate (Route Handler)
                              ├─ deckSchema (Zod): shape of the request
                              ├─ getCardsByIds(): look the cards up again, 10 per request
                              └─ validateDeck(): pure rule check ──► { valid, issues, counts }
```

```
src/
  app/                 routes: pages, Route Handlers, error and not-found
  components/          UI (server by default; deck/ and CardImage are client)
  lib/digimon/         API client, Zod schemas, query parsing, helpers
  lib/deck/            deck schema (shared) and the pure rules
  lib/api-client.ts    browser-side calls to our own /api routes
  hooks/               useDebouncedValue
  fonts/               Pixelify Sans (SIL Open Font License, see the licence file next to it)
tests/                 Vitest tests
```

### Design decisions

- **Server first.** Pages are Server Components. `"use client"` is only on the interactive deck builder
  and the image with a fallback.
- **Cache Components.** This project uses Next.js 16 Cache Components (`cacheComponents: true`). Anything that
  reads the URL (`searchParams`, `params`) sits inside `<Suspense>`, so the page shell is sent immediately and
  the data streams in. Upstream requests are cached with `"use cache"` and `cacheLife("hours")`.
- **Failures are returned as values across the cache boundary.** Errors thrown inside a `"use cache"`
  function lose their class and `status`. `fetchCards()` therefore returns `{ ok: false, status }`, and
  the caller turns that into a `DigimonApiError` outside the cache. Failures are cached for one second only.
- **One Zod schema for the form and the server.** `deckSchema` validates the form in the browser and the
  request body in the Route Handler.
- **The server does not trust the browser.** The browser sends only `{ cardId, qty }`. Card types come from
  the card database, so a tampered request cannot claim that a card is a Digi-Egg.
- **Lenient pages, strict API.** The browse page never breaks on a hand-edited URL (bad values fall back to
  defaults). The JSON API answers `400` with the field errors.
- **Respecting the upstream rate limit** (15 requests per 10 seconds per IP): cached lookups, batched card
  numbers (10 per request), a timeout, and no prerendering of many card pages at build time.
- **The upstream's quirks are handled in one place** (`src/lib/digimon/api.ts`): a `400 "No cards found"`
  is an empty list, and malformed records are dropped (with a warning) instead of breaking a page.

### Deck rules implemented

Main deck of exactly 50 cards, Digi-Egg deck of 0 to 5 cards, at most 4 copies of a card number.
Duplicate lines for the same card number are added together. **Not modelled:** banned and restricted
lists, colour limits, and cards with their own copy limit. Check the constants in `src/lib/deck/rules.ts`
against the official rulebook before relying on them.

## Testing

```powershell
npm test
```

137 tests across 9 files. They check behaviour, not implementation:

- `deck-rules`: the 50/49/51 boundaries, 5 vs 6 Digi-Eggs, 4 vs 5 copies, merged duplicate lines, unknown
  cards, invalid quantities, several problems reported at once.
- `deck-schema`, `browse-query`, `card-utils`, `digimon-schema`: boundaries and hostile input.
- `digimon-api`: URL building, `400 "No cards found"` as empty, 429/5xx/network failures, malformed records,
  batching of card numbers. `fetch` is mocked, so tests never touch the real API.
- `api-cards-route`, `api-deck-validate-route`: the Route Handlers are called directly with `Request`
  objects, checking status codes and bodies (including a client that lies about a card's type).
- `deck-builder` (React Testing Library): searching, adding and removing cards, quantity buttons, live
  counters, form errors, the server's report, and failures.

Server Components that are `async` are not rendered in Vitest. Their logic lives in `lib/` and is tested there.

## Known limitations and things to verify

- **Artwork URLs are an assumption.** The API docs do not describe images. `src/lib/digimon/constants.ts`
  builds them as `https://images.digimoncard.io/images/cards/<id>.jpg`. If that is wrong, the app shows a
  plain tile with the card number instead. Check the site's terms before hotlinking in public.
- **Batched lookups.** `card=A,B,C` is used for deck checks. The docs describe comma-separated card numbers,
  but verify against the live API that a batch of 10 returns all of them.
- **Missing cards return status 200.** A card page that finds nothing shows the not-found page and sends
  `noindex`, but the HTTP status is 200 because the response has already started streaming.
- **Shared IPs on Vercel.** Every visitor's request leaves from Vercel's infrastructure, so the upstream
  rate limit is shared. The in-memory cache helps, but it does not persist across serverless instances.
- The look (Digivice-style LCD, Pixelify Sans headings) was built from the design tokens in
  `globals.css` and has not been compared with real devices at all breakpoints. Check 360, 768 and 1280 px.

## Deploy to Vercel (bonus)

1. Push the repository to GitHub.
2. Import it at vercel.com/new. The defaults are right (framework: Next.js). No environment variables are needed.
3. After the first deployment, paste the production URL at the top of this file.

## AI usage

> Complete this section yourself before submitting. The defence is about it.

- **Mode:** coding agent. The assistant (Claude, in the claude.ai chat) wrote the project from a plan.
- **What the assistant produced:** all files in `src/`, `tests/`, the configuration and this README.
- **What the assistant ran itself:** `npm run typecheck`, `npm run lint`, `npm test` (137 passing),
  `npm run build`, and a smoke test of the production server against a local stand-in for the card API.
  It could **not** reach digimoncard.io from its sandbox, so nothing here was tested against the live API.
- **Instructions you gave it:** _write the prompts you actually gave and what each one asked for._
- **What you reviewed and how:** _for example: read each file, ran the app, tried to break the validation,
  checked the rules against the rulebook._

## AI autopsy

> Add your own findings. The items below are what the assistant itself had to correct while building.

| What went wrong | How it was caught | Fix |
| --- | --- | --- |
| Wrote `error.tsx` with the `reset` prop and planned `fetch(..., { next: { revalidate } })` caching, from memory of older Next.js | The scaffold turned on Cache Components, and the bundled docs in `node_modules/next/dist/docs` describe `retry` and `"use cache"` | Rewrote both using the installed version's docs |
| Planned to throw a `DigimonApiError` from the cached function | The `use cache` docs say errors lose their class and `status` across the boundary | `fetchCards()` returns a result object; the error is created outside the cache |
| Installed Vitest and got an `ERESOLVE` error | `npm install` output: Vitest needs `@types/node` 22 or newer | Upgraded `@types/node` to 22 |
| An empty card number produced two error messages (required and bad characters) | A failing schema test | The character rule now allows an empty string; "required" covers it |
| A test expected the search error to show on the first failure | The test failed: TanStack Query retries once by itself | The test now fails the first two attempts |
