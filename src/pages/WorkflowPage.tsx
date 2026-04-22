import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";

interface WorkflowModule {
  id: string;
  module: string;
  owner: string;
  stage: string;
  nextAction: string;
  route: string;
}

const workflowModules: WorkflowModule[] = [
  {
    id: "wf-enquiry",
    module: "Sales Enquiry",
    owner: "Sales",
    stage: "Qualified",
    nextAction: "Convert enquiry into order context",
    route: "/crm/leads",
  },
  {
    id: "wf-order",
    module: "Order Confirmation",
    owner: "Sales / Finance",
    stage: "Pending Review",
    nextAction: "Complete KYC checklist and approvals",
    route: "/orders",
  },
  {
    id: "wf-proc",
    module: "Vendor Procurement",
    owner: "Procurement",
    stage: "Issued",
    nextAction: "Finalize vendor payment and release for shipment",
    route: "/vendor-po",
  },
  {
    id: "wf-log",
    module: "Logistics + Vessel",
    owner: "Logistics",
    stage: "In Transit",
    nextAction: "Update ETA/ATA and document handoff",
    route: "/vessel-tracker",
  },
  {
    id: "wf-doc",
    module: "Commercial Documents",
    owner: "Documentation",
    stage: "Ready for Approval",
    nextAction: "Approve and distribute CI/BL/PL set",
    route: "/commercial-invoices",
  },
  {
    id: "wf-audit",
    module: "Audit & MIS",
    owner: "Audit",
    stage: "Active",
    nextAction: "Review functional logs and trend reports",
    route: "/audit/sales",
  },
];

const pipelineStages = [
  "Enquiry",
  "Pipeline",
  "Order Confirmation",
  "PI",
  "Payment",
  "Vendor PO",
  "Vendor Payment",
  "Logistics",
  "Vessel Tracker",
  "Documents",
  "Commercial Invoice",
  "Reports & Audit",
];

export function WorkflowPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Workflow Control Tower"
        subtitle="UI parity screen for stage ownership, handoffs, and next-action visibility across modules."
      />

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">End-to-End Process Map</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {pipelineStages.map((stage, index) => (
            <div key={stage} className="inline-flex items-center gap-2">
              <StatusBadge status={index === 0 ? "Active" : index < 4 ? "Ready" : "Upcoming"} />
              <span className="text-xs font-medium text-slate-700">{stage}</span>
              {index < pipelineStages.length - 1 ? <ArrowRight className="h-3.5 w-3.5 text-slate-400" /> : null}
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-3 lg:grid-cols-2">
        {workflowModules.map((module) => (
          <article key={module.id} className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{module.module}</p>
                <p className="mt-0.5 text-xs text-slate-500">Owner: {module.owner}</p>
              </div>
              <StatusBadge status={module.stage} />
            </div>
            <p className="mt-2 text-sm text-slate-700">{module.nextAction}</p>
            <Link
              className="mt-3 inline-flex items-center rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              to={module.route}
            >
              Open Module
            </Link>
          </article>
        ))}
      </section>
    </div>
  );
}
