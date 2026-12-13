import type { Event } from "@/types/database";
import { formatUsd } from "@/lib/format-currency";
import {
  FINAL_READINESS_PHASES,
  PLANNING_PHASES,
  daysUntilEvent,
  resolvePhase,
} from "@/lib/event-lifecycle";
import { Card } from "@/components/ui/card";

export function MuseumSnapshot({
  events,
  sponsorshipValue,
}: {
  events: Event[];
  sponsorshipValue: number;
}) {
  const open = events.filter((event) => event.status !== "completed");
  const inPlanning = open.filter((event) =>
    PLANNING_PHASES.includes(resolvePhase(event))
  ).length;
  const inReadiness = open.filter((event) =>
    FINAL_READINESS_PHASES.includes(resolvePhase(event))
  ).length;
  const thisWeek = open.filter((event) => {
    const days = daysUntilEvent(event.date);
    return days >= 0 && days <= 6;
  }).length;
  const varianceRows = events.filter(
    (event) => event.planned_budget != null && event.actual_budget != null
  );
  const variance = varianceRows.reduce(
    (sum, event) => sum + (Number(event.actual_budget) - Number(event.planned_budget)),
    0
  );

  const cards = [
    {
      label: "In planning",
      value: String(inPlanning),
      hint: "Concept through logistics",
      accent: "border-l-harley-orange",
      labelClass: "text-harley-orange",
    },
    {
      label: "Final readiness",
      value: String(inReadiness),
      hint: "Inside the six-to-two week readiness window",
      accent: "border-l-harley-warning",
      labelClass: "text-harley-warning",
    },
    {
      label: "This week",
      value: String(thisWeek),
      hint: "Open events in the next seven days",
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
    {
      label: "Budget variance",
      value: varianceRows.length === 0 ? "—" : formatUsd(variance),
      hint:
        varianceRows.length === 0
          ? "Actuals land in the post-event review"
          : "Actual spend minus planned budget",
      accent: "border-l-border-strong",
      labelClass: "text-harley-text-muted",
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
