import type { ReactNode } from "react";

interface SummaryItem {
  label: string;
  value: ReactNode;
}

interface SummaryPanelProps {
  title: string;
  items: SummaryItem[];
}

export function SummaryPanel({ title, items }: SummaryPanelProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">{title}</h3>
      <dl className="mt-2 grid gap-2.5 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.label} className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{item.label}</dt>
            <dd className="mt-1 text-sm text-slate-900">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

