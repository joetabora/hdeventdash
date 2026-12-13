import {
  buildMilestoneInserts,
  phaseAdvanceBlock,
  resolvePhase,
  summarizeMilestones,
  suggestPhase,
  weeksOutLabel,
  isLeadershipAtRisk,
  LIFECYCLE_MILESTONES,
} from "../src/lib/event-lifecycle";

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

console.log("lifecycle checks passed");
