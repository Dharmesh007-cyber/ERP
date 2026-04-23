import type { ReactNode } from "react";

import { cn } from "../../lib/utils";

export function DemoFormPage({
  children,
  rightRail,
}: {
  children: ReactNode;
  rightRail?: ReactNode;
}) {
  return (
    <div className={cn("grid gap-4", rightRail ? "xl:grid-cols-[2fr_1fr]" : "")}>
      <section className="space-y-4">{children}</section>
      {rightRail ? <aside className="space-y-4">{rightRail}</aside> : null}
    </div>
  );
}

export function DemoFormSection({
  title,
  description,
  children,
  tone = "default",
}: {
  title: string;
  description?: string;
  children: ReactNode;
  tone?: "default" | "recommended";
}) {
  return (
    <section
      className={cn(
        "rounded-xl border bg-white p-4 shadow-panel",
        tone === "recommended" ? "border-slate-200/70" : "border-slate-200",
      )}
    >
      <div className="mb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">{title}</h3>
        {description ? <p className="mt-1 text-sm text-slate-600">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function DemoFormGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 lg:grid-cols-2">{children}</div>;
}

export function DemoFormHint({ children }: { children: ReactNode }) {
  return <p className="text-xs text-slate-500">{children}</p>;
}

export function DemoAuditStamp({
  createdBy,
  createdAt,
  updatedAt,
  status,
}: {
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  status?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-panel">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Audit</h3>
      <div className="mt-3 grid gap-2 text-sm text-slate-700">
        {status ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Status</span>
            <span className="font-medium text-slate-900">{status}</span>
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-500">Created by</span>
          <span className="font-medium text-slate-900">{createdBy}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-500">Created</span>
          <span className="font-medium text-slate-900">{createdAt}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-500">Last updated</span>
          <span className="font-medium text-slate-900">{updatedAt}</span>
        </div>
      </div>
    </div>
  );
}

export function DemoCompletionMeter({
  label = "Completion",
  completed,
  total,
  helper,
}: {
  label?: string;
  completed: number;
  total: number;
  helper?: string;
}) {
  const safeTotal = Math.max(1, total);
  const pct = Math.round((Math.max(0, Math.min(completed, safeTotal)) / safeTotal) * 100);
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-panel">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">{label}</h3>
        <span className="text-sm font-semibold text-slate-900">{pct}%</span>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-slate-900" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-xs text-slate-500">
        {completed}/{safeTotal} completed{helper ? ` • ${helper}` : ""}
      </p>
    </div>
  );
}

export function DemoAttachments({
  title = "Attachments (demo)",
  items,
  emptyText = "No attachments added yet.",
}: {
  title?: string;
  items: Array<{ name: string; meta?: string }>;
  emptyText?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-panel">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">{title}</h3>
      <div className="mt-3 space-y-2">
        {items.length ? (
          items.map((item) => (
            <div key={item.name} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                {item.meta ? <p className="truncate text-xs text-slate-600">{item.meta}</p> : null}
              </div>
              <span className="text-xs font-medium text-slate-500">Added</span>
            </div>
          ))
        ) : (
          <p className="text-sm text-slate-600">{emptyText}</p>
        )}
      </div>
    </div>
  );
}

