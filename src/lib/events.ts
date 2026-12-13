import { SupabaseClient } from "@supabase/supabase-js";
import {
  Event,
  EventStatus,
  EventType,
  ChecklistItem,
  EventDocument,
  EventComment,
  EventMedia,
  SwapMeetSpot,
  SwapMeetSpotSize,
  DocumentTag,
  MediaTag,
} from "@/types/database";
import {
  buildMilestoneInserts,
  CANONICAL_CHECKPOINT_LABEL,
  DEALERSHIP_CHECKLIST_SECTIONS,
  isLifecyclePhase,
  isPhaseMilestone,
  isWeeklyStatus,
  LEGACY_PHASE_SECTIONS,
  phaseAdvanceBlock,
  resolvePhase,
  suggestPhase,
  summarizeMilestones,
  type LifecycleRollup,
} from "@/lib/event-lifecycle";
import { getCurrentOrganizationId } from "@/lib/organization";
import {
  firstDayOfNextCalendarMonth,
  type EventBudgetPeer,
} from "@/lib/budgets";
import { sumPlaybookFrameworkCosts } from "@/lib/playbook-workflow";
import { validateEventUploadFile } from "@/lib/validation/upload-file";

export const EVENT_DOCUMENTS_BUCKET = "event-documents" as const;

/** Signed URL lifetime for event storage objects (authenticated users only). */
export const EVENT_DOCUMENTS_SIGNED_URL_TTL_SECONDS = 3600;

export async function getEvents(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("date", { ascending: true });
  if (error) throw error;
  return data as Event[];
}

/** ~18 months in the past through ~24 months ahead; excludes archived. */
export const DASHBOARD_EVENT_PAST_DAYS = 548;
export const DASHBOARD_EVENT_FUTURE_DAYS = 730;

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Same local-date window as {@link getEventsForDashboard} (for RPCs and API routes).
 */
export function getDashboardEventDateBounds(): { start: string; end: string } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - DASHBOARD_EVENT_PAST_DAYS);
  const end = new Date(today);
  end.setDate(end.getDate() + DASHBOARD_EVENT_FUTURE_DAYS);
  return { start: toLocalDateStr(start), end: toLocalDateStr(end) };
}

/**
 * Dashboard / kanban / analytics: avoid loading the full events history.
 */
export async function getEventsForDashboard(
  supabase: SupabaseClient,
  organizationId?: string | null
): Promise<Event[]> {
  const { start: startStr, end: endStr } = getDashboardEventDateBounds();

  let q = supabase
    .from("events")
    .select("*")
    .eq("is_archived", false)
    .gte("date", startStr)
    .lte("date", endStr)
    .order("date", { ascending: true });
  if (organizationId) {
    q = q.eq("organization_id", organizationId);
  }
  const { data, error } = await q;
  if (error) throw error;
  return data as Event[];
}

/**
 * Non-archived events whose `date` falls in the given calendar month (`YYYY-MM`).
 * For event-form / budget cap checks without loading all org events.
 */
export async function getEventBudgetSummariesForMonth(
  supabase: SupabaseClient,
  yearMonth: string,
  organizationId?: string | null
): Promise<EventBudgetPeer[]> {
  const ym = yearMonth.slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(ym)) return [];
  const monthStart = `${ym}-01`;
  const nextStart = firstDayOfNextCalendarMonth(ym);
  /** Use `*` so we do not reference `playbook_workflow` before that column exists (migration). */
  let q = supabase
    .from("events")
    .select("*")
    .eq("is_archived", false)
    .gte("date", monthStart)
    .lt("date", nextStart);
  if (organizationId) {
    q = q.eq("organization_id", organizationId);
  }
  const { data, error } = await q;
  if (error) throw error;
  const rows = (data ?? []) as Event[];
  const ids = rows.map((p) => p.id);
  if (ids.length === 0) return [];

  const { data: costRows, error: costErr } = await supabase
    .from("checklist_items")
    .select("event_id, estimated_cost")
    .in("event_id", ids);
  if (costErr) throw costErr;

  const byEvent = new Map<string, number>();
  for (const row of costRows ?? []) {
    const r = row as { event_id: string; estimated_cost?: unknown };
    const add = Number(r.estimated_cost) || 0;
    byEvent.set(r.event_id, (byEvent.get(r.event_id) ?? 0) + add);
  }

  return rows.map((p) => ({
    id: p.id,
    date: p.date,
    location: p.location,
    location_key: p.location_key ?? null,
    planned_budget: p.planned_budget ?? null,
    is_archived: p.is_archived,
    checklist_estimated_total: byEvent.get(p.id) ?? 0,
    playbook_line_items_total: sumPlaybookFrameworkCosts(p.playbook_workflow),
  }));
}

