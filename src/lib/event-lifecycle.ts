import { addDays, differenceInDays, format, parseISO } from "date-fns";

/** Master timeline phases from the museum Events Lead playbook. */
export const LIFECYCLE_PHASES = [
  {
    id: "concept",
    label: "Concept & Initial Approval",
    short: "Concept",
    window: "16–14 weeks out",
  },
  {
    id: "budget",
    label: "Budget & Resource Planning",
    short: "Budget",
    window: "14–12 weeks",
  },
  {
    id: "alignment",
    label: "Departmental Alignment & Production Planning",
    short: "Alignment",
    window: "12–10 weeks",
  },
  {
    id: "partners",
    label: "Vendor, Sponsor & Partnership Development",
    short: "Partners",
    window: "10–8 weeks",
  },
  {
    id: "marketing",
    label: "Marketing & Promotional Launch",
    short: "Marketing",
    window: "8–6 weeks",
  },
  {
    id: "logistics",
    label: "Production & Logistics Confirmation",
    short: "Logistics",
    window: "6–4 weeks",
  },
  {
    id: "readiness",
    label: "Final Readiness & Departmental Confirmation",
    short: "Readiness",
    window: "4–2 weeks",
  },
  {
    id: "final_week",
    label: "Final Event Preparation",
    short: "Final week",
    window: "Final 7 days",
  },
  {
    id: "execution",
    label: "Event Execution",
    short: "Event day",
    window: "Event day",
  },
  {
    id: "review",
    label: "Post-Event Review & Performance Analysis",
    short: "Review",
    window: "1–2 weeks after",
  },
] as const;

export type LifecyclePhaseId = (typeof LIFECYCLE_PHASES)[number]["id"];

export const LIFECYCLE_PHASE_IDS = LIFECYCLE_PHASES.map((phase) => phase.id) as [
  LifecyclePhaseId,
  ...LifecyclePhaseId[],
];

export const PLANNING_PHASES: readonly LifecyclePhaseId[] = [
  "concept",
  "budget",
  "alignment",
  "partners",
  "marketing",
  "logistics",
];

export const FINAL_READINESS_PHASES: readonly LifecyclePhaseId[] = [
  "readiness",
  "final_week",
];

export const WEEKLY_STATUSES = [
  { id: "green", label: "Green", hint: "On track" },
  { id: "yellow", label: "Yellow", hint: "Watch closely" },
  { id: "red", label: "Red", hint: "Needs a decision" },
] as const;

export type WeeklyStatus = (typeof WEEKLY_STATUSES)[number]["id"];

export const MILESTONE_STATUSES = [
  { id: "not_started", label: "Not started" },
  { id: "in_progress", label: "In progress" },
  { id: "complete", label: "Complete" },
  { id: "blocked", label: "Blocked" },
] as const;

export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number]["id"];

export const OWNER_ROLES = [
  "Events Lead",
  "Craig/Event Team",
  "Marketing",
  "Operations",
  "Guest Experience",
  "1903 Sales",
] as const;

export type OwnerRole = (typeof OWNER_ROLES)[number];

export type MilestoneTemplate = {
  phase: LifecyclePhaseId;
  label: string;
  ownerRole: OwnerRole;
  /** Days before the event date. Negative means after the event. */
  offsetDays: number;
  approval?: boolean;
};

/**
 * Deliverables and approval gates, in timeline order.
 * Keep labels in sync with supabase-seed-event-lifecycle.sql.
 */
export const LIFECYCLE_MILESTONES: readonly MilestoneTemplate[] = [
  { phase: "concept", label: "Concept brief drafted", ownerRole: "Events Lead", offsetDays: 112 },
  { phase: "concept", label: "Concept approval", ownerRole: "Events Lead", offsetDays: 105, approval: true },
  { phase: "budget", label: "Resource plan and draft budget", ownerRole: "Events Lead", offsetDays: 98 },
  { phase: "budget", label: "Budget approval", ownerRole: "Events Lead", offsetDays: 91, approval: true },
  { phase: "alignment", label: "Departmental alignment meeting", ownerRole: "Operations", offsetDays: 84 },
  { phase: "alignment", label: "Production plan locked", ownerRole: "Craig/Event Team", offsetDays: 77 },
  { phase: "alignment", label: "Major scope changes approved", ownerRole: "Events Lead", offsetDays: 70, approval: true },
  { phase: "partners", label: "Vendor and sponsor shortlist", ownerRole: "Operations", offsetDays: 70 },
  { phase: "partners", label: "Partnership outreach underway", ownerRole: "Events Lead", offsetDays: 63 },
  { phase: "partners", label: "Contracts signed", ownerRole: "Events Lead", offsetDays: 56, approval: true },
  { phase: "marketing", label: "Brand and creative approval", ownerRole: "Marketing", offsetDays: 56, approval: true },
  { phase: "marketing", label: "Promotional launch", ownerRole: "Marketing", offsetDays: 42 },
  { phase: "logistics", label: "Run of show drafted", ownerRole: "Craig/Event Team", offsetDays: 42 },
  { phase: "logistics", label: "Logistics confirmation", ownerRole: "Operations", offsetDays: 28 },
  { phase: "readiness", label: "Departmental confirmation", ownerRole: "Operations", offsetDays: 28 },
  { phase: "readiness", label: "Safety approval", ownerRole: "Operations", offsetDays: 21, approval: true },
  { phase: "readiness", label: "Final readiness check", ownerRole: "Craig/Event Team", offsetDays: 14 },
  { phase: "final_week", label: "Seven-day preparation list", ownerRole: "Craig/Event Team", offsetDays: 7 },
  { phase: "final_week", label: "Staff briefing", ownerRole: "Craig/Event Team", offsetDays: 1 },
  { phase: "execution", label: "Event day execution", ownerRole: "Craig/Event Team", offsetDays: 0 },
  { phase: "review", label: "Attendance and budget actuals", ownerRole: "Events Lead", offsetDays: -3 },
  { phase: "review", label: "Sponsorship and guest feedback", ownerRole: "Events Lead", offsetDays: -7 },
  { phase: "review", label: "Lessons and recommendations", ownerRole: "Events Lead", offsetDays: -14 },
];

