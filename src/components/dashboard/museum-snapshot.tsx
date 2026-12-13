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
    {
      label: "Upcoming public",
      value: String(publicUpcoming),
      hint: "Consumer nights still ahead",
      accent: "border-l-harley-orange",
      labelClass: "text-harley-orange",
    },
    {
      label: "Private in pipeline",
      value: String(privatePipeline),
      hint: "1903 holds not yet complete",
      accent: "border-l-museum-brass",
      labelClass: "text-museum-brass",
    },
    {
      label: "Planned this month",
      value: formatUsd(plannedThisMonth),
      hint: "Sum of planned budgets",
      accent: "border-l-border-strong",
      labelClass: "text-harley-text-muted",
    },
    {
      label: "Estimated attendance",
      value: estimatedAttendance.toLocaleString(),
      hint: "Open events on the board",
      accent: "border-l-border-strong",
      labelClass: "text-harley-text-muted",
    },
    {
      label: "Sponsorship value",
      value: formatUsd(sponsorshipValue),
      hint: "Active and renewal partners",
      accent: "border-l-museum-brass",
      labelClass: "text-museum-brass",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map((card) => (
        <Card
          key={card.label}
          padding="md"
          className={`border-l-2 bg-surface-overlay/85 ${card.accent}`}
        >
          <p className={`text-[11px] font-semibold uppercase tracking-[0.1em] ${card.labelClass}`}>
            {card.label}
          </p>
          <p className="metric-value mt-3 font-display-heading text-3xl font-semibold leading-none text-harley-text">
            {card.value}
          </p>
          <p className="mt-3 text-xs leading-relaxed text-harley-text-muted">{card.hint}</p>
        </Card>
      ))}
    </div>
  );
}

export function TrackSwitch({
  value,
  publicCount,
  privateCount,
  onChange,
}: {
  value: "all" | "public" | "private";
  publicCount: number;
  privateCount: number;
  onChange: (next: "all" | "public" | "private") => void;
}) {
  const options = [
    {
      id: "all" as const,
      label: "All",
      detail: "Board",
      count: publicCount + privateCount,
      active: "bg-harley-text text-surface-base",
      idle: "text-harley-text-muted hover:text-harley-text",
    },
    {
      id: "public" as const,
      label: "Public",
      detail: "Consumer",
      count: publicCount,
      active: "bg-harley-orange text-white shadow-[0_8px_24px_rgb(255_90_31/0.28)]",
      idle: "text-harley-text-muted hover:text-harley-orange",
    },
    {
      id: "private" as const,
      label: "Private",
      detail: "1903",
      count: privateCount,
      active: "bg-museum-brass text-surface-base shadow-[0_8px_24px_rgb(228_210_176/0.18)]",
      idle: "text-harley-text-muted hover:text-museum-brass",
    },
  ];

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface-overlay/80 p-2 shadow-[var(--shadow-card)]">
      <p className="px-2 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-harley-text-muted">
        Programming track
      </p>
      <div className="grid grid-cols-3 gap-2">
        {options.map((option) => {
          const selected = value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onChange(option.id)}
              className={`rounded-xl px-3 py-3 text-left transition-colors ${
                selected ? option.active : `bg-surface-base/40 ${option.idle}`
              }`}
            >
              <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] opacity-80">
                {option.detail}
              </span>
              <span className="mt-1 flex items-baseline justify-between gap-2">
                <span className="font-display-heading text-lg font-semibold">{option.label}</span>
                <span className="metric-value text-sm font-semibold">{option.count}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
