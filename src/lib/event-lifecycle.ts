import { addDays, differenceInDays, format, parseISO } from "date-fns";

/** Eight phases from the Harley-Davidson Museum Event Management Playbook. */
export const LIFECYCLE_PHASES = [
  {
    id: "concept",
    label: "Concept & Strategy",
    short: "Concept",
    window: "16–14 weeks out",
  },
  {
    id: "budget",
    label: "Budget & Feasibility",
    short: "Budget",
    window: "14–12 weeks out",
  },
  {
    id: "alignment",
    label: "Planning & Departmental Alignment",
    short: "Alignment",
    window: "12–10 weeks out",
  },
  {
    id: "partnerships",
    label: "Partnerships & Marketing",
    short: "Partnerships",
    window: "10–6 weeks out",
  },
  {
    id: "readiness",
    label: "Pre-Event Readiness",
    short: "Readiness",
    window: "6–2 weeks out",
  },
  {
    id: "execution",
    label: "Event Execution",
    short: "Execution",
    window: "Final 7 days + event day",
  },
  {
    id: "evaluation",
    label: "Post-Event Evaluation",
    short: "Evaluation",
    window: "1–2 weeks after",
  },
  {
    id: "improvement",
    label: "Data Analysis & Continuous Improvement",
    short: "Improvement",
    window: "After evaluation",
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
  "partnerships",
];

export const FINAL_READINESS_PHASES: readonly LifecyclePhaseId[] = ["readiness"];

/** Previous 10-phase ids, remapped when an event is reseeded. */
export const LEGACY_PHASE_SECTIONS = [
  "partners",
  "marketing",
  "logistics",
  "final_week",
  "review",
] as const;

/** Dealership playbook sections inserted by create_event_with_checklist. */
export const DEALERSHIP_CHECKLIST_SECTIONS = [
  "Pre-Event Preparation",
  "Checklist / Materials",
  "Event Week Flow",
  "Post-Event Follow-Up",
  "Roles & Responsibilities",
  "Metrics for Success",
] as const;

export const WEEKLY_STATUSES = [
  { id: "green", label: "Green", hint: "On schedule" },
  { id: "yellow", label: "Yellow", hint: "At risk; intervention may be needed" },
  { id: "red", label: "Red", hint: "Behind or needs a leadership decision" },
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
  "Craig / Event Team Manager",
  "Marketing",
  "Operations",
  "Facilities",
  "Security",
  "Finance",
  "Department lead",
  "External partner",
] as const;

export type OwnerRole = (typeof OWNER_ROLES)[number];

export type MilestoneTemplate = {
  phase: LifecyclePhaseId;
  label: string;
  ownerRole: OwnerRole;
  /** Days before the event date. Negative means after the event. */
  offsetDays: number;
  approval?: boolean;
  /** Master timeline checkpoint shown on every event. */
  checkpoint?: boolean;
};

/**
 * Playbook deliverables, approval gates, and the ten master checkpoints.
 * Keep labels in sync with supabase-migration-event-lifecycle.sql.
 */
export const LIFECYCLE_MILESTONES: readonly MilestoneTemplate[] = [
  { phase: "concept", label: "Target audience and intended experience defined", ownerRole: "Events Lead", offsetDays: 108 },
  { phase: "concept", label: "Primary objectives established", ownerRole: "Events Lead", offsetDays: 105 },
  { phase: "concept", label: "Alignment with Museum goals confirmed", ownerRole: "Events Lead", offsetDays: 102 },
  { phase: "concept", label: "Feasibility and resource check completed", ownerRole: "Events Lead", offsetDays: 100 },
  { phase: "concept", label: "Concept approval", ownerRole: "Events Lead", offsetDays: 98, approval: true, checkpoint: true },
  { phase: "budget", label: "Preliminary budget created", ownerRole: "Events Lead", offsetDays: 94 },
  { phase: "budget", label: "Expense categories and allocations set", ownerRole: "Finance", offsetDays: 91 },
  { phase: "budget", label: "Revenue and sponsorship opportunities identified", ownerRole: "Events Lead", offsetDays: 88 },
  { phase: "budget", label: "Contingency allowance established", ownerRole: "Finance", offsetDays: 86 },
  { phase: "budget", label: "Budget approval", ownerRole: "Finance", offsetDays: 84, approval: true, checkpoint: true },
  { phase: "alignment", label: "Cross-department planning meeting held", ownerRole: "Events Lead", offsetDays: 80 },
  { phase: "alignment", label: "Participating departments and stakeholders identified", ownerRole: "Events Lead", offsetDays: 77 },
  { phase: "alignment", label: "Task ownership and deadlines assigned", ownerRole: "Craig / Event Team Manager", offsetDays: 75 },
  { phase: "alignment", label: "Master timeline created", ownerRole: "Craig / Event Team Manager", offsetDays: 73 },
  { phase: "alignment", label: "Preliminary layout and logistics defined", ownerRole: "Operations", offsetDays: 72 },
  { phase: "alignment", label: "Permits, safety, and compliance needs identified", ownerRole: "Security", offsetDays: 71 },
  { phase: "alignment", label: "Major scope changes approved", ownerRole: "Events Lead", offsetDays: 70, approval: true },
  { phase: "alignment", label: "Departmental alignment", ownerRole: "Events Lead", offsetDays: 70, checkpoint: true },
  { phase: "partnerships", label: "Critical vendors and entertainment confirmed", ownerRole: "Craig / Event Team Manager", offsetDays: 66 },
  { phase: "partnerships", label: "Sponsor agreements and activation deliverables locked", ownerRole: "Events Lead", offsetDays: 60 },
  { phase: "partnerships", label: "Contracts and legal approval", ownerRole: "Events Lead", offsetDays: 58, approval: true },
  { phase: "partnerships", label: "Major partnerships secured", ownerRole: "Events Lead", offsetDays: 56, checkpoint: true },
  { phase: "partnerships", label: "Marketing plan, messaging, and creative assets finalized", ownerRole: "Marketing", offsetDays: 48 },
  { phase: "partnerships", label: "Brand and creative approval", ownerRole: "Marketing", offsetDays: 46, approval: true },
  { phase: "partnerships", label: "Marketing launch", ownerRole: "Marketing", offsetDays: 42, checkpoint: true },
  { phase: "readiness", label: "Vendor contracts and arrival schedules confirmed", ownerRole: "Craig / Event Team Manager", offsetDays: 38 },
  { phase: "readiness", label: "Site layout, equipment, staffing, parking, and security finalized", ownerRole: "Facilities", offsetDays: 32 },
  { phase: "readiness", label: "Sponsor deliverables verified", ownerRole: "Events Lead", offsetDays: 30 },
  { phase: "readiness", label: "Production logistics confirmed", ownerRole: "Operations", offsetDays: 28, checkpoint: true },
  { phase: "readiness", label: "Safety and compliance approval", ownerRole: "Security", offsetDays: 21, approval: true },
  { phase: "readiness", label: "Formal readiness meeting completed", ownerRole: "Craig / Event Team Manager", offsetDays: 16 },
  { phase: "readiness", label: "Contingency and emergency plans reviewed", ownerRole: "Operations", offsetDays: 15 },
  { phase: "readiness", label: "Final readiness review", ownerRole: "Events Lead", offsetDays: 14, checkpoint: true },
  { phase: "execution", label: "Final operational confirmation", ownerRole: "Craig / Event Team Manager", offsetDays: 7, checkpoint: true },
  { phase: "execution", label: "Final team briefing completed", ownerRole: "Craig / Event Team Manager", offsetDays: 6 },
  { phase: "execution", label: "Setup, vendor arrival, and operational readiness confirmed", ownerRole: "Craig / Event Team Manager", offsetDays: 1 },
  { phase: "execution", label: "Event execution", ownerRole: "Events Lead", offsetDays: 0, checkpoint: true },
  { phase: "execution", label: "Breakdown and site restoration completed", ownerRole: "Facilities", offsetDays: -1 },
  { phase: "evaluation", label: "Attendance vs projection recorded", ownerRole: "Events Lead", offsetDays: -3 },
  { phase: "evaluation", label: "Actual vs approved budget reconciled", ownerRole: "Finance", offsetDays: -5 },
  { phase: "evaluation", label: "Sponsorship performance reviewed", ownerRole: "Events Lead", offsetDays: -7 },
  { phase: "evaluation", label: "Guest feedback and engagement summarized", ownerRole: "Marketing", offsetDays: -9 },
  { phase: "evaluation", label: "Vendor, partner, and departmental performance assessed", ownerRole: "Craig / Event Team Manager", offsetDays: -11 },
  { phase: "evaluation", label: "Lessons learned and recommendations documented", ownerRole: "Events Lead", offsetDays: -13 },
  { phase: "evaluation", label: "Post-event evaluation", ownerRole: "Events Lead", offsetDays: -14, checkpoint: true },
  { phase: "improvement", label: "Cost per attendee, revenue, and sponsorship contribution calculated", ownerRole: "Events Lead", offsetDays: -16 },
  { phase: "improvement", label: "Trends across events reviewed", ownerRole: "Events Lead", offsetDays: -18 },
  { phase: "improvement", label: "Recommendations for repeat, expand, modify, or retire", ownerRole: "Events Lead", offsetDays: -20 },
  { phase: "improvement", label: "Performance report and future recommendations recorded", ownerRole: "Events Lead", offsetDays: -21 },
];

export const CANONICAL_CHECKPOINT_LABEL = "Target audience and intended experience defined";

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
  if (status === "live_event") return "execution";
  const days = daysUntilEvent(date, now);
  if (status === "completed" || Number.isNaN(days) || days < 0) {
    return days < -14 ? "improvement" : "evaluation";
  }
  if (days <= 7) return "execution";
  const weeks = days / 7;
  if (weeks >= 14) return "concept";
  if (weeks >= 12) return "budget";
  if (weeks >= 10) return "alignment";
  if (weeks >= 6) return "partnerships";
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
  is_checkpoint: boolean;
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
    is_checkpoint: Boolean(item.checkpoint),
    milestone_status: "not_started",
  }));
}
