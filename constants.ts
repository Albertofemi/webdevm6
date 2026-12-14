/**
 * Public, key-less API documented at https://digimoncard.io/api-documentation.
 * `DIGIMON_API_BASE_URL` only exists so the app can be pointed at a local stand-in API.
 */
export const API_BASE_URL =
  process.env.DIGIMON_API_BASE_URL ?? "https://digimoncard.io/api-public";

/** Every request is scoped to the main card game so older series never leak in. */
export const SERIES = "Digimon Card Game";

export const CARD_COLORS = [
  "Black",
  "Blue",
  "Colorless",
  "Green",
  "Purple",
  "Red",
  "White",
  "Yellow",
] as const;
export type CardColor = (typeof CARD_COLORS)[number];

export const CARD_TYPES = ["Digimon", "Digi-Egg", "Tamer", "Option"] as const;
export type CardType = (typeof CARD_TYPES)[number];

/**
 * Artwork host. The API docs do not describe images, so this is an assumption:
 * the UI falls back to a plain tile when an image fails to load.
 */
export const CARD_IMAGE_BASE_URL = "https://images.digimoncard.io/images/cards";

/** The API allows 15 requests / 10 s per IP, so card-number lookups are batched. */
export const LOOKUP_CHUNK_SIZE = 10;

export const REQUEST_TIMEOUT_MS = 8_000;
