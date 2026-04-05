import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  cta?: ReactNode;
}

export function EmptyState({ title, description, cta }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center">
      <div className="rounded-full bg-white p-3 text-slate-500 shadow-sm">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="max-w-xl text-sm text-slate-600">{description}</p>
      {cta ? <div className="mt-2">{cta}</div> : null}
    </div>
  );
}
