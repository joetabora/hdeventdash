"use client";

import type { Dispatch, SetStateAction, ReactNode } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import {
  Event,
  EVENT_STATUSES,
  EventStatus,
} from "@/types/database";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DaysUntilEvent } from "@/components/events/days-until";
import { DuplicateEventButton } from "@/components/events/duplicate-event-button";
import { formatUsd } from "@/lib/format-currency";
import { trackLabel, trackOf } from "@/lib/museum";
import { phaseById, resolvePhase } from "@/lib/event-lifecycle";
import { WeeklyStatusMark } from "@/components/events/weekly-status-mark";
import { formatEngagementGoalLine } from "@/lib/playbook-marketing";
import {
  ArrowLeft,
  Edit,
  FileText,
  Trash2,
  Download,
  Loader2,
  Zap,
  ZapOff,
  ExternalLink,
  CalendarDays,
  MapPin,
  User,
  AlertCircle,
  AlertTriangle,
  ClipboardList,
  ChevronDown,
  Wallet,
  Gift,
  Ticket,
  Target,
  StickyNote,
} from "lucide-react";

export type EventDetailHeaderLiveProps = {
  mode: "live";
  event: Event;
  canManageEvents: boolean;
  onExitLiveMode: () => void;
  onMarkLiveEvent: () => void | Promise<void>;
};

/** Monthly cap + peer planned totals for the event’s date month (managers). */
export type EventBudgetMonthSummary = {
  yearMonth: string;
  cap: number;
  /** Sum of all venue cap rows for this month (Budget page). */
  monthTotalCap: number;
  /** Event has a venue key but no monthly_budgets row for that key. */
  hasVenueCapMismatch: boolean;
  othersPlanned: number;
  locationLabel: string;
  thisEventPlanned: number;
  checklistLineSpend: number;
  /** Food / vendor / activity / engagement line items from new-event playbook. */
  playbookFrameworkSpend: number;
  vendorFeeTotal: number;
  thisEventCommitted: number;
  totalCommittedInMonth: number;
  /** null when no monthly cap (cap === 0). */
  remaining: number | null;
};

export type EventDetailHeaderStandardProps = {
  mode: "standard";
  event: Event;
  canManageEvents: boolean;
  isAdmin: boolean;
  atRisk: boolean;
  /** Full database checklist (e.g. week/day-of); separate from playbook planning. */
  allChecklistComplete: boolean;
  allPlaybookPlanningComplete: boolean;
  planningCompleted: number;
  planningTotal: number;
  planningPercentage: number;
  checklistCompleted: number;
  checklistTotal: number;
  showStatusPills: boolean;
  setShowStatusPills: Dispatch<SetStateAction<boolean>>;
  onDownloadBundle: () => void | Promise<void>;
  downloadingBundle?: boolean;
  onOpenEdit: () => void;
  onDelete: () => void | Promise<void>;
  onStatusChange: (s: EventStatus) => void | Promise<void>;
  budgetSummaryForEventMonth?: EventBudgetMonthSummary | null;
  /** Sticky playbook phase tabs (desktop event detail). */
  playbookPhaseNav?: ReactNode;
  /** Opens / scrolls inline planning notes (standard header only). */
  onOpenPlanningNotes?: () => void;
  partnerLabels?: string[];
};

export type EventDetailHeaderProps =
  | EventDetailHeaderLiveProps
  | EventDetailHeaderStandardProps;

