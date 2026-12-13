import { NextResponse } from "next/server";
import { getOrgManagerContext } from "@/lib/admin/require-org-manager";
import { assertEventInOrganization } from "@/lib/api/event-in-org";
import { getEvent, seedLifecycleMilestones, updateEvent } from "@/lib/events";
import { isLifecyclePhase, suggestPhase } from "@/lib/event-lifecycle";
import { parseUuidParam } from "@/lib/validation/request-json";

/** Install the phase milestone timeline on an event that does not have one yet. */
export async function POST(
  _request: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  const ctx = await getOrgManagerContext();
  if (!ctx.ok) return ctx.response;

  const { eventId: rawEventId } = await context.params;
  const idCheck = parseUuidParam(rawEventId, "event id");
  if (!idCheck.ok) return idCheck.response;

  const inOrg = await assertEventInOrganization(
    ctx.supabase,
    idCheck.id,
    ctx.organizationId
  );
  if (!inOrg.ok) return inOrg.response;

  try {
    const event = await getEvent(ctx.supabase, idCheck.id, ctx.organizationId);
    const seeded = await seedLifecycleMilestones(ctx.supabase, event.id, event.date);
    const next = isLifecyclePhase(event.lifecycle_phase)
      ? event
      : await updateEvent(ctx.supabase, event.id, {
          lifecycle_phase: suggestPhase(event.date, event.status),
          weekly_status: "green",
        });
    return NextResponse.json({ seeded, event: next });
  } catch (error) {
    console.error("POST lifecycle:", error);
    return NextResponse.json(
      {
        error:
          "Could not install the timeline. Run supabase-migration-event-lifecycle.sql first.",
      },
      { status: 500 }
    );
  }
}
