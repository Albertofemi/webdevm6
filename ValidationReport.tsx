import { ColorDots } from "@/components/ColorDots";
import type { DeckReport } from "@/lib/deck/schema";

export function ValidationReport({ report }: { report: DeckReport }) {
  const problems = report.issues.length;
  const types = Object.entries(report.byType);

  return (
    <section
      aria-label="Deck check result"
      role="status"
      className="grid gap-3 border-2 border-ink bg-screen p-4"
    >
      <h3 className={`font-display text-2xl ${report.valid ? "text-good" : "text-alert"}`}>
        {report.valid
          ? "This deck is legal"
          : `${problems} ${problems === 1 ? "problem" : "problems"} to fix`}
      </h3>

      {!report.valid && (
        <ul className="list-inside list-disc grid gap-1">
          {report.issues.map((issue, index) => (
            <li key={`${issue.code}-${issue.cardId ?? index}`}>{issue.message}</li>
          ))}
        </ul>
      )}

      <p className="text-sm text-muted">
        Main deck {report.mainCount}, Digi-Egg deck {report.eggCount}.
        {types.length > 0 && ` ${types.map(([type, qty]) => `${qty} ${type}`).join(", ")}.`}
      </p>
      {report.colors.length > 0 && (
        <p className="flex items-center gap-2 text-sm text-muted">
          Colors in this deck: <ColorDots colors={report.colors} />
        </p>
      )}
    </section>
  );
}
