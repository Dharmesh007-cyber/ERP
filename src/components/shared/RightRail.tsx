import type { ReactNode } from "react";

interface RightRailProps {
  title?: string;
  children: ReactNode;
}

export function RightRail({ title, children }: RightRailProps) {
  return (
    <aside className="space-y-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
      {title ? <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">{title}</h3> : null}
      {children}
    </aside>
  );
}