export type { EventBudgetPeer };

export type ChecklistStats = Record<
  string,
  { total: number; completed: number }
>;

export async function getChecklistStatsForEvents(
  supabase: SupabaseClient,
  eventIds: string[]
): Promise<ChecklistStats> {
  if (eventIds.length === 0) return {};

  const { data, error } = await supabase
    .from("checklist_items")
    .select("event_id, is_checked")
    .in("event_id", eventIds);
  if (error) throw error;

  const stats: ChecklistStats = {};
  for (const item of data) {
    if (!stats[item.event_id]) {
      stats[item.event_id] = { total: 0, completed: 0 };
    }
    stats[item.event_id].total++;
    if (item.is_checked) stats[item.event_id].completed++;
  }
  return stats;
}

export type { LifecycleRollup };

export async function getLifecycleRollups(
  supabase: SupabaseClient,
  events: Event[]
): Promise<Record<string, LifecycleRollup>> {
  if (events.length === 0) return {};
  const ids = events.map((event) => event.id);
  const extended = await supabase
    .from("checklist_items")
    .select(
      "event_id, section, label, is_checked, sort_order, milestone_status, is_approval, owner_role, assignee, deadline, offset_days"
    )
    .in("event_id", ids);

  let rows: Array<{
    event_id: string;
    section: string;
    label: string;
    is_checked?: boolean | null;
    sort_order?: number | null;
    milestone_status?: string | null;
    is_approval?: boolean | null;
    owner_role?: string | null;
    assignee?: string | null;
    deadline?: string | null;
    offset_days?: number | null;
  }> = [];
  if (!extended.error) {
    rows = (extended.data ?? []) as typeof rows;
  } else {
    const basic = await supabase
      .from("checklist_items")
      .select("event_id, section, label, is_checked, sort_order, assignee")
      .in("event_id", ids);
    if (basic.error) {
      console.error("getLifecycleRollups:", basic.error.message);
      return {};
    }
    rows = (basic.data ?? []) as typeof rows;
  }

  const grouped = new Map<string, NonNullable<typeof rows>>();
  for (const row of rows ?? []) {
    const list = grouped.get(row.event_id) ?? [];
    list.push(row);
    grouped.set(row.event_id, list);
  }

  const rollups: Record<string, LifecycleRollup> = {};
  for (const event of events) {
    rollups[event.id] = summarizeMilestones(grouped.get(event.id) ?? [], event);
  }
  return rollups;
}

/** Block a forward phase move while an earlier approval is still open. */
export async function lifecycleAdvanceError(
  supabase: SupabaseClient,
  eventId: string,
  nextPhase: string
): Promise<string | null> {
  if (!isLifecyclePhase(nextPhase)) return null;
  const { data: event, error } = await supabase
    .from("events")
    .select("lifecycle_phase, date, status")
    .eq("id", eventId)
    .maybeSingle();
  if (error || !event?.date) return null;

  const { data: items, error: itemError } = await supabase
    .from("checklist_items")
    .select("section, label, is_checked, milestone_status, is_approval, sort_order")
    .eq("event_id", eventId);
  if (itemError || !items) return null;

  return phaseAdvanceBlock(resolvePhase(event), nextPhase, items);
}

export async function getEvent(
  supabase: SupabaseClient,
  id: string,
  organizationId?: string | null
) {
  let q = supabase
    .from("events")
    .select("*")
    .eq("id", id);
  if (organizationId) {
    q = q.eq("organization_id", organizationId);
  }
  const { data, error } = await q.single();
  if (error) throw error;
  return data as Event;
}

