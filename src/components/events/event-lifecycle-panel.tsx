"use client";

import { Fragment, useState } from "react";
import { format, parseISO } from "date-fns";
import { ShieldCheck } from "lucide-react";
import type { ChecklistItem, Event } from "@/types/database";
import { apiPatchChecklistItem, apiPatchEvent } from "@/lib/events-api-client";
import { showError } from "@/lib/toast";
import { cn } from "@/lib/cn";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { WeeklyStatusMark } from "@/components/events/weekly-status-mark";
import {
  LIFECYCLE_MILESTONES,
  LIFECYCLE_PHASES,
  MILESTONE_STATUSES,
  OWNER_ROLES,
  WEEKLY_STATUSES,
  deadlineFor,
  isPhaseMilestone,
  milestoneOwner,
  milestoneStatusOf,
  phaseAdvanceBlock,
  phaseById,
  resolvePhase,
  resolveWeeklyStatus,
  summarizeMilestones,
  weeksOutLabel,
  type LifecyclePhaseId,
  type MilestoneStatus,
  type WeeklyStatus,
} from "@/lib/event-lifecycle";

export function EventLifecyclePanel({
  event,
  checklist,
  canManage,
  onEvent,
  onChecklistInvalidate,
  onOptimisticPatch,
  compact = false,
  focusPhase,
}: {
  event: Event;
  checklist: ChecklistItem[];
  canManage: boolean;
  onEvent: (event: Event) => void;
  onChecklistInvalidate: () => void;
  onOptimisticPatch?: (itemId: string, updates: Partial<ChecklistItem>) => void;
  /** Event-day live mode keeps the signal and hides the full matrix. */
  compact?: boolean;
  /** Limit the matrix to one playbook phase. */
  focusPhase?: LifecyclePhaseId;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const phase = resolvePhase(event);
  const phaseMeta = phaseById(phase);
  const weekly = resolveWeeklyStatus(event);
  const rollup = summarizeMilestones(checklist, event);
  const checkpointLabels = new Set(
    LIFECYCLE_MILESTONES.filter((item) => item.checkpoint).map((item) => item.label)
  );
  const phased = checklist.some(isPhaseMilestone);
  const rows = checklist
    .filter(isPhaseMilestone)
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order);
  const checkpoints = rows.filter(
    (item) => item.is_checkpoint || checkpointLabels.has(item.label)
  );
  const openGates = rows.filter(
    (item) => item.is_approval && milestoneStatusOf(item) !== "complete"
  );
  const matrixRows = focusPhase
    ? rows.filter((item) => item.section === focusPhase)
    : rows;

  async function saveEvent(patch: Record<string, unknown>, key: string) {
    setBusy(key);
    const previous = event;
    onEvent({ ...event, ...patch });
    try {
      const next = await apiPatchEvent(event.id, patch);
      onEvent(next);
    } catch (error) {
      onEvent(previous);
      showError(error instanceof Error ? error.message : "Could not update the event.");
    } finally {
      setBusy(null);
    }
  }

  async function choosePhase(next: LifecyclePhaseId) {
    if (!canManage || next === phase) return;
    const blocked = phaseAdvanceBlock(phase, next, checklist);
    if (blocked) {
      showError(blocked);
      return;
    }
    await saveEvent({ lifecycle_phase: next }, `phase-${next}`);
  }

  async function installTimeline() {
    setBusy("install");
    try {
      const res = await fetch(`/api/events/${event.id}/lifecycle`, { method: "POST" });
      const body = (await res.json()) as { error?: string; event?: Event };
      if (!res.ok) {
        showError(body.error || "Could not install the timeline.");
        return;
      }
      if (body.event) onEvent(body.event);
      onChecklistInvalidate();
    } catch {
      showError("Could not install the timeline.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card padding="md" className="border-border-subtle bg-surface-overlay/85">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-harley-orange">
            Master timeline
          </p>
          <h2 className="mt-1 font-display-heading text-xl font-semibold text-harley-text">
            {phaseMeta.label}
          </h2>
          <p className="mt-1 text-sm text-harley-text-muted">{phaseMeta.window}</p>
        </div>
        <div className="shrink-0">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-harley-text-muted">
            Weekly status
          </p>
          <div className="flex flex-wrap gap-2">
            {WEEKLY_STATUSES.map((option) => {
              const selected = weekly === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={!canManage || busy !== null}
                  onClick={() => void saveEvent({ weekly_status: option.id }, option.id)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-left transition-colors",
                    selected
                      ? "border-harley-text/30 bg-surface-raised text-harley-text"
                      : "border-border-subtle text-harley-text-muted hover:text-harley-text",
                    !canManage && "cursor-default"
                  )}
                >
                  <WeeklyStatusMark status={option.id} />
                  <span className="mt-0.5 block text-[10px] font-medium normal-case tracking-normal text-harley-text-muted">
                    {option.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <dl className="mt-5 grid gap-3 sm:grid-cols-3">
        <Stat label="Weeks out" value={weeksOutLabel(event.date)} />
        <Stat
          label="Next milestone"
          value={rollup.nextLabel ?? "Timeline clear"}
          hint={rollup.nextOwner ?? undefined}
        />
        <Stat
          label="Overall readiness"
          value={`${rollup.percent}%`}
          hint={
            rollup.total > 0
              ? `${rollup.complete} of ${rollup.total} milestones`
              : "No milestones yet"
          }
        />
      </dl>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-base">
        <div
          className="h-full rounded-full bg-harley-orange"
          style={{ width: `${rollup.percent}%` }}
        />
      </div>

      {!compact ? (
      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {LIFECYCLE_PHASES.map((item) => {
          const selected = item.id === phase;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={selected ? "step" : undefined}
              disabled={!canManage || busy !== null}
              onClick={() => void choosePhase(item.id)}
              className={cn(
                "shrink-0 rounded-lg border px-3 py-2 text-left",
                selected
                  ? "border-harley-orange/40 bg-harley-orange/10 text-harley-text"
                  : "border-border-subtle text-harley-text-muted hover:text-harley-text"
              )}
            >
              <span className="block text-[10px] font-semibold uppercase tracking-[0.08em]">
                {item.short}
              </span>
              <span className="mt-0.5 block max-w-[9rem] text-[11px] leading-snug">
                {item.window}
              </span>
            </button>
          );
        })}
      </div>
      ) : null}

      {checkpoints.length > 0 ? (
        <div className="mt-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-harley-text-muted">
            Master checkpoints
          </p>
          <ol className="mt-2 flex gap-2 overflow-x-auto pb-1">
            {checkpoints.map((item) => {
              const done = milestoneStatusOf(item) === "complete";
              return (
                <li
                  key={item.id}
                  className={cn(
                    "shrink-0 rounded-lg border px-3 py-2 text-xs",
                    done
                      ? "border-harley-success/30 bg-harley-success/10 text-harley-text"
                      : "border-border-subtle text-harley-text-muted"
                  )}
                >
                  <span className="block font-semibold text-harley-text">{item.label}</span>
                  <span className="mt-0.5 block">
                    {done ? "Signed" : milestoneStatusOf(item).replace(/_/g, " ")}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}

      <div className="mt-4 rounded-lg border border-border-subtle bg-surface-base/40 px-3 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-harley-text-muted">
          Open approval gates
        </p>
        {openGates.length === 0 ? (
          <p className="mt-1 text-sm text-harley-text">All approval gates are signed off.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm text-harley-text">
            {openGates.map((item) => (
              <li key={item.id}>
                {item.label}
                <span className="text-harley-text-muted"> · {milestoneOwner(item)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!compact && !phased ? (
        <div className="mt-5 rounded-xl border border-dashed border-border-subtle px-4 py-6 text-center">
          <p className="text-sm text-harley-text">This event does not have the phase timeline yet.</p>
          {canManage ? (
            <Button
              type="button"
              className="mt-3"
              disabled={busy === "install"}
              onClick={() => void installTimeline()}
            >
              {busy === "install" ? "Installing…" : "Install timeline"}
            </Button>
          ) : null}
        </div>
      ) : !compact || focusPhase ? (
        <MilestoneMatrix
          event={event}
          rows={matrixRows}
          canManage={canManage}
          onChecklistInvalidate={onChecklistInvalidate}
          onOptimisticPatch={onOptimisticPatch}
        />
      ) : null}
    </Card>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface-base/50 px-3 py-3">
      <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-harley-text-muted">
        {label}
      </dt>
      <dd className="mt-1 font-display-heading text-base font-semibold text-harley-text">
        {value}
      </dd>
      {hint ? <p className="mt-1 text-xs text-harley-text-muted">{hint}</p> : null}
    </div>
  );
}

function MilestoneMatrix({
  event,
  rows,
  canManage,
  onChecklistInvalidate,
  onOptimisticPatch,
}: {
  event: Event;
  rows: ChecklistItem[];
  canManage: boolean;
  onChecklistInvalidate: () => void;
  onOptimisticPatch?: (itemId: string, updates: Partial<ChecklistItem>) => void;
}) {
  const grouped = LIFECYCLE_PHASES.map((phase) => ({
    phase,
    items: rows.filter((item) => item.section === phase.id),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="mt-5 overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-border-subtle text-[10px] font-semibold uppercase tracking-[0.08em] text-harley-text-muted">
            <th className="px-2 py-2">Deliverable</th>
            <th className="px-2 py-2">Owner</th>
            <th className="px-2 py-2">Deadline</th>
            <th className="px-2 py-2">Status</th>
            <th className="px-2 py-2">Notes</th>
          </tr>
        </thead>
        <tbody>
          {grouped.map((group) => (
            <Fragment key={group.phase.id}>
              <tr className="bg-surface-base/40">
                <td colSpan={5} className="px-2 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-harley-orange">
                  {group.phase.label}
                </td>
              </tr>
              {group.items.map((item) => (
                <MilestoneRow
                  key={item.id}
                  event={event}
                  item={item}
                  canManage={canManage}
                  onChecklistInvalidate={onChecklistInvalidate}
                  onOptimisticPatch={onOptimisticPatch}
                />
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MilestoneRow({
  event,
  item,
  canManage,
  onChecklistInvalidate,
  onOptimisticPatch,
}: {
  event: Event;
  item: ChecklistItem;
  canManage: boolean;
  onChecklistInvalidate: () => void;
  onOptimisticPatch?: (itemId: string, updates: Partial<ChecklistItem>) => void;
}) {
  const status = milestoneStatusOf(item);
  const due = deadlineFor(item, event.date);
  let dueLabel = "—";
  if (due) {
    try {
      dueLabel = format(parseISO(due), "MMM d");
    } catch {
      dueLabel = due;
    }
  }

  async function patch(updates: Partial<ChecklistItem>) {
    onOptimisticPatch?.(item.id, updates);
    try {
      await apiPatchChecklistItem(event.id, item.id, updates);
    } catch (error) {
      onChecklistInvalidate();
      showError(error instanceof Error ? error.message : "Could not save the milestone.");
    }
  }

  return (
    <tr className="border-b border-border-subtle/70 align-top">
      <td className="px-2 py-3">
        <p className="font-medium text-harley-text">{item.label}</p>
        {item.is_approval ? (
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-harley-warning">
            <ShieldCheck className="h-3.5 w-3.5" />
            Approval gate
            {item.signed_off_by ? ` · ${item.signed_off_by}` : ""}
          </p>
        ) : null}
      </td>
      <td className="px-2 py-3 text-harley-text-muted">
        <p>{milestoneOwner(item)}</p>
        {canManage ? (
          <label className="mt-2 block text-[11px]">
            <span className="sr-only">Owner role for {item.label}</span>
            <select
              className="w-full rounded-md border border-border-subtle bg-surface-base px-2 py-1 text-xs text-harley-text"
              value={item.owner_role ?? ""}
              onChange={(e) => void patch({ owner_role: e.target.value || null })}
            >
              <option value="">Role</option>
              {OWNER_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </td>
      <td className="whitespace-nowrap px-2 py-3 text-harley-text-muted">{dueLabel}</td>
      <td className="px-2 py-3">
        <select
          aria-label={`Status for ${item.label}`}
          className="w-full rounded-md border border-border-subtle bg-surface-base px-2 py-1.5 text-xs text-harley-text"
          value={status}
          onChange={(e) => {
            const milestone_status = e.target.value as MilestoneStatus;
            void patch({
              milestone_status,
              is_checked: milestone_status === "complete",
            });
          }}
        >
          {MILESTONE_STATUSES.map((option) => (
            <option
              key={option.id}
              value={option.id}
              disabled={Boolean(!canManage && item.is_approval && option.id === "complete")}
            >
              {option.label}
            </option>
          ))}
        </select>
      </td>
      <td className="px-2 py-3">
        <input
          aria-label={`Notes for ${item.label}`}
          defaultValue={item.comment ?? ""}
          key={`${item.id}:${item.comment ?? ""}`}
          onBlur={(e) => {
            const next = e.target.value.trim();
            if (next === (item.comment ?? "")) return;
            void patch({ comment: next || null });
          }}
          className="w-full rounded-md border border-border-subtle bg-surface-base px-2 py-1.5 text-xs text-harley-text"
          placeholder="Note"
        />
      </td>
    </tr>
  );
}

export type { WeeklyStatus };
