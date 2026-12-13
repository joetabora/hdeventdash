import { redirect } from "next/navigation";
import { getCachedOrganizationSession } from "@/lib/app-organization-session";
import { getUserRole, canManageEventsRole } from "@/lib/roles";
import { NewEventClient } from "./new-event-client";

export default async function NewEventPage() {
  const { supabase, user, sessionOrgId: organizationId } =
    await getCachedOrganizationSession();

  if (!user) {
    redirect("/auth/login");
  }
  if (!organizationId) {
    redirect("/dashboard");
  }

  const role = await getUserRole(supabase, user.id, organizationId);
  if (!canManageEventsRole(role)) {
    redirect("/dashboard");
  }

  return <NewEventClient />;
}