/** Browser mutations should use `@/lib/events-api-client` (API routes + validation). */

export async function createEvent(
  supabase: SupabaseClient,
  event: {
    name: string;
    date: string;
    location: string;
    owner: string;
    status: EventStatus;
    description: string;
    onedrive_link?: string;
    user_id: string;
    event_type?: EventType | null;
    event_track?: "public" | "private" | null;
    planned_budget?: number | null;
    actual_budget?: number | null;
    event_goals?: string | null;
    core_activities?: string | null;
    giveaway_description?: string | null;
    giveaway_link?: string | null;
    rsvp_incentive?: string | null;
    rsvp_link?: string | null;
    event_time_start?: string | null;
    event_time_end?: string | null;
    playbook_workflow?: unknown | null;
    playbook_marketing?: unknown | null;
    lifecycle_phase?: Event["lifecycle_phase"];
    weekly_status?: Event["weekly_status"];
    projected_attendance?: number | null;
    concept_theme?: string | null;
    target_audience?: string | null;
    intended_experience?: string | null;
    primary_objectives?: string | null;
    museum_goal_alignment?: string | null;
    sponsorship_target?: number | null;
    contingency_amount?: number | null;
    expense_plan?: Event["expense_plan"];
  }
) {
  const { data, error } = await supabase.rpc("create_event_with_checklist", {
    p_name: event.name,
    p_date: event.date,
    p_location: event.location,
    p_owner: event.owner,
    p_status: event.status,
    p_description: event.description,
    p_onedrive_link: event.onedrive_link ?? null,
    p_user_id: event.user_id,
    p_event_type: event.event_type ?? null,
    p_planned_budget: event.planned_budget ?? null,
    p_actual_budget: event.actual_budget ?? null,
    p_event_goals: event.event_goals ?? null,
    p_core_activities: event.core_activities ?? null,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    throw new Error("create_event_with_checklist returned no row");
  }
  const created = row as Event;

  const promoFields: Record<string, unknown> = {};
  if (event.giveaway_description) promoFields.giveaway_description = event.giveaway_description;
  if (event.giveaway_link) promoFields.giveaway_link = event.giveaway_link;
  if (event.rsvp_incentive) promoFields.rsvp_incentive = event.rsvp_incentive;
  if (event.rsvp_link) promoFields.rsvp_link = event.rsvp_link;

  const extra: Partial<Event> = { ...(promoFields as Partial<Event>) };
  if (event.event_time_start != null && String(event.event_time_start).trim() !== "") {
    extra.event_time_start = event.event_time_start;
  }
  if (event.event_time_end != null && String(event.event_time_end).trim() !== "") {
    extra.event_time_end = event.event_time_end;
  }
  if (event.playbook_workflow != null) {
    extra.playbook_workflow = event.playbook_workflow;
  }
  if (event.playbook_marketing != null) {
    extra.playbook_marketing = event.playbook_marketing;
  }
  if (event.event_track === "public" || event.event_track === "private") {
    extra.event_track = event.event_track;
  }
  extra.lifecycle_phase = isLifecyclePhase(event.lifecycle_phase)
    ? event.lifecycle_phase
    : "concept";
  extra.weekly_status = isWeeklyStatus(event.weekly_status)
    ? event.weekly_status
    : "green";
  if (typeof event.projected_attendance === "number") {
    extra.projected_attendance = event.projected_attendance;
  }

  const museum = museumIntakePatch(event);
  let saved = created;
  try {
    saved = await updateEvent(supabase, created.id, { ...extra, ...museum });
  } catch (error) {
    if (Object.keys(museum).length === 0 || !isMissingIntakeColumn(error)) throw error;
    console.error(
      "Museum intake columns are missing. Run supabase-migration-museum-event-intake.sql.",
      error
    );
    saved = await updateEvent(supabase, created.id, extra);
  }
  return attachLifecycle(supabase, saved);
}

const MUSEUM_INTAKE_TEXT = [
  "concept_theme",
  "target_audience",
  "intended_experience",
  "primary_objectives",
  "museum_goal_alignment",
] as const;

function museumIntakePatch(event: {
  concept_theme?: string | null;
  target_audience?: string | null;
  intended_experience?: string | null;
  primary_objectives?: string | null;
  museum_goal_alignment?: string | null;
  sponsorship_target?: number | null;
  contingency_amount?: number | null;
  expense_plan?: Event["expense_plan"];
}): Partial<Event> {
  const patch: Partial<Event> = {};
  for (const key of MUSEUM_INTAKE_TEXT) {
    const value = event[key];
    if (typeof value === "string" && value.trim()) patch[key] = value.trim();
  }
  if (typeof event.sponsorship_target === "number") {
    patch.sponsorship_target = event.sponsorship_target;
  }
  if (typeof event.contingency_amount === "number") {
    patch.contingency_amount = event.contingency_amount;
  }
  if (event.expense_plan && Object.keys(event.expense_plan).length > 0) {
    patch.expense_plan = event.expense_plan;
  }
  return patch;
}

function isMissingIntakeColumn(error: unknown): boolean {
  const message =
    error && typeof error === "object" && "message" in error
      ? String((error as { message: unknown }).message)
      : String(error);
  return /concept_theme|target_audience|intended_experience|primary_objectives|museum_goal_alignment|sponsorship_target|contingency_amount|expense_plan/i.test(
    message
  );
}

async function attachLifecycle(
  supabase: SupabaseClient,
  event: Event
): Promise<Event> {
  try {
    await seedLifecycleMilestones(supabase, event.id, event.date);
    if (isLifecyclePhase(event.lifecycle_phase)) {
      if (isWeeklyStatus(event.weekly_status)) return event;
      return await updateEvent(supabase, event.id, { weekly_status: "green" });
    }
    return await updateEvent(supabase, event.id, {
      lifecycle_phase: suggestPhase(event.date, event.status),
      weekly_status: "green",
    });
  } catch (error) {
    console.error("lifecycle seed skipped:", error);
    return event;
  }
}

/** Insert the phase milestones once per event. No-ops when they already exist. */
export async function seedLifecycleMilestones(
  supabase: SupabaseClient,
  eventId: string,
  eventDate: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from("checklist_items")
    .select("id, section, label")
    .eq("event_id", eventId);
  if (error) throw error;
  const rows = data ?? [];
  if (rows.some((row) => row.label === CANONICAL_CHECKPOINT_LABEL)) return false;
  const staleIds = rows
    .filter(
      (row) =>
        isPhaseMilestone(row) ||
        (LEGACY_PHASE_SECTIONS as readonly string[]).includes(row.section) ||
        (DEALERSHIP_CHECKLIST_SECTIONS as readonly string[]).includes(row.section)
    )
    .map((row) => row.id);
  if (staleIds.length > 0) {
    const { error: deleteError } = await supabase
      .from("checklist_items")
      .delete()
      .in("id", staleIds);
    if (deleteError) throw deleteError;
  }
  const { error: insertError } = await supabase
    .from("checklist_items")
    .insert(buildMilestoneInserts(eventId, eventDate));
  if (insertError) throw insertError;
  return true;
}

export async function updateEvent(
  supabase: SupabaseClient,
  id: string,
  updates: Partial<Event>
) {
  const { data, error } = await supabase
    .from("events")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data as Event;
}

export async function deleteEvent(supabase: SupabaseClient, id: string) {
  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) throw error;
}

