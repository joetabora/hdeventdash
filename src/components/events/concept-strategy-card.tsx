import { Card } from "@/components/ui/card";
import { formatUsdNullable } from "@/lib/format-currency";
import { MUSEUM_EXPENSE_CATEGORIES } from "@/lib/museum-intake";
import type { Event } from "@/types/database";

function textOf(value: string | null | undefined): string {
  return value?.trim() ?? "";
}

export function ConceptStrategyCard({ event }: { event: Event }) {
  const theme = textOf(event.concept_theme);
  const audience = textOf(event.target_audience);
  const experience = textOf(event.intended_experience);
  const objectives = textOf(event.primary_objectives);
  const alignment = textOf(event.museum_goal_alignment);
  if (!theme && !audience && !experience && !objectives && !alignment) return null;

  const expenses = event.expense_plan ?? {};
  const expenseRows = MUSEUM_EXPENSE_CATEGORIES.filter(
    (category) =>
      category.key !== "contingency" && typeof expenses[category.key] === "number"
  );

  const narrative = [
    ["Concept / theme", theme],
    ["Target audience", audience],
    ["Intended guest experience", experience],
    ["Primary objectives", objectives],
    ["Museum goals", alignment],
  ].filter(([, value]) => value);

  return (
    <Card padding="lg" className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-harley-orange">
          Phase 1
        </p>
        <h2 className="mt-1 text-lg font-semibold text-harley-text">Concept & Strategy</h2>
      </div>
      <dl className="space-y-3">
        {narrative.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs uppercase tracking-wide text-harley-text-muted">{label}</dt>
            <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-harley-text">
              {value}
            </dd>
          </div>
        ))}
        <div>
          <dt className="text-xs uppercase tracking-wide text-harley-text-muted">
            Preliminary attendance
          </dt>
          <dd className="mt-1 text-sm text-harley-text">
            {event.projected_attendance == null
              ? "—"
              : event.projected_attendance.toLocaleString("en-US")}
          </dd>
        </div>
      </dl>
      <div className="border-t border-border-subtle/40 pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-harley-orange">
          Phase 2 — initial
        </p>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-harley-text-muted">
              Preliminary budget
            </dt>
            <dd className="mt-1 text-sm text-harley-text">
              {formatUsdNullable(event.planned_budget)}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-harley-text-muted">
              Revenue or sponsorship target
            </dt>
            <dd className="mt-1 text-sm text-harley-text">
              {formatUsdNullable(event.sponsorship_target)}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-harley-text-muted">
              Contingency amount
            </dt>
            <dd className="mt-1 text-sm text-harley-text">
              {formatUsdNullable(event.contingency_amount)}
            </dd>
          </div>
          {expenseRows.map((category) => (
            <div key={category.key}>
              <dt className="text-xs uppercase tracking-wide text-harley-text-muted">
                {category.label}
              </dt>
              <dd className="mt-1 text-sm text-harley-text">
                {formatUsdNullable(expenses[category.key])}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  );
}
