import Form from "next/form";
import Link from "next/link";
import { CARD_COLORS, CARD_TYPES } from "@/lib/digimon/constants";
import { MAX_QUERY_LENGTH, type BrowseQuery } from "@/lib/digimon/query";

/** A plain GET form: submitting it only changes the URL, so the page itself stays a Server Component. */
export function FilterForm({ query }: { query: BrowseQuery }) {
  return (
    <Form action="/" className="panel grid gap-4 p-4 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
      <label className="grid gap-1">
        <span className="font-semibold">Card name</span>
        <input
          type="search"
          name="q"
          defaultValue={query.q}
          maxLength={MAX_QUERY_LENGTH}
          placeholder="Agumon, Omnimon…"
          className="field"
        />
      </label>
      <label className="grid gap-1">
        <span className="font-semibold">Color</span>
        <select name="color" defaultValue={query.color ?? ""} className="field">
          <option value="">Any color</option>
          {CARD_COLORS.map((color) => (
            <option key={color} value={color}>
              {color}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1">
        <span className="font-semibold">Type</span>
        <select name="type" defaultValue={query.type ?? ""} className="field">
          <option value="">Any type</option>
          {CARD_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary">
          Search
        </button>
        <Link href="/" className="btn">
          Reset
        </Link>
      </div>
    </Form>
  );
}
