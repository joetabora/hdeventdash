import type { Event } from "@/types/database";
import { formatUsd } from "@/lib/format-currency";
import { trackOf } from "@/lib/museum";
import { Card } from "@/components/ui/card";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function MuseumSnapshot({
  events,
  sponsorshipValue,
}: {
  events: Event[];
  sponsorshipValue: number;
}) {
  const today = todayIso();
  const month = today.slice(0, 7);
  const open = events.filter((event) => event.status !== "completed");
  const publicUpcoming = open.filter(
    (event) => trackOf(event) === "public" && event.date >= today
  ).length;
  const privatePipeline = open.filter((event) => trackOf(event) === "private").length;
  const plannedThisMonth = events
    .filter((event) => event.date.startsWith(month))
    .reduce((sum, event) => sum + (Number(event.planned_budget) || 0), 0);
  const estimatedAttendance = open.reduce(
    (sum, event) => sum + (Number(event.attendance) || 0),
    0
  );

  const cards = [
    { label: "Upcoming public", value: String(publicUpcoming), hint: "Consumer calendar still ahead" },
    { label: "Private in pipeline", value: String(privatePipeline), hint: "1903 events not yet complete" },
    { label: "Planned this month", value: formatUsd(plannedThisMonth), hint: "Sum of planned budgets" },
    { label: "Estimated attendance", value: estimatedAttendance.toLocaleString(), hint: "Open events, seeded or recap figures" },
    { label: "Sponsorship value", value: formatUsd(sponsorshipValue), hint: "Active and renewal partners" },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map((card) => (
        <Card key={card.label} padding="md" className="border-harley-orange/15 bg-surface-overlay/80">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-harley-orange">
            {card.label}
          </p>
          <p className="metric-value mt-2 font-display-heading text-2xl font-semibold text-harley-text">
            {card.value}
          </p>
          <p className="mt-1 text-xs text-harley-text-muted">{card.hint}</p>
        </Card>
      ))}
    </div>
  );
}
