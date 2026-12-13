"use client";

import { useState } from "react";
import type { Event } from "@/types/database";
import { apiPatchEvent } from "@/lib/events-api-client";
import { OWNER_ROLES } from "@/lib/event-lifecycle";
import { MUSEUM_EXPENSE_CATEGORIES, type MuseumExpenseKey } from "@/lib/museum-intake";
import { MUSEUM_SPACES, trackLabel } from "@/lib/museum";
import { showError } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";

function text(value: string | null | undefined): string {
  return value ?? "";
}

function money(value: number | null | undefined): string {
  if (value == null || Number.isNaN(Number(value))) return "";
  return String(value);
}

function parseMoney(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const amount = Number(trimmed);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return Math.round(amount * 100) / 100;
}

const CUSTOM = "__custom";

export function EventRecordEditor({
  event,
  canEdit,
  onEvent,
}: {
  event: Event;
  canEdit: boolean;
  onEvent: (event: Event) => void;
}) {
  const knownOwner = (OWNER_ROLES as readonly string[]).includes(event.owner);
  const [name, setName] = useState(event.name);
  const [track, setTrack] = useState<"public" | "private">(
    event.event_track === "private" ? "private" : "public"
  );
  const [location, setLocation] = useState(event.location ?? "");
  const [date, setDate] = useState(event.date);
  const [timeStart, setTimeStart] = useState(text(event.event_time_start));
  const [timeEnd, setTimeEnd] = useState(text(event.event_time_end));
  const [ownerChoice, setOwnerChoice] = useState(knownOwner ? event.owner : CUSTOM);
  const [customOwner, setCustomOwner] = useState(knownOwner ? "" : event.owner);
  const [concept, setConcept] = useState(text(event.concept_theme));
  const [audience, setAudience] = useState(text(event.target_audience));
  const [experience, setExperience] = useState(text(event.intended_experience));
  const [objectives, setObjectives] = useState(text(event.primary_objectives));
  const [alignment, setAlignment] = useState(text(event.museum_goal_alignment));
  const [attendance, setAttendance] = useState(
    event.projected_attendance == null ? "" : String(event.projected_attendance)
  );
  const [planned, setPlanned] = useState(money(event.planned_budget));
  const [sponsorship, setSponsorship] = useState(money(event.sponsorship_target));
  const [expenses, setExpenses] = useState<Record<MuseumExpenseKey, string>>(() => {
    const plan = event.expense_plan ?? {};
    return {
      entertainment: money(plan.entertainment),
      production: money(plan.production),
      marketing: money(plan.marketing),
      food_beverage: money(plan.food_beverage),
      staffing: money(plan.staffing),
      contingency: money(plan.contingency ?? event.contingency_amount),
      sponsorship_offset: money(plan.sponsorship_offset),
    };
  });
  const [saving, setSaving] = useState(false);

  const spaces = MUSEUM_SPACES.map((space) => space.label);
  const locationOptions = spaces.includes(location) || !location
    ? spaces
    : [location, ...spaces];
  const owner = (ownerChoice === CUSTOM ? customOwner : ownerChoice).trim();

  function setExpense(key: MuseumExpenseKey, value: string) {
    setExpenses((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    if (!canEdit) return;
    if (!name.trim() || !date || !owner) {
      showError("Title, date, and owner are required.");
      return;
    }
    const attendanceN = attendance.trim() ? Number(attendance) : null;
    if (attendanceN != null && (!Number.isInteger(attendanceN) || attendanceN < 0)) {
      showError("Estimated attendance must be a whole number.");
      return;
    }
    const expensePlan: NonNullable<Event["expense_plan"]> = {};
    for (const category of MUSEUM_EXPENSE_CATEGORIES) {
      expensePlan[category.key] = parseMoney(expenses[category.key]);
    }
    setSaving(true);
    try {
      const next = await apiPatchEvent(event.id, {
        name: name.trim(),
        event_track: track,
        location: location.trim(),
        date,
        event_time_start: timeStart.trim() || null,
        event_time_end: timeEnd.trim() || null,
        owner,
        concept_theme: concept.trim() || null,
        target_audience: audience.trim() || null,
        intended_experience: experience.trim() || null,
        primary_objectives: objectives.trim() || null,
        museum_goal_alignment: alignment.trim() || null,
        description: concept.trim(),
        event_goals: objectives.trim() || null,
        core_activities: experience.trim() || null,
        projected_attendance: attendanceN,
        planned_budget: parseMoney(planned),
        sponsorship_target: parseMoney(sponsorship),
        contingency_amount: parseMoney(expenses.contingency),
        expense_plan: expensePlan,
      });
      onEvent(next);
    } catch (error) {
      showError(error instanceof Error ? error.message : "Could not save the event.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card padding="lg" className="space-y-6" id="event-record">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-harley-orange">
          Event record
        </p>
        <h2 className="mt-1 text-lg font-semibold text-harley-text">Concept, schedule, and budget</h2>
        <p className="mt-1 text-sm text-harley-text-muted">
          Edit the event here. Weekly status and phase sit in the timeline above.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Input label="Event title" value={name} onChange={(e) => setName(e.target.value)} disabled={!canEdit} />
        </div>
        <div className="sm:col-span-2">
          <p className="mb-1.5 text-sm text-harley-text-muted">Track</p>
          <div className="grid grid-cols-2 gap-2">
            {(["public", "private"] as const).map((value) => (
              <Button
                key={value}
                type="button"
                variant={track === value ? "primary" : "secondary"}
                disabled={!canEdit}
                onClick={() => setTrack(value)}
                aria-pressed={track === value}
              >
                {trackLabel(value)}
              </Button>
            ))}
          </div>
        </div>
        <Select
          label="Venue / space"
          value={location}
          disabled={!canEdit}
          onChange={(e) => setLocation(e.target.value)}
          options={[
            { value: "", label: "Select a museum space" },
            ...locationOptions.map((label) => ({ value: label, label })),
          ]}
        />
        <div>
          <Select
            label="Owner"
            value={ownerChoice}
            disabled={!canEdit}
            onChange={(e) => setOwnerChoice(e.target.value)}
            options={[
              ...OWNER_ROLES.map((role) => ({ value: role, label: role })),
              { value: CUSTOM, label: "Custom" },
            ]}
          />
          {ownerChoice === CUSTOM ? (
            <Input
              className="mt-2"
              label="Custom owner"
              value={customOwner}
              disabled={!canEdit}
              onChange={(e) => setCustomOwner(e.target.value)}
            />
          ) : null}
        </div>
        <Input label="Date" type="date" value={date} disabled={!canEdit} onChange={(e) => setDate(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Start time" type="time" value={timeStart} disabled={!canEdit} onChange={(e) => setTimeStart(e.target.value)} />
          <Input label="End time" type="time" value={timeEnd} disabled={!canEdit} onChange={(e) => setTimeEnd(e.target.value)} />
        </div>
      </div>

      <div className="space-y-4 border-t border-border-subtle/40 pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-harley-orange">Phase 1 — Concept & Strategy</p>
        <Textarea label="Event concept / theme" value={concept} disabled={!canEdit} onChange={(e) => setConcept(e.target.value)} />
        <Textarea label="Target audience" value={audience} disabled={!canEdit} onChange={(e) => setAudience(e.target.value)} />
        <Textarea label="Intended guest experience" value={experience} disabled={!canEdit} onChange={(e) => setExperience(e.target.value)} />
        <Textarea label="Primary objectives" value={objectives} disabled={!canEdit} onChange={(e) => setObjectives(e.target.value)} />
        <Textarea label="How this supports Museum goals" value={alignment} disabled={!canEdit} onChange={(e) => setAlignment(e.target.value)} />
        <Input
          label="Estimated attendance"
          type="number"
          min={0}
          step={1}
          value={attendance}
          disabled={!canEdit}
          onChange={(e) => setAttendance(e.target.value)}
        />
      </div>

      <div className="space-y-4 border-t border-border-subtle/40 pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-harley-orange">Phase 2 — Budget & Feasibility</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Preliminary total budget ($)" type="number" min={0} step={0.01} value={planned} disabled={!canEdit} onChange={(e) => setPlanned(e.target.value)} />
          <Input label="Projected revenue or sponsorship target ($)" type="number" min={0} step={0.01} value={sponsorship} disabled={!canEdit} onChange={(e) => setSponsorship(e.target.value)} />
          {MUSEUM_EXPENSE_CATEGORIES.map((category) => (
            <Input
              key={category.key}
              label={`${category.label} ($)`}
              type="number"
              min={0}
              step={0.01}
              value={expenses[category.key]}
              disabled={!canEdit}
              onChange={(e) => setExpense(category.key, e.target.value)}
            />
          ))}
        </div>
      </div>

      {canEdit ? (
        <Button type="button" disabled={saving} onClick={() => void save()}>
          {saving ? "Saving…" : "Save event record"}
        </Button>
      ) : null}
    </Card>
  );
}
