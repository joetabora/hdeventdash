import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { getCachedOrganizationSession } from "@/lib/app-organization-session";
import { getChecklistItems, getEventsForDashboard } from "@/lib/events";
import { trackLabel, trackOf } from "@/lib/museum";
import type { ChecklistItem, Event } from "@/types/database";
import { format, parseISO } from "date-fns";

export default async function TeamPage() {
  const { supabase, sessionOrgId } = await getCachedOrganizationSession();
  const events = sessionOrgId
    ? await getEventsForDashboard(supabase, sessionOrgId)
    : [];

  const checklistGroups = await Promise.all(
    events.map(async (event) => {
      try {
        const items = await getChecklistItems(supabase, event.id);
        return [event.id, items] as const;
      } catch {
        return [event.id, [] as ChecklistItem[]] as const;
      }
    })
  );
  const checklistByEvent = new Map(checklistGroups);

  const owners = new Map<string, Event[]>();
  for (const event of events) {
    const owner = event.owner.trim() || "Unassigned";
    const list = owners.get(owner) ?? [];
    list.push(event);
    owners.set(owner, list);
  }

  const rows = [...owners.entries()].sort((a, b) => a[0].localeCompare(b[0]));

  return (
    <div className="space-y-8">
      <PageHeader
        kicker="Leadership"
        title="Team ownership"
        description="Who holds each event, and who is named on the checklist. Built from the owners and assignees already on the events."
      />
      {rows.length === 0 ? (
        <Card padding="lg">
          <p className="text-sm text-harley-text-muted">No active events to assign yet.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {rows.map(([owner, owned]) => {
            const assignees = new Set<string>();
            for (const event of owned) {
              for (const item of checklistByEvent.get(event.id) ?? []) {
                const name = item.assignee?.trim();
                if (name) assignees.add(name);
              }
            }
            return (
              <Card key={owner} padding="lg" variant="glass">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display-heading text-lg font-semibold text-harley-text">
                    {owner}
                  </h2>
                  <p className="text-sm text-harley-text-muted">
                    {owned.length} event{owned.length === 1 ? "" : "s"}
                    {assignees.size > 0
                      ? ` · checklist: ${[...assignees].join(", ")}`
                      : ""}
                  </p>
                </div>
                <ul className="mt-4 divide-y divide-border-subtle/80">
                  {owned
                    .slice()
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .map((event) => (
                      <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                        <Link href={`/events/${event.id}`} className="font-medium text-harley-text hover:text-harley-orange">
                          {event.name}
                        </Link>
                        <span className="text-harley-text-muted">
                          {format(parseISO(event.date), "MMM d")} · {trackLabel(trackOf(event))}
                        </span>
                      </li>
                    ))}
                </ul>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
