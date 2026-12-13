import { resolveWeeklyStatus, type WeeklyStatus } from "@/lib/event-lifecycle";
import { cn } from "@/lib/cn";

const tone: Record<WeeklyStatus, string> = {
  green: "bg-harley-success",
  yellow: "bg-harley-warning",
  red: "bg-harley-danger",
};

export function WeeklyStatusMark({
  status,
  className,
}: {
  status?: string | null;
  className?: string;
}) {
  const resolved = resolveWeeklyStatus({ weekly_status: status });
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-harley-text",
        className
      )}
    >
      <span className={cn("h-2.5 w-2.5 rounded-full", tone[resolved])} aria-hidden />
      {resolved}
    </span>
  );
}