// Checklist operations
export async function getChecklistItems(supabase: SupabaseClient, eventId: string) {
  const { data, error } = await supabase
    .from("checklist_items")
    .select("*")
    .eq("event_id", eventId)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    ...row,
    estimated_cost:
      (row as { estimated_cost?: number | null }).estimated_cost ?? null,
  })) as ChecklistItem[];
}

export async function updateChecklistItem(
  supabase: SupabaseClient,
  id: string,
  updates: Partial<ChecklistItem>
) {
  const { data, error } = await supabase
    .from("checklist_items")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return {
    ...data,
    estimated_cost:
      (data as { estimated_cost?: number | null }).estimated_cost ?? null,
  } as ChecklistItem;
}

export async function addChecklistItem(
  supabase: SupabaseClient,
  item: {
    event_id: string;
    section: string;
    label: string;
    sort_order: number;
    estimated_cost?: number | null;
    owner_role?: string | null;
    deadline?: string | null;
    milestone_status?: ChecklistItem["milestone_status"];
    is_approval?: boolean | null;
  }
) {
  const { data, error } = await supabase
    .from("checklist_items")
    .insert({
      event_id: item.event_id,
      section: item.section,
      label: item.label,
      sort_order: item.sort_order,
      estimated_cost: item.estimated_cost ?? null,
      owner_role: item.owner_role ?? null,
      deadline: item.deadline ?? null,
      milestone_status: item.milestone_status ?? "not_started",
      is_approval: item.is_approval ?? false,
      is_checked: false,
    })
    .select()
    .single();
  if (error) throw error;
  return {
    ...data,
    estimated_cost:
      (data as { estimated_cost?: number | null }).estimated_cost ?? null,
  } as ChecklistItem;
}

