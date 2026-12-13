import { NextResponse } from "next/server";
import { getOrgManagerContext } from "@/lib/admin/require-org-manager";
import { requireSession } from "@/lib/api/require-session";
import { createSponsor, listSponsors, replaceSponsorEvents } from "@/lib/sponsors";
import { sponsorWriteSchema } from "@/lib/validation/sponsor-schemas";
import { parseWithSchema, readJsonBody } from "@/lib/validation/request-json";

export async function GET() {
  const ctx = await requireSession();
  if (!ctx.ok) return ctx.response;
  if (!ctx.organizationId) {
    return NextResponse.json({ error: "No organization membership." }, { status: 400 });
  }

  try {
    const result = await listSponsors(ctx.supabase, ctx.organizationId);
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/sponsors:", error);
    return NextResponse.json({ error: "Failed to list sponsors." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const ctx = await getOrgManagerContext();
  if (!ctx.ok) return ctx.response;

  const raw = await readJsonBody(request);
  if (!raw.ok) return raw.response;
  const parsed = parseWithSchema(sponsorWriteSchema, raw.body);
  if (!parsed.ok) return parsed.response;

  try {
    const sponsor = await createSponsor(ctx.supabase, {
      organization_id: ctx.organizationId,
      name: parsed.data.name,
      status: parsed.data.status,
      value: parsed.data.value,
      contact_name: parsed.data.contact_name,
      notes: parsed.data.notes,
    });
    if (parsed.data.event_id) {
      await replaceSponsorEvents(ctx.supabase, sponsor.id, [
        { event_id: parsed.data.event_id, role: parsed.data.event_role ?? "" },
      ]);
    }
    return NextResponse.json(sponsor);
  } catch (error) {
    console.error("POST /api/sponsors:", error);
    return NextResponse.json({ error: "Failed to create sponsor." }, { status: 500 });
  }
}
