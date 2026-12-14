import { z } from "zod";

/** Trimmed string, or null when the API sends null / undefined / blank. */
const text = z
  .string()
  .nullish()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  });

/** Numbers arrive as numbers, numeric strings or null depending on the card. */
const looseNumber = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((value) => {
    if (value === null || value === undefined) return null;
    if (typeof value === "string" && value.trim() === "") return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  });

const setNames = z
  .union([z.array(z.string()), z.string(), z.null()])
  .optional()
  .transform((value) => {
    if (value === null || value === undefined) return [];
    const list = Array.isArray(value) ? value : [value];
    return list.map((name) => name.trim()).filter(Boolean);
  });

const present = (value: string | null): value is string => value !== null;

/**
 * Shape of one card as returned by digimoncard.io, normalised into our own
 * camelCase `Card`. Identity fields (id, name, type) are strict: a record
 * without them is dropped. Everything else is lenient on purpose.
 */
export const apiCardSchema = z
  .object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(1),
    type: z.string().trim().min(1),
    color: text,
    color2: text,
    level: looseNumber,
    play_cost: looseNumber,
    dp: looseNumber,
    rarity: text,
    digi_type: text,
    digi_type2: text,
    attribute: text,
    main_effect: text,
    source_effect: text,
    alt_effect: text,
    set_name: setNames,
  })
  .transform((raw) => ({
    id: raw.id,
    name: raw.name,
    type: raw.type,
    colors: [raw.color, raw.color2].filter(present),
    level: raw.level,
    playCost: raw.play_cost,
    dp: raw.dp,
    rarity: raw.rarity,
    digiTypes: [raw.digi_type, raw.digi_type2].filter(present),
    attribute: raw.attribute,
    mainEffect: raw.main_effect,
    sourceEffect: raw.source_effect,
    altEffect: raw.alt_effect,
    setNames: raw.set_name,
  }));

/** A card number such as BT4-016, ST1-01 or P-001. */
export const cardIdSchema = z
  .string()
  .trim()
  .min(1, "Card number is required")
  .max(24, "Card number is too long")
  // `*` (not `+`) so an empty value only reports "required", not two messages.
  .regex(/^[A-Za-z0-9-]*$/, "Card numbers only use letters, digits and dashes");

/** Our own card shape, as sent by our Route Handlers to the browser. */
export const cardSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  colors: z.array(z.string()),
  level: z.number().nullable(),
  playCost: z.number().nullable(),
  dp: z.number().nullable(),
  rarity: z.string().nullable(),
  digiTypes: z.array(z.string()),
  attribute: z.string().nullable(),
  mainEffect: z.string().nullable(),
  sourceEffect: z.string().nullable(),
  altEffect: z.string().nullable(),
  setNames: z.array(z.string()),
});

export type Card = z.infer<typeof cardSchema>;
