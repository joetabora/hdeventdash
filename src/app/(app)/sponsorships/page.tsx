import { getCachedOrganizationSession } from "@/lib/app-organization-session";
import { getEventsForDashboard } from "@/lib/events";
import { canManageEventsRole, getUserRole } from "@/lib/roles";
import { listSponsors } from "@/lib/sponsors";
import { SponsorshipsPageClient } from "./sponsorships-page-client";

export default async function SponsorshipsPage() {
  const { supabase, user, sessionOrgId } = await getCachedOrganizationSession();
  const events = sessionOrgId ? await getEventsForDashboard(supabase, sessionOrgId) : [];
  const listed = sessionOrgId
    ? await listSponsors(supabase, sessionOrgId).catch(() => ({
        sponsors: [],
        schemaReady: false,
      }))
    : { sponsors: [], schemaReady: false };
  const role =
    user && sessionOrgId ? await getUserRole(supabase, user.id, sessionOrgId) : null;

  return (
    <SponsorshipsPageClient
      sponsors={listed.sponsors}
      events={events.map((event) => ({ id: event.id, name: event.name, date: event.date }))}
      schemaReady={listed.schemaReady}
      canManage={canManageEventsRole(role)}
    />
  );
}
