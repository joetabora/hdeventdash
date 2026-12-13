"use client";

import Link from "next/link";
import { Event } from "@/types/database";
import { trackLabel, trackOf } from "@/lib/museum";
import { phaseById, resolvePhase, weeksOutLabel, type LifecycleRollup } from "@/lib/event-lifecycle";
import { WeeklyStatusMark } from "@/components/events/weekly-status-mark";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CalendarDays, MapPin, User, AlertTriangle } from "lucide-react";
import { format, parseISO } from "date-fns";
import { DaysUntilEvent } from "@/components/events/days-until";

interface EventCardProps {
  event: Event;
  compact?: boolean;
  atRisk?: boolean;
  rollup?: LifecycleRollup;
}

export function EventCard({ event, compact = false, atRisk = false, rollup }: EventCardProps) {
  const privateTrack = trackOf(event) === "private";
  const phase = phaseById(resolvePhase(event));

  return (
    <Link href={`/events/${event.id}`}>
      <Card
        padding="sm"
        hover
        interactive
        className={`group border-l-2 ${
          atRisk
            ? "border-l-harley-danger"
            : privateTrack
              ? "border-l-museum-brass"
              : "border-l-harley-orange"
        }`}
      >
        <div className="mb-2 flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 font-display-heading text-[15px] font-semibold leading-snug text-harley-text transition-colors duration-200 group-hover:text-harley-orange">
            {event.name}
          </h3>
          <div className="flex shrink-0 items-center gap-1.5">
            {atRisk && <AlertTriangle className="h-4 w-4 text-harley-danger" />}
            {event.is_live_mode && (
              <span className="h-2 w-2 animate-pulse rounded-full bg-harley-success" />
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={privateTrack ? "warning" : "orange"}>
            {privateTrack ? "Private" : "Public"}
          </Badge>
          <Badge variant="muted">{phase.short}</Badge>
          <WeeklyStatusMark status={event.weekly_status} />
          {atRisk && <Badge variant="danger">At Risk</Badge>}
        </div>

        <p className="mt-2 text-xs text-harley-text-muted">
          {weeksOutLabel(event.date)}
          {rollup ? ` · ${rollup.percent}% ready` : ""}
          {rollup?.nextLabel ? ` · Next: ${rollup.nextLabel}` : ""}
        </p>

        {!compact && (
          <dl className="mt-3 grid grid-cols-1 gap-1.5 text-xs text-harley-text-muted">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" />
                {format(parseISO(event.date), "MMM d, yyyy")}
              </span>
              <DaysUntilEvent date={event.date} />
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="line-clamp-1">{event.location?.trim() || "Venue open"}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 shrink-0" />
              <span className="line-clamp-1">{event.owner?.trim() || "Owner open"}</span>
            </div>
          </dl>
        )}
        <span className="sr-only">{trackLabel(trackOf(event))}</span>
      </Card>
    </Link>
  );
}
