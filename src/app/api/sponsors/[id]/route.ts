import { NextResponse } from "next/server";
import { getOrgManagerContext } from "@/lib/admin/require-org-manager";
import { deleteSponsor, replaceSponsorEvents, updateSponsor } from "@/lib/sponsors";
import { sponsorWriteSchema } from "@/lib/validation/sponsor-schemas";
import { parseUuidParam, parseWithSchema, readJsonBody } from "@/lib/validation/request-json";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getOrgManagerContext();
  if (!ctx.ok) return ctx.response;

  const { id: rawId } = await context.params;
  const idCheck = parseUuidParam(rawId, "id");
  if (!idCheck.ok) return idCheck.response;

  const raw = await readJsonBody(request);
  if (!raw.ok) return raw.response;
  const parsed = parseWithSchema(sponsorWriteSchema, raw.body);
  if (!parsed.ok) return parsed.response;

  try {
    const sponsor = await updateSponsor(ctx.supabase, idCheck.id, {
      name: parsed.data.name,
      status: parsed.data.status,
      value: parsed.data.value,
      contact_name: parsed.data.contact_name,
      notes: parsed.data.notes,
    });
    if (parsed.data.event_id !== undefined) {
      await replaceSponsorEvents(
        ctx.supabase,
        idCheck.id,
        parsed.data.event_id
          ? [{ event_id: parsed.data.event_id, role: parsed.data.event_role ?? "" }]
          : []
      );
    }
    return NextResponse.json(sponsor);
  } catch (error) {
    console.error("PATCH /api/sponsors/[id]:", error);
    return NextResponse.json({ error: "Failed to update sponsor." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getOrgManagerContext();
  if (!ctx.ok) return ctx.response;

  const { id: rawId } = await context.params;
  const idCheck = parseUuidParam(rawId, "id");
  if (!idCheck.ok) return idCheck.response;

  try {
    await deleteSponsor(ctx.supabase, idCheck.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/sponsors/[id]:", error);
    return NextResponse.json({ error: "Failed to delete sponsor." }, { status: 500 });
  }
}
