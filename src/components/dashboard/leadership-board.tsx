"use client";

import Link from "next/link";
import type { Event } from "@/types/database";
import type { LifecycleRollup } from "@/lib/event-lifecycle";
import {
  LIFECYCLE_PHASES,
  phaseById,
  resolvePhase,
  weeksOutLabel,
} from "@/lib/event-lifecycle";
import { trackOf } from "@/lib/museum";
import { WeeklyStatusMark } from "@/components/events/weekly-status-mark";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";

export function LeadershipBoard({
  events,
  rollups,
  atRiskIds,
}: {
  events: Event[];
  rollups: Record<string, LifecycleRollup>;
  atRiskIds: Set<string>;
}) {
  const ordered = events.slice().sort((a, b) => a.date.localeCompare(b.date));

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex items-end justify-between gap-3 border-b border-border-subtle px-4 py-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-harley-orange">
            Events Lead
          </p>
          <h2 className="font-display-heading text-lg font-semibold text-harley-text">
            Active timeline
          </h2>
        </div>
        <p className="text-xs text-harley-text-muted">
          {atRiskIds.size} at risk
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead>
            <tr className="border-b border-border-subtle text-[10px] font-semibold uppercase tracking-[0.08em] text-harley-text-muted">
              <th className="px-4 py-2">Event</th>
              <th className="px-3 py-2">Phase</th>
              <th className="px-3 py-2">Out</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Owner</th>
              <th className="px-3 py-2">Next milestone</th>
              <th className="px-3 py-2">Ready</th>
            </tr>
          </thead>
          <tbody>
            {ordered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-harley-text-muted">
                  No events in this track.
                </td>
              </tr>
            ) : (
              ordered.map((event) => {
                const rollup = rollups[event.id];
                const phase = phaseById(resolvePhase(event));
                const atRisk = atRiskIds.has(event.id);
                const privateTrack = trackOf(event) === "private";
                return (
                  <tr
                    key={event.id}
                    className={cn(
                      "border-b border-border-subtle/70",
                      atRisk && "bg-harley-danger/[0.08]"
                    )}
                  >
                    <td className="px-4 py-3">
                      <Link href={`/events/${event.id}`} className="font-medium text-harley-text hover:text-harley-orange">
                        {event.name}
                      </Link>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <Badge variant={privateTrack ? "warning" : "orange"}>
                          {privateTrack ? "Private" : "Public"}
                        </Badge>
                        {atRisk ? <Badge variant="danger">At risk</Badge> : null}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-harley-text">{phase.short}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-harley-text-muted">
                      {weeksOutLabel(event.date)}
                    </td>
                    <td className="px-3 py-3">
                      <WeeklyStatusMark status={event.weekly_status} />
                    </td>
                    <td className="px-3 py-3 text-harley-text-muted">
                      {event.owner?.trim() || "Owner open"}
                    </td>
                    <td className="px-3 py-3 text-harley-text-muted">
                      {rollup?.nextLabel ?? "—"}
                    </td>
                    <td className="px-3 py-3 font-medium text-harley-text">
                      {rollup ? `${rollup.percent}%` : "—"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <p className="sr-only">{LIFECYCLE_PHASES.length} phases in the master timeline.</p>
    </Card>
  );
}
