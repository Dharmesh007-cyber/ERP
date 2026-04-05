import { CheckCircle2, Clock3, XCircle } from "lucide-react";

import type { QuoteApprovalStep } from "../../types/domain";

interface ApprovalRailProps {
  steps: QuoteApprovalStep[];
}

export function ApprovalRail({ steps }: ApprovalRailProps) {
  const iconFor = (status: QuoteApprovalStep["status"]) => {
    if (status === "Approved") {
      return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
    }
    if (status === "Rejected") {
      return <XCircle className="h-4 w-4 text-rose-600" />;
    }
    return <Clock3 className="h-4 w-4 text-amber-600" />;
  };

  const labelFor = (status: QuoteApprovalStep["status"]) => {
    if (status === "Not Started") {
      return "Not Started";
    }
    return status;
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Approval Rail</h3>
      <ol className="mt-3 space-y-3">
        {steps.map((step) => (
          <li key={step.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-900">{step.step}</p>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-700">
                {iconFor(step.status)}
                {labelFor(step.status)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">Role: {step.role.replace("_", " ")}</p>
            {step.actedAt ? <p className="mt-1 text-xs text-slate-500">Acted At: {step.actedAt}</p> : null}
            {step.note ? <p className="mt-1 text-xs text-rose-600">Note: {step.note}</p> : null}
          </li>
        ))}
      </ol>
    </section>
  );
}