const PHASE_INDEX = new Map(LIFECYCLE_PHASES.map((phase, index) => [phase.id, index]));

export function isLifecyclePhase(value: unknown): value is LifecyclePhaseId {
  return typeof value === "string" && PHASE_INDEX.has(value as LifecyclePhaseId);
}

export function isWeeklyStatus(value: unknown): value is WeeklyStatus {
  return value === "green" || value === "yellow" || value === "red";
}

export function isMilestoneStatus(value: unknown): value is MilestoneStatus {
  return (
    value === "not_started" ||
    value === "in_progress" ||
    value === "complete" ||
    value === "blocked"
  );
}

export function phaseById(id: LifecyclePhaseId) {
  return LIFECYCLE_PHASES[PHASE_INDEX.get(id) ?? 0];
}

export function phaseIndex(id: LifecyclePhaseId): number {
  return PHASE_INDEX.get(id) ?? 0;
}

export function daysUntilEvent(date: string, now = new Date()): number {
  return differenceInDays(parseISO(date), now);
}

export function weeksOutLabel(date: string, now = new Date()): string {
  const days = daysUntilEvent(date, now);
  if (Number.isNaN(days)) return "Date open";
  if (days === 0) return "Today";
  if (days < 0) {
    const after = Math.abs(days);
    if (after < 7) return after === 1 ? "1 day after" : `${after} days after`;
    const weeks = Math.max(1, Math.round(after / 7));
    return weeks === 1 ? "1 week after" : `${weeks} weeks after`;
  }
  if (days < 7) return days === 1 ? "1 day out" : `${days} days out`;
  const weeks = Math.max(1, Math.round(days / 7));
  return weeks === 1 ? "1 week out" : `${weeks} weeks out`;
}

/** Suggest a phase from the event date when none has been stored yet. */
export function suggestPhase(
  date: string,
  status?: string | null,
  now = new Date()
): LifecyclePhaseId {
  if (status === "completed") return "review";
  if (status === "live_event") return "execution";
  const days = daysUntilEvent(date, now);
  if (Number.isNaN(days) || days < 0) return "review";
  if (days === 0) return "execution";
  if (days <= 7) return "final_week";
  const weeks = days / 7;
  if (weeks >= 14) return "concept";
  if (weeks >= 12) return "budget";
  if (weeks >= 10) return "alignment";
  if (weeks >= 8) return "partners";
  if (weeks >= 6) return "marketing";
  if (weeks >= 4) return "logistics";
  return "readiness";
}

export function resolvePhase(event: {
  lifecycle_phase?: string | null;
  date: string;
  status?: string | null;
}, now = new Date()): LifecyclePhaseId {
  if (isLifecyclePhase(event.lifecycle_phase)) return event.lifecycle_phase;
  return suggestPhase(event.date, event.status, now);
}

export function resolveWeeklyStatus(event: {
  weekly_status?: string | null;
}): WeeklyStatus {
  return isWeeklyStatus(event.weekly_status) ? event.weekly_status : "green";
}

export type MilestoneLike = {
  section: string;
  label: string;
  is_checked?: boolean | null;
  milestone_status?: string | null;
  is_approval?: boolean | null;
  owner_role?: string | null;
  assignee?: string | null;
  deadline?: string | null;
  offset_days?: number | null;
  sort_order?: number | null;
  comment?: string | null;
};

export function isPhaseMilestone(item: { section: string }): boolean {
  return isLifecyclePhase(item.section);
}

export function milestoneStatusOf(item: MilestoneLike): MilestoneStatus {
  if (isMilestoneStatus(item.milestone_status)) return item.milestone_status;
  return item.is_checked ? "complete" : "not_started";
}

export function isMilestoneComplete(item: MilestoneLike): boolean {
  return milestoneStatusOf(item) === "complete";
}

export function deadlineFor(item: MilestoneLike, eventDate: string): string | null {
  if (typeof item.offset_days === "number" && Number.isFinite(item.offset_days)) {
    return format(addDays(parseISO(eventDate), -item.offset_days), "yyyy-MM-dd");
  }
  return item.deadline ?? null;
}

