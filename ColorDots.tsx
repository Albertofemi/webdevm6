const DOT_CLASS: Record<string, string> = {
  Red: "bg-digi-red",
  Blue: "bg-digi-blue",
  Yellow: "bg-digi-yellow",
  Green: "bg-digi-green",
  Black: "bg-digi-black",
  Purple: "bg-digi-purple",
  White: "bg-digi-white",
  Colorless: "bg-digi-colorless",
};

export function ColorDot({ color }: { color: string }) {
  return (
    <span
      role="img"
      aria-label={color}
      title={color}
      className={`inline-block size-4 shrink-0 rounded-full border-2 border-ink ${DOT_CLASS[color] ?? "bg-muted"}`}
    />
  );
}

export function ColorDots({ colors }: { colors: readonly string[] }) {
  if (colors.length === 0) return null;
  return (
    <span className="inline-flex items-center gap-1">
      {colors.map((color) => (
        <ColorDot key={color} color={color} />
      ))}
    </span>
  );
}