export async function deleteChecklistItem(supabase: SupabaseClient, id: string) {
  const { error } = await supabase.from("checklist_items").delete().eq("id", id);
  if (error) throw error;
}

// Document operations
export async function getEventDocuments(supabase: SupabaseClient, eventId: string) {
  const { data, error } = await supabase
    .from("event_documents")
    .select("*")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as EventDocument[];
}

export async function uploadDocument(
  supabase: SupabaseClient,
  eventId: string,
  file: File,
  tag: DocumentTag,
  uploadedBy: string,
  /** When omitted, resolved from the Supabase session (first membership / client). */
  organizationId?: string | null
) {
  validateEventUploadFile(file);

  const orgId =
    organizationId ?? (await getCurrentOrganizationId(supabase));
  if (!orgId) throw new Error("No organization");

  const filePath = `${orgId}/${eventId}/${Date.now()}-${file.name}`;
  const bytes = await file.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from(EVENT_DOCUMENTS_BUCKET)
    .upload(filePath, bytes, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });
  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from("event_documents")
    .insert({
      event_id: eventId,
      file_name: file.name,
      file_path: filePath,
      file_size: file.size,
      tag,
      uploaded_by: uploadedBy,
    })
    .select()
    .single();
  if (error) throw error;
  return data as EventDocument;
}

export async function deleteDocument(
  supabase: SupabaseClient,
  doc: EventDocument
) {
  await supabase.storage.from(EVENT_DOCUMENTS_BUCKET).remove([doc.file_path]);
  const { error } = await supabase
    .from("event_documents")
    .delete()
    .eq("id", doc.id);
  if (error) throw error;
}

/**
 * Time-limited read URL; requires an authenticated Supabase client that passes
 * storage RLS (org-scoped paths).
 */
export async function createSignedEventDocumentUrl(
  supabase: SupabaseClient,
  filePath: string,
  expiresInSeconds: number = EVENT_DOCUMENTS_SIGNED_URL_TTL_SECONDS,
  options?: { download?: string | boolean }
): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(EVENT_DOCUMENTS_BUCKET)
    .createSignedUrl(filePath, expiresInSeconds, options);
  if (error) {
    console.error("createSignedUrl:", error.message);
    return null;
  }
  return data?.signedUrl ?? null;
}

/** Batch signed URLs for gallery grids (same TTL). */
export async function createSignedEventDocumentUrls(
  supabase: SupabaseClient,
  filePaths: string[],
  expiresInSeconds: number = EVENT_DOCUMENTS_SIGNED_URL_TTL_SECONDS
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const unique = [...new Set(filePaths)].filter(Boolean);
  if (unique.length === 0) return map;

  const { data, error } = await supabase.storage
    .from(EVENT_DOCUMENTS_BUCKET)
    .createSignedUrls(unique, expiresInSeconds);

  if (error) {
    console.error("createSignedUrls:", error.message);
    return map;
  }

  for (const row of data ?? []) {
    if (row.path && row.signedUrl && !row.error) {
      map.set(row.path, row.signedUrl);
    }
  }
  return map;
}

