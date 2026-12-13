import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { getCachedOrganizationSession } from "@/lib/app-organization-session";
import { getEventsForDashboard } from "@/lib/events";
import { MUSEUM_SPACES, spaceForLocation, trackOf } from "@/lib/museum";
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
  const bookingsBySpace = MUSEUM_SPACES.map((space) => ({
    space,
    bookings: upcomingInSpace(events, space.key),
  }));
  const held = bookingsBySpace.filter((row) => row.bookings.length > 0).length;

  return (
    <div className="space-y-8">
      <PageHeader
        kicker="Harley-Davidson Museum"
        title="Campus spaces"
        description="Eight rooms. Orange is a public night. Brass is a private 1903 hold. Open means the space has no upcoming event."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card padding="md" className="border-l-2 border-l-harley-orange">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-harley-text-muted">Spaces</p>
          <p className="metric-value mt-2 font-display-heading text-3xl text-harley-text">{MUSEUM_SPACES.length}</p>
        </Card>
        <Card padding="md" className="border-l-2 border-l-museum-brass">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-harley-text-muted">Held</p>
          <p className="metric-value mt-2 font-display-heading text-3xl text-harley-text">{held}</p>
        </Card>
        <Card padding="md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-harley-text-muted">Open</p>
          <p className="metric-value mt-2 font-display-heading text-3xl text-harley-text">
            {MUSEUM_SPACES.length - held}
          </p>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {bookingsBySpace.map(({ space, bookings }) => {
          const next = bookings[0];
          const privateHold = next ? trackOf(next) === "private" : false;
          return (
            <Card
              key={space.key}
              padding="lg"
              variant="glass"
              className={`border-l-2 ${
                bookings.length === 0
                  ? "border-l-border-strong"
                  : privateHold
                    ? "border-l-museum-brass"
                    : "border-l-harley-orange"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display-heading text-xl font-semibold text-harley-text">
                    {space.label}
                  </h2>
                  <p className="mt-1 text-sm text-harley-text-muted">{space.note}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] ${
                    bookings.length === 0
                      ? "bg-surface-base text-harley-text-muted"
                      : privateHold
                        ? "bg-museum-brass/15 text-museum-brass"
                        : "bg-harley-orange/15 text-harley-orange"
                  }`}
                >
                  {bookings.length === 0 ? "Open" : privateHold ? "Private hold" : "Public hold"}
                </span>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-base">
                <div
                  className={`h-full rounded-full ${
                    bookings.length === 0
                      ? "w-0"
                      : privateHold
                        ? "w-full bg-museum-brass"
                        : "w-full bg-harley-orange"
                  }`}
                />
              </div>
              <ul className="mt-4 space-y-2">
                {bookings.length === 0 ? (
                  <li className="text-sm text-harley-text-muted">No upcoming booking.</li>
                ) : (
                  bookings.slice(0, 3).map((event) => (
                    <li key={event.id}>
                      <Link
                        href={`/events/${event.id}`}
                        className="flex flex-wrap items-baseline justify-between gap-2 text-sm hover:text-harley-orange"
                      >
                        <span className="font-medium text-harley-text">{event.name}</span>
                        <span className="text-harley-text-muted">
                          {format(parseISO(event.date), "MMM d")} ·{" "}
                          {trackOf(event) === "private" ? "Private" : "Public"}
                        </span>
                      </Link>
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
