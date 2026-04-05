import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  primaryAction?: ReactNode;
  secondaryActions?: ReactNode;
  chips?: ReactNode;
}

export function PageHeader({
  title,
  subtitle,
  primaryAction,
  secondaryActions,
  chips,
}: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-lg font-semibold leading-tight text-slate-900 sm:text-xl">{title}</h1>
          {chips ? <div className="flex flex-wrap gap-2">{chips}</div> : null}
        </div>
        {subtitle ? <p className="mt-0.5 text-sm text-slate-600">{subtitle}</p> : null}
      </div>
      {primaryAction || secondaryActions ? (
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {secondaryActions}
          {primaryAction}
        </div>
      ) : null}
    </header>
  );
}
