"use client";

import { useMemo, useState } from "react";
import { FormActions } from "@/components/forms/form-actions";
import { FormErrorAlert } from "@/components/forms/form-error-alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useFormSubmitState } from "@/hooks/use-form-submit-state";
import { LIFECYCLE_PHASES, OWNER_ROLES } from "@/lib/event-lifecycle";
import { MUSEUM_SPACES, trackLabel } from "@/lib/museum";
import {
  emptyMuseumExpenses,
  masterCheckpointPreview,
  museumIntakeCreateBody,
  museumIntakeFieldErrors,
  MUSEUM_EXPENSE_CATEGORIES,
  type MuseumExpenseKey,
  type MuseumIntakeValues,
} from "@/lib/museum-intake";
import type { CreateEventApiBody } from "@/lib/events-api-client";

const TRACKS = ["public", "private"] as const;

function Section({
  step,
  title,
  hint,
  children,
}: {
  step: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <Card padding="lg" className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-harley-orange">
          {step}
        </p>
        <h2 className="mt-1 text-lg font-semibold text-harley-text">{title}</h2>
        {hint ? <p className="mt-1 text-sm leading-relaxed text-harley-text-muted">{hint}</p> : null}
      </div>
      {children}
    </Card>
  );
}

export function MuseumEventIntakeForm({
  onSubmit,
  onCancel,
}: {
  onSubmit: (body: CreateEventApiBody) => Promise<void>;
  onCancel?: () => void;
}) {
  const { pending, error, setError, clearError, run } = useFormSubmitState();
  const [values, setValues] = useState<MuseumIntakeValues>({
    name: "",
    eventTrack: "public",
    location: "",
    date: "",
    timeStart: "",
    timeEnd: "",
    owner: "Events Lead",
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const checkpoints = useMemo(() => masterCheckpointPreview(), []);
  const selectedSpace = MUSEUM_SPACES.find((space) => space.label === values.location);

  function setField<K extends keyof MuseumIntakeValues>(key: K, value: MuseumIntakeValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function setExpense(key: MuseumExpenseKey, value: string) {
    setValues((current) => ({
      ...current,
      expenses: { ...current.expenses, [key]: value },
    }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    clearError();
    const nextErrors = museumIntakeFieldErrors(values);
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setError("Complete the required concept and budget fields before creating the event.");
      return;
    }
    await run(async () => {
      await onSubmit(museumIntakeCreateBody(values));
    });
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-harley-orange">
          Harley-Davidson Museum
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-harley-text">New event</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-harley-text-muted">
          This is the first step of the Museum playbook. Concept and strategy are required now. The event opens in Phase 1 with a Green weekly status and the master timeline already in place.
        </p>
      </div>

      <Section step="Basics" title="Event information">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input
              label="Event title"
              value={values.name}
              onChange={(event) => setField("name", event.target.value)}
              error={fieldErrors.name}
              required
            />
          </div>
          <div className="sm:col-span-2">
            <p className="mb-1.5 text-sm text-harley-text-muted">Track</p>
            <div className="grid grid-cols-2 gap-2">
              {TRACKS.map((track) => {
                const selected = values.eventTrack === track;
                return (
                  <Button
                    key={track}
                    type="button"
                    variant={selected ? "primary" : "secondary"}
                    onClick={() => setField("eventTrack", track)}
                    aria-pressed={selected}
                  >
                    {trackLabel(track)}
                  </Button>
                );
              })}
            </div>
          </div>
          <div className="sm:col-span-2">
            <Select
              label="Venue / space"
              value={values.location}
              onChange={(event) => setField("location", event.target.value)}
              error={fieldErrors.location}
              required
              options={[
                { value: "", label: "Select a museum space" },
                ...MUSEUM_SPACES.map((space) => ({
                  value: space.label,
                  label: space.label,
                })),
              ]}
            />
            {selectedSpace ? (
              <p className="mt-1.5 text-xs text-harley-text-muted">{selectedSpace.note}</p>
            ) : null}
          </div>
          <Input
            label="Date"
            type="date"
            value={values.date}
            onChange={(event) => setField("date", event.target.value)}
            error={fieldErrors.date}
            required
          />
          <Select
            label="Owner"
            value={values.owner}
            onChange={(event) => setField("owner", event.target.value)}
            error={fieldErrors.owner}
            options={OWNER_ROLES.map((role) => ({ value: role, label: role }))}
          />
          <Input
            label="Start time"
            type="time"
            value={values.timeStart}
            onChange={(event) => setField("timeStart", event.target.value)}
            error={fieldErrors.timeStart}
            required
          />
          <Input
            label="End time"
            type="time"
            value={values.timeEnd}
            onChange={(event) => setField("timeEnd", event.target.value)}
            error={fieldErrors.timeEnd}
            required
          />
        </div>
      </Section>

      <Section
        step="Phase 1 — required"
        title="Concept & Strategy"
        hint="These answers are the concept record. The event stays in this phase until concept approval."
      >
        <Textarea
          label="Event concept / theme"
          value={values.conceptTheme}
          onChange={(event) => setField("conceptTheme", event.target.value)}
          error={fieldErrors.conceptTheme}
          required
        />
        <Textarea
          label="Target audience"
          value={values.targetAudience}
          onChange={(event) => setField("targetAudience", event.target.value)}
          error={fieldErrors.targetAudience}
          required
        />
        <Textarea
          label="Intended guest experience"
          value={values.intendedExperience}
          onChange={(event) => setField("intendedExperience", event.target.value)}
          error={fieldErrors.intendedExperience}
          required
        />
        <Textarea
          label="Primary objectives"
          value={values.primaryObjectives}
          onChange={(event) => setField("primaryObjectives", event.target.value)}
          error={fieldErrors.primaryObjectives}
          placeholder="What success looks like"
          required
        />
        <Textarea
          label="How this supports Museum goals"
          value={values.museumGoalAlignment}
          onChange={(event) => setField("museumGoalAlignment", event.target.value)}
          error={fieldErrors.museumGoalAlignment}
          required
        />
        <Input
          label="Preliminary estimated attendance"
          type="number"
          min={0}
          step={1}
          value={values.projectedAttendance}
          onChange={(event) => setField("projectedAttendance", event.target.value)}
          error={fieldErrors.projectedAttendance}
          required
        />
      </Section>

      <Section
        step="Phase 2 — initial"
        title="Budget & Feasibility"
        hint="A first pass at cost, revenue, and contingency. Category amounts can be refined after budget approval."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Preliminary total budget ($)"
            type="number"
            min={0}
            step={0.01}
            value={values.plannedBudget}
            onChange={(event) => setField("plannedBudget", event.target.value)}
            error={fieldErrors.plannedBudget}
            required
          />
          <Input
            label="Projected revenue or sponsorship target ($)"
            type="number"
            min={0}
            step={0.01}
            value={values.sponsorshipTarget}
            onChange={(event) => setField("sponsorshipTarget", event.target.value)}
            error={fieldErrors.sponsorshipTarget}
          />
          {MUSEUM_EXPENSE_CATEGORIES.map((category) => (
            <Input
              key={category.key}
              label={`${category.label} ($)`}
              type="number"
              min={0}
              step={0.01}
              value={values.expenses[category.key]}
              onChange={(event) => setExpense(category.key, event.target.value)}
              error={fieldErrors[category.key]}
            />
          ))}
        </div>
      </Section>

      <Section
        step="Master timeline"
        title="Milestones created with this event"
        hint="Each checkpoint is created as Not started, with a placeholder owner. Weekly status starts at Green."
      >
        <div className="space-y-4">
          {LIFECYCLE_PHASES.map((phase) => {
            const rows = checkpoints.filter((item) => item.phase === phase.id);
            if (rows.length === 0) return null;
            return (
              <div key={phase.id}>
                <p className="text-sm font-medium text-harley-text">{phase.label}</p>
                <ul className="mt-2 divide-y divide-border-subtle/40">
                  {rows.map((item) => (
                    <li
                      key={item.label}
                      className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2 text-sm"
                    >
                      <span className="text-harley-text">{item.label}</span>
                      <span className="text-harley-text-muted">
                        {item.timing} · {item.ownerRole} · Not started
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </Section>

      <FormErrorAlert message={error} />
      <FormActions
        pending={pending}
        submitLabel="Create event in Phase 1"
        onCancel={onCancel}
      />
    </form>
  );
}
