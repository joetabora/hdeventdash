"use client";

import { useState } from "react";
import type { Event } from "@/types/database";
import { apiPatchEvent } from "@/lib/events-api-client";
import { formatUsd } from "@/lib/format-currency";
import { showError } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";

function money(value: number | null | undefined): string {
  if (value == null || Number.isNaN(Number(value))) return "";
  return String(value);
}

export function PostEventEvaluation({
  event,
  canEdit,
  onEvent,
}: {
  event: Event;
  canEdit: boolean;
  onEvent: (event: Event) => void;
}) {
  const [projected, setProjected] = useState(event.projected_attendance?.toString() ?? "");
  const [actual, setActual] = useState(event.attendance?.toString() ?? "");
  const [planned, setPlanned] = useState(money(event.planned_budget));
  const [spent, setSpent] = useState(money(event.actual_budget));
  const [sponsorship, setSponsorship] = useState(event.eval_sponsorship ?? "");
  const [feedback, setFeedback] = useState(event.eval_guest_feedback ?? "");
  const [lessons, setLessons] = useState(event.eval_lessons ?? "");
  const [saving, setSaving] = useState(false);

  const projectedN = projected ? Number(projected) : null;
  const actualN = actual ? Number(actual) : null;
  const plannedN = planned ? Number(planned) : null;
  const spentN = spent ? Number(spent) : null;
  const attendanceGap =
    projectedN != null && actualN != null ? actualN - projectedN : null;
  const budgetGap = plannedN != null && spentN != null ? spentN - plannedN : null;

  async function save() {
    setSaving(true);
    try {
      const next = await apiPatchEvent(event.id, {
        projected_attendance: projectedN,
        attendance: actualN,
        planned_budget: plannedN,
        actual_budget: spentN,
        eval_sponsorship: sponsorship.trim() || null,
        eval_guest_feedback: feedback.trim() || null,
        eval_lessons: lessons.trim() || null,
      });
      onEvent(next);
    } catch (error) {
      showError(error instanceof Error ? error.message : "Could not save the evaluation.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card padding="md" className="border-border-subtle bg-surface-overlay/85">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-museum-brass">
        Continuous improvement
      </p>
      <h2 className="mt-1 font-display-heading text-xl font-semibold text-harley-text">
        Post-event evaluation
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-harley-text-muted">
        Close the loop with attendance, spend, sponsorship, guest feedback, and what to change next time.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Variance
          label="Attendance vs projection"
          value={
            attendanceGap == null
              ? "Add both numbers"
              : `${attendanceGap > 0 ? "+" : ""}${attendanceGap.toLocaleString()} guests`
          }
        />
        <Variance
          label="Actual vs budget"
          value={budgetGap == null ? "Add both numbers" : formatUsd(budgetGap)}
          hint={budgetGap != null && budgetGap > 0 ? "Over budget" : budgetGap != null ? "Within or under budget" : undefined}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Input
          label="Projected attendance"
          type="number"
          value={projected}
          onChange={(e) => setProjected(e.target.value)}
          disabled={!canEdit}
        />
        <Input
          label="Actual attendance"
          type="number"
          value={actual}
          onChange={(e) => setActual(e.target.value)}
          disabled={!canEdit}
        />
        <Input
          label="Planned budget"
          type="number"
          value={planned}
          onChange={(e) => setPlanned(e.target.value)}
          disabled={!canEdit}
        />
        <Input
          label="Actual spend"
          type="number"
          value={spent}
          onChange={(e) => setSpent(e.target.value)}
          disabled={!canEdit}
        />
      </div>

      <div className="mt-4 space-y-4">
        <Textarea
          label="Sponsorship performance"
          value={sponsorship}
          onChange={(e) => setSponsorship(e.target.value)}
          rows={3}
          disabled={!canEdit}
          placeholder="What the partners delivered, and whether to renew."
        />
        <Textarea
          label="Guest feedback summary"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          rows={3}
          disabled={!canEdit}
          placeholder="What guests said on site, in surveys, or to the floor team."
        />
        <Textarea
          label="Lessons learned / recommendations"
          value={lessons}
          onChange={(e) => setLessons(e.target.value)}
          rows={4}
          disabled={!canEdit}
          placeholder="What to repeat, what to change, and who owns the next step."
        />
      </div>

      {canEdit ? (
        <Button type="button" className="mt-4" disabled={saving} onClick={() => void save()}>
          {saving ? "Saving…" : "Save evaluation"}
        </Button>
      ) : null}
    </Card>
  );
}

function Variance({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface-base/50 px-3 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-harley-text-muted">
        {label}
      </p>
      <p className="mt-1 font-display-heading text-lg font-semibold text-harley-text">{value}</p>
      {hint ? <p className="mt-1 text-xs text-harley-text-muted">{hint}</p> : null}
    </div>
  );
}
