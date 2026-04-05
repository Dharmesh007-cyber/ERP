import { TrendingDown, TrendingUp } from "lucide-react";

import { cn } from "../../lib/utils";
import type { DashboardMetric } from "../../types/domain";

interface KpiCardProps {
  metric: DashboardMetric;
  onClick?: () => void;
  className?: string;
}

export function KpiCard({ metric, onClick, className }: KpiCardProps) {
  const trendStyles =
    metric.trend === "up"
      ? "text-emerald-700 bg-emerald-50 border-emerald-100"
      : metric.trend === "down"
        ? "text-rose-700 bg-rose-50 border-rose-100"
        : "text-slate-700 bg-slate-100 border-slate-200";

  const content = (
    <>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{metric.label}</p>
      <p className="mt-1 text-lg font-semibold leading-tight text-slate-900 sm:text-xl">{metric.value}</p>
      <div
        className={cn(
          "mt-1.5 inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[11px] font-medium",
          trendStyles,
        )}
      >
        {metric.trend === "flat" ? (
          <span>Stable</span>
        ) : metric.trend === "up" ? (
          <TrendingUp className="h-3 w-3" />
        ) : (
          <TrendingDown className="h-3 w-3" />
        )}
        <span>{metric.delta}</span>
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-left shadow-panel transition hover:border-slate-300 hover:bg-slate-50",
          className,
        )}
      >
        {content}
      </button>
    );
  }

  return (
    <article className={cn("rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel", className)}>
      {content}
    </article>
  );
}

