import {
  LIFECYCLE_MILESTONES,
  LIFECYCLE_PHASES,
  type LifecyclePhaseId,
  type OwnerRole,
} from "@/lib/event-lifecycle";

export const MUSEUM_EXPENSE_CATEGORIES = [
  { key: "entertainment", label: "Entertainment" },
  { key: "production", label: "Production" },
  { key: "marketing", label: "Marketing" },
  { key: "food_beverage", label: "Food & Beverage" },
  { key: "staffing", label: "Staffing" },
  { key: "contingency", label: "Contingency amount" },
  { key: "sponsorship_offset", label: "Sponsorship offset" },
] as const;

export type MuseumExpenseKey = (typeof MUSEUM_EXPENSE_CATEGORIES)[number]["key"];

export type MuseumExpensePlan = Partial<Record<MuseumExpenseKey, number | null>>;

export type MuseumIntakeValues = {
  name: string;
  eventTrack: "public" | "private";
  location: string;
  date: string;
  timeStart: string;
  timeEnd: string;
  owner: string;
  conceptTheme: string;
  targetAudience: string;
  intendedExperience: string;
  primaryObjectives: string;
  museumGoalAlignment: string;
  projectedAttendance: string;
  plannedBudget: string;
  sponsorshipTarget: string;
  expenses: Record<MuseumExpenseKey, string>;
};

export function emptyMuseumExpenses(): Record<MuseumExpenseKey, string> {
  return {
    entertainment: "",
    production: "",
    marketing: "",
    food_beverage: "",
    staffing: "",
    contingency: "",
    sponsorship_offset: "",
  };
}

export function checkpointTimingLabel(offsetDays: number): string {
  if (offsetDays === 0) return "Event day";
  if (offsetDays === 7) return "7 days";
  if (offsetDays < 0) return "Within 14 days";
  return `${Math.round(offsetDays / 7)} weeks`;
}

export type MasterCheckpointPreview = {
  phase: LifecyclePhaseId;
  phaseLabel: string;
  label: string;
  ownerRole: OwnerRole;
  offsetDays: number;
  timing: string;
};

export function masterCheckpointPreview(): MasterCheckpointPreview[] {
  return LIFECYCLE_MILESTONES.filter((item) => item.checkpoint).map((item) => ({
    phase: item.phase,
    phaseLabel: LIFECYCLE_PHASES.find((phase) => phase.id === item.phase)?.label ?? item.phase,
    label: item.label,
    ownerRole: item.ownerRole,
    offsetDays: item.offsetDays,
    timing: checkpointTimingLabel(item.offsetDays),
  }));
}

function parsedMoney(raw: string): number | null | "invalid" {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const amount = Number(trimmed);
  if (!Number.isFinite(amount) || amount < 0) return "invalid";
  return Math.round(amount * 100) / 100;
}

export function museumIntakeFieldErrors(
  values: MuseumIntakeValues
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!values.name.trim()) errors.name = "Event title is required.";
  if (!values.location) errors.location = "Choose a museum space.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date)) errors.date = "Date is required.";
  if (!values.timeStart) errors.timeStart = "Start time is required.";
  if (!values.timeEnd) errors.timeEnd = "End time is required.";
  if (!values.owner.trim()) errors.owner = "Owner is required.";
  if (!values.conceptTheme.trim()) errors.conceptTheme = "Describe the concept or theme.";
  if (!values.targetAudience.trim()) errors.targetAudience = "Name the target audience.";
  if (!values.intendedExperience.trim()) {
    errors.intendedExperience = "Describe the intended guest experience.";
  }
  if (!values.primaryObjectives.trim()) {
    errors.primaryObjectives = "Say what success looks like.";
  }
  if (!values.museumGoalAlignment.trim()) {
    errors.museumGoalAlignment = "Say how this supports Museum goals.";
  }
  if (!/^\d+$/.test(values.projectedAttendance.trim())) {
    errors.projectedAttendance = "Enter a preliminary attendance estimate.";
  }
  const budget = parsedMoney(values.plannedBudget);
  if (budget == null) errors.plannedBudget = "Enter a preliminary total budget.";
  if (budget === "invalid") errors.plannedBudget = "Enter a valid budget.";
  if (parsedMoney(values.sponsorshipTarget) === "invalid") {
    errors.sponsorshipTarget = "Enter a valid amount.";
  }
  for (const category of MUSEUM_EXPENSE_CATEGORIES) {
    if (parsedMoney(values.expenses[category.key]) === "invalid") {
      errors[category.key] = "Enter a valid amount.";
    }
  }
  return errors;
}

export function museumIntakeCreateBody(values: MuseumIntakeValues) {
  const expensePlan: MuseumExpensePlan = {};
  for (const category of MUSEUM_EXPENSE_CATEGORIES) {
    const amount = parsedMoney(values.expenses[category.key]);
    if (typeof amount === "number") expensePlan[category.key] = amount;
  }
  const sponsorship = parsedMoney(values.sponsorshipTarget);
  const contingency = parsedMoney(values.expenses.contingency);
  const budget = parsedMoney(values.plannedBudget);
  return {
    name: values.name.trim(),
    date: values.date,
    location: values.location,
    owner: values.owner.trim(),
    status: "planning" as const,
    description: values.conceptTheme.trim(),
    event_type: null,
    event_track: values.eventTrack,
    planned_budget: typeof budget === "number" ? budget : null,
    event_goals: values.primaryObjectives.trim(),
    core_activities: values.intendedExperience.trim(),
    event_time_start: values.timeStart,
    event_time_end: values.timeEnd,
    lifecycle_phase: "concept" as const,
    weekly_status: "green" as const,
    projected_attendance: Number(values.projectedAttendance),
    concept_theme: values.conceptTheme.trim(),
    target_audience: values.targetAudience.trim(),
    intended_experience: values.intendedExperience.trim(),
    primary_objectives: values.primaryObjectives.trim(),
    museum_goal_alignment: values.museumGoalAlignment.trim(),
    sponsorship_target: typeof sponsorship === "number" ? sponsorship : null,
    contingency_amount: typeof contingency === "number" ? contingency : null,
    expense_plan: expensePlan,
  };
}