// Comment operations
export async function getEventComments(supabase: SupabaseClient, eventId: string) {
  const { data, error } = await supabase
    .from("event_comments")
    .select("*")
    .eq("event_id", eventId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data as EventComment[];
}

export async function addComment(
  supabase: SupabaseClient,
  comment: {
    event_id: string;
    user_id: string;
    user_email: string;
    content: string;
  }
) {
  const { data, error } = await supabase
    .from("event_comments")
    .insert(comment)
    .select()
    .single();
  if (error) throw error;
  return data as EventComment;
}

export async function deleteComment(supabase: SupabaseClient, id: string) {
  const { error } = await supabase
    .from("event_comments")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

// Media operations
export async function getEventMedia(supabase: SupabaseClient, eventId: string) {
  const { data, error } = await supabase
    .from("event_media")
    .select("*")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as EventMedia[];
}

export async function uploadMedia(
  supabase: SupabaseClient,
  eventId: string,
  file: File,
  tag: MediaTag,
  uploadedBy: string,
  organizationId?: string | null
) {
  validateEventUploadFile(file);

  const orgId =
    organizationId ?? (await getCurrentOrganizationId(supabase));
  if (!orgId) throw new Error("No organization");

  const filePath = `${orgId}/${eventId}/media/${Date.now()}-${file.name}`;

  const { error: uploadError } = await supabase.storage
    .from(EVENT_DOCUMENTS_BUCKET)
    .upload(filePath, file);
  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from("event_media")
    .insert({
      event_id: eventId,
      file_name: file.name,
      file_path: filePath,
      file_size: file.size,
      file_type: file.type,
      tag,
      uploaded_by: uploadedBy,
    })
    .select()
    .single();
  if (error) throw error;
  return data as EventMedia;
}

export async function deleteMedia(supabase: SupabaseClient, media: EventMedia) {
  await supabase.storage.from(EVENT_DOCUMENTS_BUCKET).remove([media.file_path]);
  const { error } = await supabase
    .from("event_media")
    .delete()
    .eq("id", media.id);
  if (error) throw error;
}

// Swap Meet Spots

export async function getSwapMeetSpots(
  supabase: SupabaseClient,
  eventId: string
): Promise<SwapMeetSpot[]> {
  const { data, error } = await supabase
    .from("swap_meet_spots")
    .select("*")
    .eq("event_id", eventId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as SwapMeetSpot[];
}

export async function addSwapMeetSpot(
  supabase: SupabaseClient,
  eventId: string,
  spot: { name: string; phone?: string; email?: string; spot_size: SwapMeetSpotSize }
): Promise<SwapMeetSpot> {
  const { data, error } = await supabase
    .from("swap_meet_spots")
    .insert({
      event_id: eventId,
      name: spot.name,
      phone: spot.phone ?? "",
      email: spot.email ?? "",
      spot_size: spot.spot_size,
    })
    .select()
    .single();
  if (error) throw error;
  return data as SwapMeetSpot;
}

export async function updateSwapMeetSpot(
  supabase: SupabaseClient,
  spotId: string,
  updates: Partial<Pick<SwapMeetSpot, "name" | "phone" | "email" | "spot_size">>
): Promise<SwapMeetSpot> {
  const { data, error } = await supabase
    .from("swap_meet_spots")
    .update(updates)
    .eq("id", spotId)
    .select()
    .single();
  if (error) throw error;
  return data as SwapMeetSpot;
}

export async function deleteSwapMeetSpot(
  supabase: SupabaseClient,
  spotId: string
) {
  const { error } = await supabase
    .from("swap_meet_spots")
    .delete()
    .eq("id", spotId);
  if (error) throw error;
}

export async function uploadSwapMeetWaiver(
  supabase: SupabaseClient,
  organizationId: string,
  eventId: string,
  spotId: string,
  file: File
): Promise<SwapMeetSpot> {
  const ts = Date.now();
  const filePath = `${organizationId}/${eventId}/swap-meet-waivers/${ts}-${file.name}`;

  const { error: uploadError } = await supabase.storage
    .from(EVENT_DOCUMENTS_BUCKET)
    .upload(filePath, file, { upsert: false });
  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from("swap_meet_spots")
    .update({ waiver_file_path: filePath, waiver_file_name: file.name })
    .eq("id", spotId)
    .select()
    .single();
  if (error) throw error;
  return data as SwapMeetSpot;
}
