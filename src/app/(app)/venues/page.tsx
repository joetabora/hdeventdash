import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { getCachedOrganizationSession } from "@/lib/app-organization-session";
import { getEventsForDashboard } from "@/lib/events";
import { MUSEUM_SPACES, spaceForLocation, trackLabel, trackOf } from "@/lib/museum";
import type { Event } from "@/types/database";
import { format, parseISO } from "date-fns";

function upcomingInSpace(events: Event[], key: string) {
  const today = new Date().toISOString().slice(0, 10);
  return events
    .filter((event) => {
      const space = spaceForLocation(event.location);
      return space?.key === key && event.date >= today && event.status !== "completed";
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export default async function VenuesPage() {
  const { supabase, sessionOrgId } = await getCachedOrganizationSession();
  const events = sessionOrgId
    ? await getEventsForDashboard(supabase, sessionOrgId)
    : [];

  return (
    <div className="space-y-8">
      <PageHeader
        kicker="Campus"
        title="Venue utilization"
        description="Museum spaces and the public or private events already holding them. Book a space by setting it as the event location."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {MUSEUM_SPACES.map((space) => {
          const bookings = upcomingInSpace(events, space.key);
          return (
            <Card key={space.key} padding="lg" variant="glass">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display-heading text-lg font-semibold text-harley-text">
                    {space.label}
                  </h2>
                  <p className="mt-1 text-sm text-harley-text-muted">{space.note}</p>
                </div>
                <span className="shrink-0 rounded-full border border-border-subtle px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-harley-text-muted">
                  {bookings.length === 0 ? "Open" : `${bookings.length} booked`}
                </span>
              </div>
              <ul className="mt-4 space-y-2">
                {bookings.length === 0 ? (
                  <li className="text-sm text-harley-text-muted">No upcoming holds.</li>
                ) : (
                  bookings.map((event) => (
                    <li
                      key={event.id}
                      className="flex flex-wrap items-baseline justify-between gap-2 border-t border-border-subtle/70 pt-2 text-sm"
                    >
                      <span className="font-medium text-harley-text">{event.name}</span>
                      <span className="text-harley-text-muted">
                        {format(parseISO(event.date), "MMM d")} · {trackLabel(trackOf(event))}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