export function milestoneOwner(item: MilestoneLike): string {
  const role = item.owner_role?.trim();
  const person = item.assignee?.trim();
  if (role && person) return `${role} · ${person}`;
  return role || person || "Unassigned";
}

export type LifecycleRollup = {
  total: number;
  complete: number;
  percent: number;
  nextLabel: string | null;
  nextOwner: string | null;
  openApprovals: number;
  overdueApprovals: number;
};

export function emptyRollup(): LifecycleRollup {
  return {
    total: 0,
    complete: 0,
    percent: 0,
    nextLabel: null,
    nextOwner: null,
    openApprovals: 0,
    overdueApprovals: 0,
  };
}

function milestoneOrder(item: MilestoneLike): number {
  const phase = isLifecyclePhase(item.section) ? phaseIndex(item.section) : 99;
  return phase * 1000 + (item.sort_order ?? 0);
}

export function phaseMilestones(items: readonly MilestoneLike[]): MilestoneLike[] {
  const phased = items.filter(isPhaseMilestone);
  return (phased.length > 0 ? phased : [...items]).slice().sort(
    (a, b) => milestoneOrder(a) - milestoneOrder(b)
  );
}

export function summarizeMilestones(
  items: readonly MilestoneLike[],
  event: { date: string; lifecycle_phase?: string | null; status?: string | null },
  now = new Date()
): LifecycleRollup {
  const rows = phaseMilestones(items);
  if (rows.length === 0) return emptyRollup();
  const phase = resolvePhase(event, now);
  const currentIndex = phaseIndex(phase);
  const today = format(now, "yyyy-MM-dd");
  let complete = 0;
  let openApprovals = 0;
  let overdueApprovals = 0;
  let next: MilestoneLike | null = null;

  for (const item of rows) {
    const done = isMilestoneComplete(item);
    if (done) complete += 1;
    const itemPhase = isLifecyclePhase(item.section) ? item.section : phase;
    const inScope = phaseIndex(itemPhase) <= currentIndex;
    if (item.is_approval && !done && inScope) {
      openApprovals += 1;
      const due = deadlineFor(item, event.date);
      if (due && due < today) overdueApprovals += 1;
    }
    if (!next && !done) next = item;
  }

  return {
    total: rows.length,
    complete,
    percent: Math.round((complete / rows.length) * 100),
    nextLabel: next?.label ?? null,
    nextOwner: next ? milestoneOwner(next) : null,
    openApprovals,
    overdueApprovals,
  };
}

export function phaseAdvanceBlock(
  from: LifecyclePhaseId,
  to: LifecyclePhaseId,
  items: readonly MilestoneLike[]
): string | null {
  if (phaseIndex(to) <= phaseIndex(from)) return null;
  const open = phaseMilestones(items).filter((item) => {
    if (!item.is_approval || isMilestoneComplete(item)) return false;
    if (!isLifecyclePhase(item.section)) return false;
    return phaseIndex(item.section) < phaseIndex(to);
  });
  if (open.length === 0) return null;
  const names = open.slice(0, 3).map((item) => item.label).join(", ");
  const extra = open.length > 3 ? ` and ${open.length - 3} more` : "";
  return `Sign off ${names}${extra} before moving to ${phaseById(to).label}.`;
}

export function isLeadershipAtRisk(
  event: {
    date: string;
    status: string;
    weekly_status?: string | null;
  },
  rollup: LifecycleRollup,
  now = new Date()
): boolean {
  if (event.status === "completed") return false;
  const weekly = resolveWeeklyStatus(event);
  if (weekly === "red") return true;
  if (rollup.overdueApprovals > 0) return true;
  const days = daysUntilEvent(event.date, now);
  if (weekly === "yellow" && days >= 0 && days <= 28) return true;
  if (
    event.status !== "live_event" &&
    days >= 0 &&
    days <= 5 &&
    rollup.total > 0 &&
    rollup.percent < 100
  ) {
    return true;
  }
  return false;
}

export function deadlineOn(eventDate: string, offsetDays: number): string {
  return format(addDays(parseISO(eventDate), -offsetDays), "yyyy-MM-dd");
}

export type MilestoneInsert = {
  event_id: string;
  section: LifecyclePhaseId;
  label: string;
  sort_order: number;
  is_checked: boolean;
  assignee: string | null;
  comment: string | null;
  owner_role: OwnerRole;
  offset_days: number;
  deadline: string;
  is_approval: boolean;
  milestone_status: MilestoneStatus;
};

export function buildMilestoneInserts(
  eventId: string,
  eventDate: string
): MilestoneInsert[] {
  return LIFECYCLE_MILESTONES.map((item, index) => ({
    event_id: eventId,
    section: item.phase,
    label: item.label,
    sort_order: index,
    is_checked: false,
    assignee: null,
    comment: null,
    owner_role: item.ownerRole,
    offset_days: item.offsetDays,
    deadline: deadlineOn(eventDate, item.offsetDays),
    is_approval: Boolean(item.approval),
    milestone_status: "not_started",
  }));
}
