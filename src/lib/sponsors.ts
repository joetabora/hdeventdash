import type { SupabaseClient } from "@supabase/supabase-js";
import type { Sponsor, SponsorEventLink, SponsorStatus } from "@/types/database";

export interface SponsorWithEvents extends Sponsor {
  events: SponsorEventLink[];
}

type SponsorRow = Sponsor;
type LinkRow = {
  sponsor_id: string;
  event_id: string;
  role: string;
  events: { name: string } | { name: string }[] | null;
};

function eventName(events: LinkRow["events"]): string {
  if (!events) return "Event";
  if (Array.isArray(events)) return events[0]?.name ?? "Event";
  return events.name;
}

function isMissingRelation(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "42P01" || /sponsors/i.test(error.message ?? "") && /does not exist/i.test(error.message ?? "");
}

export async function listSponsors(
  supabase: SupabaseClient,
  organizationId: string
): Promise<{ sponsors: SponsorWithEvents[]; schemaReady: boolean }> {
  const { data, error } = await supabase
    .from("sponsors")
    .select("*")
    .eq("organization_id", organizationId)
    .order("name", { ascending: true });

  if (error) {
    if (isMissingRelation(error)) return { sponsors: [], schemaReady: false };
    throw error;
  }

  const sponsors = (data ?? []) as SponsorRow[];
  if (sponsors.length === 0) return { sponsors: [], schemaReady: true };

  const { data: links, error: linkError } = await supabase
    .from("event_sponsors")
    .select("sponsor_id, event_id, role, events(name)")
    .in(
      "sponsor_id",
      sponsors.map((sponsor) => sponsor.id)
    );

  if (linkError) {
    if (isMissingRelation(linkError)) return { sponsors: [], schemaReady: false };
    throw linkError;
  }

  const bySponsor = new Map<string, SponsorEventLink[]>();
  for (const link of (links ?? []) as LinkRow[]) {
    const list = bySponsor.get(link.sponsor_id) ?? [];
    list.push({
      event_id: link.event_id,
      event_name: eventName(link.events),
      role: link.role ?? "",
    });
    bySponsor.set(link.sponsor_id, list);
  }

  return {
    schemaReady: true,
    sponsors: sponsors.map((sponsor) => ({
      ...sponsor,
      value: Number(sponsor.value) || 0,
      events: bySponsor.get(sponsor.id) ?? [],
    })),
  };
}

export async function sponsorNamesForEvent(
  supabase: SupabaseClient,
  eventId: string
): Promise<string[]> {
  const { data, error } = await supabase
    .from("event_sponsors")
    .select("role, sponsors(name)")
    .eq("event_id", eventId);

  if (error) {
    if (isMissingRelation(error)) return [];
    return [];
  }

  return (data ?? []).map((row) => {
    const sponsors = row.sponsors as { name: string } | { name: string }[] | null;
    const name = Array.isArray(sponsors) ? sponsors[0]?.name : sponsors?.name;
    const role = typeof row.role === "string" ? row.role.trim() : "";
    if (!name) return role;
    return role ? `${name} · ${role}` : name;
  }).filter(Boolean);
}

export async function createSponsor(
  supabase: SupabaseClient,
  input: {
    organization_id: string;
    name: string;
    status: SponsorStatus;
    value: number;
    contact_name: string;
    notes: string;
  }
) {
  const { data, error } = await supabase
    .from("sponsors")
    .insert(input)
    .select("*")
    .single();
  if (error) throw error;
  return data as Sponsor;
}

export async function updateSponsor(
  supabase: SupabaseClient,
  id: string,
  updates: Partial<Pick<Sponsor, "name" | "status" | "value" | "contact_name" | "notes">>
) {
  const { data, error } = await supabase
    .from("sponsors")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as Sponsor;
}

export async function deleteSponsor(supabase: SupabaseClient, id: string) {
  const { error } = await supabase.from("sponsors").delete().eq("id", id);
  if (error) throw error;
}

export async function replaceSponsorEvents(
  supabase: SupabaseClient,
  sponsorId: string,
  links: { event_id: string; role: string }[]
) {
  const { error: deleteError } = await supabase
    .from("event_sponsors")
    .delete()
    .eq("sponsor_id", sponsorId);
  if (deleteError) throw deleteError;
  if (links.length === 0) return;
  const { error } = await supabase.from("event_sponsors").insert(
    links.map((link) => ({
      sponsor_id: sponsorId,
      event_id: link.event_id,
      role: link.role,
    }))
  );
  if (error) throw error;
}