export function EventDetailHeader(props: EventDetailHeaderProps) {
  if (props.mode === "live") {
    const {
      event,
      canManageEvents,
      onExitLiveMode,
      onMarkLiveEvent,
    } = props;
    return (
      <>
        <div className="-mx-1 flex flex-col gap-3 border-b border-border-subtle/60 bg-surface-base/93 px-1 py-3 backdrop-blur-md sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:py-4 sticky top-0 z-10">
          <Link
            href="/dashboard"
            className={`${buttonStyles.secondary("md")} justify-center min-h-12 sm:min-h-11 w-full sm:w-auto order-2 sm:order-1`}
          >
            <ArrowLeft className="w-5 h-5" />
            Dashboard
          </Link>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto order-1 sm:order-2">
            {canManageEvents &&
              event.status !== "live_event" &&
              event.status !== "completed" && (
                <Button
                  size="lg"
                  className="w-full sm:w-auto min-h-12 text-base"
                  onClick={() => void onMarkLiveEvent()}
                >
                  <Zap className="w-5 h-5" />
                  Mark as Live Event
                </Button>
              )}
            <Button
              variant="secondary"
              size="lg"
              className="w-full sm:w-auto min-h-12 text-base"
              onClick={() => void onExitLiveMode()}
            >
              <ZapOff className="w-5 h-5" />
              Exit Live Mode
            </Button>
          </div>
        </div>

        <div className="text-center space-y-3 sm:space-y-4 px-1">
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="w-3.5 h-3.5 rounded-full bg-harley-success animate-pulse" />
            <Badge variant="success" className="text-xs sm:text-sm px-3 py-1">
              LIVE MODE
            </Badge>
            <StatusBadge status={event.status} />
            <Badge variant="muted">{phaseById(resolvePhase(event)).short}</Badge>
            <WeeklyStatusMark status={event.weekly_status} />
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-harley-text leading-tight px-1">
            {event.name}
          </h1>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-6 text-harley-text-muted">
            <span className="inline-flex items-center gap-2 text-base sm:text-lg">
              <CalendarDays className="w-5 h-5 shrink-0" />
              {format(parseISO(event.date), "EEEE, MMMM d")}
            </span>
            <DaysUntilEvent date={event.date} size="lg" />
          </div>
          {event.location && (
            <p className="inline-flex items-center justify-center gap-2 text-base text-harley-text-muted">
              <MapPin className="w-5 h-5 shrink-0 text-harley-orange" />
              {event.location}
            </p>
          )}
        </div>
      </>
    );
  }

  const {
    event,
    canManageEvents,
    isAdmin,
    atRisk,
    allPlaybookPlanningComplete,
    planningCompleted,
    planningTotal,
    planningPercentage,
    checklistCompleted,
    checklistTotal,
    showStatusPills,
    setShowStatusPills,
    onDownloadBundle,
    downloadingBundle = false,
    onOpenEdit,
    onDelete,
    onStatusChange,
    budgetSummaryForEventMonth = null,
    playbookPhaseNav,
    onOpenPlanningNotes,
  } = props;

  const engagementLine = formatEngagementGoalLine(event);

  return (
    <>
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-sm text-harley-text-muted hover:text-harley-orange mb-4 md:mb-5 transition-colors py-1"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>

      <div className="sticky top-14 z-10 -mx-2 bg-surface-base/82 px-2 pb-3 pt-1 backdrop-blur-xl md:top-14 md:pb-4 lg:top-14">
        <Card padding="none">
          <div className="px-4 py-3 md:px-5 md:py-4">
            <div className="flex items-start justify-between gap-3 mb-2 md:mb-0">
              <div className="flex flex-col gap-2 min-w-0 md:flex-row md:items-center md:gap-3 md:flex-wrap">
                <h1 className="text-lg md:text-xl font-bold text-harley-text leading-tight">
                  {event.name}
                </h1>
                <div className="flex items-center gap-2 flex-wrap">
                  <StatusBadge status={event.status} />
                  <Badge variant="muted">{phaseById(resolvePhase(event)).label}</Badge>
                  <WeeklyStatusMark status={event.weekly_status} />
                  {atRisk && <Badge variant="danger">At Risk</Badge>}
                  {allPlaybookPlanningComplete &&
                    event.status !== "ready_for_execution" &&
                    event.status !== "live_event" &&
                    event.status !== "completed" && (
                      <Badge variant="orange">Ready</Badge>
                    )}
                  {event.is_live_mode && <Badge variant="success">LIVE</Badge>}
                </div>
              </div>

              <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void onDownloadBundle()}
                  disabled={downloadingBundle}
                  className="!px-2.5 md:!px-3"
                  title="Download event report PDF and all uploaded files"
                >
                  {downloadingBundle ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span className="hidden md:inline">
                    {downloadingBundle ? "Preparing…" : "Download"}
                  </span>
                </Button>
                {onOpenPlanningNotes ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={onOpenPlanningNotes}
                    className="!px-2.5 md:!px-3"
                    title="Planning notes — scroll here"
                  >
                    <StickyNote className="w-4 h-4" />
                    <span className="hidden md:inline">Notes</span>
                  </Button>
                ) : (
                  <Link
                    href={`/events/${event.id}/notes`}
                    className={`${buttonStyles.secondary("sm")} !px-2.5 md:!px-3`}
                  >
                    <StickyNote className="w-4 h-4" />
                    <span className="hidden md:inline">Notes</span>
                  </Link>
                )}
                <Link
                  href={`/events/${event.id}/report`}
                  className={`${buttonStyles.secondary("sm")} !px-2.5 md:!px-3`}
                  title="Executive printable event report"
                >
                  <FileText className="w-4 h-4" />
                  <span className="hidden md:inline">Print Report</span>
                </Link>
                {canManageEvents && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={onOpenEdit}
                    className="!px-2.5 md:!px-3"
                  >
                    <Edit className="w-4 h-4" />
                    <span className="hidden md:inline">Edit</span>
                  </Button>
                )}
                {canManageEvents && (
                  <DuplicateEventButton
                    eventId={event.id}
                    sourceName={event.name}
                    sourceDate={event.date}
                  />
                )}
                {isAdmin && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => void onDelete()}
                    className="!px-2.5 md:!px-3"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 md:gap-4 gap-y-1 text-xs md:text-sm text-harley-text-muted mt-1">
              <DaysUntilEvent date={event.date} size="sm" />
              <span className="flex items-center gap-1" title="Playbook planning checkpoints">
                <ClipboardList className="w-3.5 h-3.5" />
                Planning {planningCompleted}/{planningTotal}
                <span className="text-harley-text-muted/70">
                  · Checklist {checklistCompleted}/{checklistTotal}
                </span>
              </span>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-border-subtle bg-surface-base/50 px-3 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-harley-orange">Track</p>
                <p className="mt-0.5 text-sm text-harley-text">{trackLabel(trackOf(event))}</p>
              </div>
              <div className="rounded-lg border border-border-subtle bg-surface-base/50 px-3 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-harley-orange">Venue</p>
                <p className="mt-0.5 text-sm text-harley-text">{event.location?.trim() || "Unassigned"}</p>
              </div>
              <div className="rounded-lg border border-border-subtle bg-surface-base/50 px-3 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-harley-orange">Readiness</p>
                <p className="mt-0.5 text-sm text-harley-text">
                  {planningPercentage}% planning · {formatUsd(Number(event.planned_budget) || 0)} planned
                </p>
              </div>
              <div className="rounded-lg border border-border-subtle bg-surface-base/50 px-3 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-harley-orange">Partners</p>
                <p className="mt-0.5 text-sm text-harley-text">
                  {props.partnerLabels && props.partnerLabels.length > 0
                    ? props.partnerLabels.join(", ")
                    : "None linked"}
                </p>
              </div>
            </div>
          </div>

          <div className="px-4 pb-3 md:px-5">
            <p className="text-[10px] uppercase tracking-wide text-harley-text-muted mb-1.5">
              Playbook planning
            </p>
            <div className="flex items-center gap-3 md:gap-4">
              <div className="flex-1 h-2.5 md:h-2 bg-harley-gray rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${
                    planningPercentage === 100
                      ? "bg-gradient-to-r from-harley-orange to-harley-orange-light"
                      : "bg-gradient-to-r from-harley-orange-dark to-harley-orange"
                  }`}
                  style={{ width: `${planningPercentage}%` }}
                  role="progressbar"
                  aria-valuenow={planningCompleted}
                  aria-valuemin={0}
                  aria-valuemax={planningTotal}
                  aria-label="Playbook planning progress"
                />
              </div>
              <span className="text-xs font-bold shrink-0 text-harley-orange">
                {planningPercentage}%
              </span>
            </div>
          </div>
          {playbookPhaseNav ? (
            <div className="px-4 pb-3 md:px-5 pt-1 border-t border-border-subtle/40">
              {playbookPhaseNav}
            </div>
          ) : null}
        </Card>
      </div>

      <div className="space-y-3 md:space-y-4 mb-8 md:mb-10">
        {atRisk && (
          <div className="p-3.5 md:p-4 rounded-xl bg-harley-danger/8 border border-harley-danger/25 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-harley-danger shrink-0" />
            <div>
              <span className="text-sm font-semibold text-harley-danger">
                At Risk —{" "}
              </span>
              <span className="text-sm text-harley-danger/80">
                Event is within 5 days and playbook planning is not complete
                yet.
              </span>
            </div>
          </div>
        )}

        {allPlaybookPlanningComplete &&
          event.status !== "ready_for_execution" &&
          event.status !== "live_event" &&
          event.status !== "completed" && (
            <div className="p-3.5 md:p-4 rounded-xl bg-harley-orange/8 border border-harley-orange/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-harley-orange shrink-0" />
                <span className="text-sm text-harley-orange">
                  Playbook planning checkpoints are complete. Update status to
                  &quot;Ready for Execution&quot;?
                </span>
              </div>
              {canManageEvents && (
                <Button
                  size="sm"
                  onClick={() => void onStatusChange("ready_for_execution")}
                  className="w-full sm:w-auto"
                >
                  Update Status
                </Button>
              )}
            </div>
          )}

        <Card className="!p-3.5 md:!p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-5 gap-y-2.5 text-sm text-harley-text-muted">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {format(parseISO(event.date), "MMM d, yyyy")}
                </span>
              </span>
              {event.location && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span className="truncate">{event.location}</span>
                </span>
              )}
              {event.owner && (
                <span className="flex items-center gap-1.5">
                  <User className="w-4 h-4 shrink-0" />
                  <span className="truncate">{event.owner}</span>
                </span>
              )}
              {event.onedrive_link && (
                <a
                  href={event.onedrive_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-harley-orange hover:text-harley-orange-light transition-colors"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  OneDrive
                </a>
              )}
            </div>
          </div>
          {event.description && (
            <p className="mt-3 pt-3 border-t border-border-subtle/50 text-sm text-harley-text-muted leading-relaxed">
              {event.description}
            </p>
          )}
          {event.event_goals && (
            <div className="mt-3 pt-3 border-t border-border-subtle/50">
              <p className="text-[11px] uppercase tracking-wide text-harley-text-muted font-semibold mb-1.5">
                Purpose &amp; Goals
              </p>
              <p className="text-sm text-harley-text leading-relaxed whitespace-pre-line">
                {event.event_goals}
              </p>
            </div>
          )}
          {engagementLine ? (
            <div className="mt-3 pt-3 border-t border-border-subtle/50">
              <p className="text-[11px] uppercase tracking-wide text-harley-text-muted font-semibold mb-1.5">
                Engagement goal
              </p>
              <p className="text-sm text-harley-orange font-medium inline-flex items-center gap-1.5">
                <Target className="w-4 h-4 shrink-0" />
                {engagementLine}
              </p>
            </div>
          ) : null}
          {event.core_activities && (
            <div className="mt-3 pt-3 border-t border-border-subtle/50">
              <p className="text-[11px] uppercase tracking-wide text-harley-text-muted font-semibold mb-1.5">
                Core Activities
              </p>
              <p className="text-sm text-harley-text leading-relaxed whitespace-pre-line">
                {event.core_activities}
              </p>
            </div>
          )}
          {(event.giveaway_description || event.rsvp_incentive) && (
            <div className="mt-3 pt-3 border-t border-border-subtle/50 space-y-2.5">
              <p className="text-[11px] uppercase tracking-wide text-harley-text-muted font-semibold">
                Promotions
              </p>
              {event.giveaway_description && (
                <div className="flex items-start gap-2 text-sm">
                  <Gift className="w-4 h-4 text-harley-orange shrink-0 mt-0.5" />
                  <div>
                    <p className="text-harley-text leading-relaxed">{event.giveaway_description}</p>
                    {event.giveaway_link && (
                      <a
                        href={event.giveaway_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-harley-orange hover:text-harley-orange-light text-xs inline-flex items-center gap-1 mt-0.5"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Giveaway link
                      </a>
                    )}
                  </div>
                </div>
              )}
              {event.rsvp_incentive && (
                <div className="flex items-start gap-2 text-sm">
                  <Ticket className="w-4 h-4 text-harley-orange shrink-0 mt-0.5" />
                  <div>
                    <p className="text-harley-text leading-relaxed">{event.rsvp_incentive}</p>
                    {event.rsvp_link && (
                      <a
                        href={event.rsvp_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-harley-orange hover:text-harley-orange-light text-xs inline-flex items-center gap-1 mt-0.5"
                      >
                        <ExternalLink className="w-3 h-3" />
                        RSVP link
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
          {canManageEvents && budgetSummaryForEventMonth && (
            <div className="mt-3 pt-3 border-t border-border-subtle/50">
              {budgetSummaryForEventMonth.cap > 0 &&
              budgetSummaryForEventMonth.remaining !== null ? (
                <div className="rounded-xl border border-harley-orange/35 bg-gradient-to-br from-harley-orange/10 to-harley-black/40 p-4 md:p-5 shadow-sm shadow-black/20">
                  <div className="flex items-center gap-2 text-harley-orange mb-3">
                    <Wallet className="w-5 h-5 shrink-0" />
                    <span className="text-xs font-semibold uppercase tracking-[0.14em]">
                      Monthly budget
                    </span>
                  </div>
                  <p className="text-sm text-harley-text-muted">
                    {format(
                      parseISO(
                        `${budgetSummaryForEventMonth.yearMonth}-01`
                      ),
                      "MMMM yyyy"
                    )}
                    {budgetSummaryForEventMonth.locationLabel
                      ? ` · ${budgetSummaryForEventMonth.locationLabel}`
                      : " · All locations combined"}
                  </p>
                  <p
                    className={`mt-2 text-3xl md:text-4xl font-bold tabular-nums tracking-tight ${
                      budgetSummaryForEventMonth.remaining < 0
                        ? "text-harley-danger"
                        : budgetSummaryForEventMonth.cap > 0 &&
                            budgetSummaryForEventMonth.remaining <=
                              budgetSummaryForEventMonth.cap * 0.15
                          ? "text-harley-warning"
                          : "text-harley-success"
                    }`}
                  >
                    {formatUsd(budgetSummaryForEventMonth.remaining)}
                  </p>
                  <p className="text-sm text-harley-text-muted mt-1">
                    {budgetSummaryForEventMonth.remaining < 0
                      ? "over monthly cap"
                      : "remaining this month"}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm border-t border-border-subtle/40 pt-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-harley-text-muted">
                        Monthly cap
                      </p>
                      <p className="font-semibold text-harley-text tabular-nums mt-0.5">
                        {formatUsd(budgetSummaryForEventMonth.cap)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-harley-text-muted">
                        Committed
                      </p>
                      <p className="font-semibold text-harley-text tabular-nums mt-0.5">
                        {formatUsd(
                          budgetSummaryForEventMonth.totalCommittedInMonth
                        )}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-harley-text-muted/90 mt-3 leading-relaxed">
                    This event:{" "}
                    {formatUsd(budgetSummaryForEventMonth.thisEventPlanned)}{" "}
                    planned
                    {budgetSummaryForEventMonth.checklistLineSpend > 0 && (
                      <> + {formatUsd(budgetSummaryForEventMonth.checklistLineSpend)} checklist</>
                    )}
                    {budgetSummaryForEventMonth.playbookFrameworkSpend > 0 && (
                      <>
                        {" "}
                        + {formatUsd(budgetSummaryForEventMonth.playbookFrameworkSpend)}{" "}
                        playbook activities
                      </>
                    )}
                    {budgetSummaryForEventMonth.vendorFeeTotal > 0 && (
                      <> + {formatUsd(budgetSummaryForEventMonth.vendorFeeTotal)} vendor fees</>
                    )}
                    {" "}· Other events:{" "}
                    {formatUsd(budgetSummaryForEventMonth.othersPlanned)}
                  </p>
                  <p className="text-[11px] text-harley-text-muted/70 mt-2 leading-relaxed">
                    Set planned budget in{" "}
                    <span className="text-harley-text-muted">Edit event</span>;
                    add line-item costs in checklist details (pencil); playbook
                    food/vendor/activity lines from the event wizard; vendor agreed
                    fees also count. Updates here are live.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-border-subtle/50 bg-harley-gray-light/5 p-4 text-sm">
                  <div className="flex items-center gap-2 text-harley-text-muted mb-2">
                    <Wallet className="w-4 h-4 text-harley-orange shrink-0" />
                    <span className="font-medium text-harley-text">
                      Monthly budget
                    </span>
                  </div>
                  {budgetSummaryForEventMonth.hasVenueCapMismatch ? (
                    <p className="text-xs text-harley-text-muted/90 leading-relaxed">
                      {format(
                        parseISO(
                          `${budgetSummaryForEventMonth.yearMonth}-01`
                        ),
                        "MMMM yyyy"
                      )}{" "}
                      has venue budgets totaling{" "}
                      {formatUsd(budgetSummaryForEventMonth.monthTotalCap)}, but
                      no row for this event&apos;s location
                      {budgetSummaryForEventMonth.locationLabel
                        ? ` (“${budgetSummaryForEventMonth.locationLabel}”)`
                        : ""}
                      . Add a matching cap on the{" "}
                      <Link
                        href="/budget"
                        className="text-harley-orange hover:text-harley-orange-light underline-offset-2 hover:underline"
                      >
                        Budget
                      </Link>{" "}
                      page, or align the event location with an existing venue.
                    </p>
                  ) : (
                    <p className="text-xs text-harley-text-muted/90 leading-relaxed">
                      No monthly cap set for{" "}
                      {format(
                        parseISO(
                          `${budgetSummaryForEventMonth.yearMonth}-01`
                        ),
                        "MMMM yyyy"
                      )}
                      {budgetSummaryForEventMonth.locationLabel
                        ? ` at “${budgetSummaryForEventMonth.locationLabel}”`
                        : ""}
                      . Add caps on the{" "}
                      <Link
                        href="/budget"
                        className="text-harley-orange hover:text-harley-orange-light underline-offset-2 hover:underline"
                      >
                        Budget
                      </Link>{" "}
                      page.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </Card>

        {canManageEvents && (
          <div>
            <button
              type="button"
              onClick={() => setShowStatusPills(!showStatusPills)}
              className="md:hidden flex items-center gap-2 text-xs text-harley-text-muted mb-2 py-1"
            >
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${showStatusPills ? "" : "-rotate-90"}`}
              />
              Change Status
            </button>
            <div
              className={`flex flex-wrap gap-1.5 ${showStatusPills ? "" : "hidden md:flex"}`}
            >
              {EVENT_STATUSES.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => void onStatusChange(value)}
                  className={`px-3 py-1.5 md:py-1 rounded-full text-xs font-medium transition-all duration-150 ${
                    event.status === value
                      ? "bg-harley-orange text-white shadow-sm shadow-harley-orange/20"
                      : "bg-harley-gray-light/40 text-harley-text-muted hover:bg-harley-gray-light hover:text-harley-text"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
