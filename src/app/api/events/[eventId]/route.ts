import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api/require-session";
import { assertEventInOrganization } from "@/lib/api/event-in-org";
import { updateEvent, deleteEvent, lifecycleAdvanceError } from "@/lib/events";
import { getUserRole, canManageEventsRole, isAdmin } from "@/lib/roles";
import {
  eventManagerPatchSchema,
  eventStaffPatchSchema,
} from "@/lib/validation/event-mutation-schemas";
import { parseUuidParam, parseWithSchema, readJsonBody } from "@/lib/validation/request-json";

import {
  normalizePlaybookMarketingDates,
  type PlaybookMarketing,
} from "@/lib/playbook-marketing";
import { generateEventSlug } from "@/lib/registration";

function normalizeManagerPatch(
  patch: Record<string, unknown>
): Record<string, unknown> {
  const next = { ...patch };
  if (next.onedrive_link === "") next.onedrive_link = null;
  if (
    next.playbook_marketing &&
    typeof next.playbook_marketing === "object" &&
    !Array.isArray(next.playbook_marketing)
  ) {
    next.playbook_marketing = normalizePlaybookMarketingDates(
      next.playbook_marketing as PlaybookMarketing
    );
  }
  return next;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  const session = await requireSession();
  if (!session.ok) return session.response;

  const { eventId: rawEventId } = await context.params;
  const idCheck = parseUuidParam(rawEventId, "event id");
  if (!idCheck.ok) return idCheck.response;

  const inOrg = await assertEventInOrganization(
    session.supabase,
    idCheck.id,
    session.organizationId
  );
  if (!inOrg.ok) return inOrg.response;

  const raw = await readJsonBody(request);
  if (!raw.ok) return raw.response;

  const role = await getUserRole(
    session.supabase,
    session.user.id,
    session.organizationId
  );
  const manager = canManageEventsRole(role);

  try {
    if (manager) {
      const normalized = normalizeManagerPatch(
        raw.body as Record<string, unknown>
      );
      const parsed = parseWithSchema(eventManagerPatchSchema, normalized);
      if (!parsed.ok) return parsed.response;

      if (typeof parsed.data.lifecycle_phase === "string") {
        const blocked = await lifecycleAdvanceError(
          session.supabase,
          idCheck.id,
          parsed.data.lifecycle_phase
        );
        if (blocked) {
          return NextResponse.json({ error: blocked }, { status: 409 });
        }
      }

      const updates: Record<string, unknown> = { ...parsed.data };
      // Turning registration on mints a public slug once; it stays stable
      // afterwards so shared links keep working.
      if (parsed.data.registration_enabled === true) {
        const { data: current } = await session.supabase
          .from("events")
          .select("name, public_slug")
          .eq("id", idCheck.id)
          .single();
        if (current && !current.public_slug) {
          updates.public_slug = generateEventSlug(
            (parsed.data.name as string | undefined) ?? current.name
          );
        }
      }

      const row = await updateEvent(session.supabase, idCheck.id, updates);
      return NextResponse.json(row);
    }

    const parsed = parseWithSchema(eventStaffPatchSchema, raw.body);
    if (!parsed.ok) return parsed.response;
    const row = await updateEvent(session.supabase, idCheck.id, parsed.data);
    return NextResponse.json(row);
  } catch (e) {
    console.error("PATCH /api/events/[eventId]:", e);
    const detail =
      e && typeof e === "object" && "message" in e
        ? String((e as { message: string }).message)
        : "Unknown error";
    return NextResponse.json(
      { error: `Failed to update event: ${detail}` },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  const session = await requireSession();
  if (!session.ok) return session.response;

  const { eventId: rawEventId } = await context.params;
  const idCheck = parseUuidParam(rawEventId, "event id");
  if (!idCheck.ok) return idCheck.response;

  const inOrg = await assertEventInOrganization(
    session.supabase,
    idCheck.id,
    session.organizationId
  );
  if (!inOrg.ok) return inOrg.response;

  const admin = await isAdmin(
    session.supabase,
    session.user.id,
    session.organizationId
  );
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await deleteEvent(session.supabase, idCheck.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("DELETE /api/events/[eventId]:", e);
    return NextResponse.json({ error: "Failed to delete event." }, { status: 500 });
  }
}
