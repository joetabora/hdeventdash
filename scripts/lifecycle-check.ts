import {
  buildMilestoneInserts,
  DEALERSHIP_CHECKLIST_SECTIONS,
  phaseAdvanceBlock,
  resolvePhase,
  summarizeMilestones,
  suggestPhase,
  weeksOutLabel,
  isLeadershipAtRisk,
  LIFECYCLE_MILESTONES,
} from "../src/lib/event-lifecycle";
import {
  emptyMuseumExpenses,
  masterCheckpointPreview,
  museumIntakeCreateBody,
  museumIntakeFieldErrors,
} from "../src/lib/museum-intake";
import { eventCreateSchema } from "../src/lib/validation/event-mutation-schemas";

const now = new Date("2026-12-13T15:00:00Z");

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

assert(suggestPhase("2027-04-04", "planning", now) === "concept", "15 weeks is concept");
assert(suggestPhase("2026-12-13", "planning", now) === "execution", "event day is execution");
assert(suggestPhase("2026-12-18", "planning", now) === "execution", "five days is execution");
assert(suggestPhase("2026-12-01", "completed", now) === "evaluation", "recently completed is evaluation");
assert(suggestPhase("2026-11-01", "completed", now) === "improvement", "older completed events move to improvement");
assert(resolvePhase({ date: "2026-12-20", lifecycle_phase: "partnerships" }, now) === "partnerships", "stored phase wins");
assert(weeksOutLabel("2026-12-13", now) === "Today", "today label");

const inserts = buildMilestoneInserts("event-1", "2026-12-13");
assert(inserts.length === LIFECYCLE_MILESTONES.length, "template length");
assert(inserts.filter((row) => row.is_approval).length === 6, "six approval gates");
assert(inserts.filter((row) => row.is_checkpoint).length === 10, "ten master checkpoints");
const conceptGate = inserts.find((row) => row.label === "Concept approval");
assert(conceptGate?.is_approval === true && conceptGate.is_checkpoint === true, "concept approval is a checkpoint gate");
assert(conceptGate?.offset_days === 98, "concept approval is 14 weeks out");

const open = inserts.map((row) => ({
  ...row,
  milestone_status: row.label === "Concept approval" ? "not_started" : "complete",
  is_checked: row.label !== "Concept approval",
}));
const blocked = phaseAdvanceBlock("concept", "budget", open);
assert(blocked?.includes("Concept approval") === true, "gate blocks the next phase");
assert(phaseAdvanceBlock("budget", "concept", open) === null, "moving backward is allowed");

const rollup = summarizeMilestones(open, { date: "2026-12-13", lifecycle_phase: "concept" }, now);
assert(rollup.openApprovals === 1, "open approval is counted");
assert(rollup.nextLabel === "Concept approval", "next milestone is the open approval");

const risk = isLeadershipAtRisk(
  { date: "2026-12-20", status: "planning", weekly_status: "red" },
  rollup,
  now
);
assert(risk === true, "red weekly status is at risk");
assert(
  isLeadershipAtRisk(
    { date: "2026-12-01", status: "completed", weekly_status: "red" },
    rollup,
    now
  ) === false,
  "completed events are not at risk"
);

const checkpoints = masterCheckpointPreview();
assert(checkpoints.length === 10, "preview lists ten checkpoints");
assert(checkpoints[0]?.label === "Concept approval" && checkpoints[0].timing === "14 weeks", "concept approval timing");
assert(checkpoints[1]?.timing === "12 weeks", "budget approval timing");
assert(checkpoints[7]?.label === "Final operational confirmation" && checkpoints[7].timing === "7 days", "seven day confirmation");
assert(checkpoints[8]?.timing === "Event day", "execution day");
assert(checkpoints[9]?.timing === "Within 14 days", "post-event window");
assert(checkpoints.every((item) => item.ownerRole.length > 0), "every checkpoint has an owner");
assert(
  !LIFECYCLE_MILESTONES.some((item) =>
    (DEALERSHIP_CHECKLIST_SECTIONS as readonly string[]).includes(item.phase)
  ),
  "playbook milestones are not dealership sections"
);

const intake = museumIntakeCreateBody({
  name: "Garage Social",
  eventTrack: "public",
  location: "Garage",
  date: "2026-06-12",
  timeStart: "18:00",
  timeEnd: "21:00",
  owner: "Events Lead",
  conceptTheme: "Summer night in the Garage",
  targetAudience: "Members and first-time guests",
  intendedExperience: "Music, a short film, and a hosted bar",
  primaryObjectives: "A full room and a clear next visit",
  museumGoalAlignment: "Brings new guests into the collection",
  projectedAttendance: "180",
  plannedBudget: "12000",
  sponsorshipTarget: "4000",
  expenses: { ...emptyMuseumExpenses(), entertainment: "2500", contingency: "1000" },
});
const blankErrors = museumIntakeFieldErrors({
  name: "",
  eventTrack: "public",
  location: "",
  date: "",
  timeStart: "",
  timeEnd: "",
  owner: "",
  conceptTheme: "",
  targetAudience: "",
  intendedExperience: "",
  primaryObjectives: "",
  museumGoalAlignment: "",
  projectedAttendance: "",
  plannedBudget: "",
  sponsorshipTarget: "",
  expenses: emptyMuseumExpenses(),
});
assert(blankErrors.name === "Event title is required.", "empty title is rejected");
assert(blankErrors.conceptTheme != null, "empty concept is rejected");
assert(
  Object.keys(
    museumIntakeFieldErrors({
      name: "Garage Social",
      eventTrack: "public",
      location: "Garage",
      date: "2026-06-12",
      timeStart: "18:00",
      timeEnd: "21:00",
      owner: "Events Lead",
      conceptTheme: "Summer night in the Garage",
      targetAudience: "Members and first-time guests",
      intendedExperience: "Music, a short film, and a hosted bar",
      primaryObjectives: "A full room and a clear next visit",
      museumGoalAlignment: "Brings new guests into the collection",
      projectedAttendance: "180",
      plannedBudget: "12000",
      sponsorshipTarget: "4000",
      expenses: { ...emptyMuseumExpenses(), entertainment: "2500", contingency: "1000" },
    })
  ).length === 0,
  "complete intake has no field errors"
);
assert(intake.lifecycle_phase === "concept", "new events start in concept");
assert(intake.weekly_status === "green", "new events start green");
assert(intake.contingency_amount === 1000, "contingency amount is saved");
assert(!("playbook_workflow" in intake), "intake does not send activity budgets");
const parsed = eventCreateSchema.safeParse(intake);
assert(parsed.success, parsed.success ? "schema" : parsed.error.message);

console.log("lifecycle checks passed");
