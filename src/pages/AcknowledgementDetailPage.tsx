import { useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, FileCheck, LayoutGrid, MessageSquare } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { ApprovalRail } from "../components/shared/ApprovalRail";
import { EmptyState } from "../components/shared/EmptyState";
import { RightRail } from "../components/shared/RightRail";
import { StatusBadge } from "../components/shared/StatusBadge";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { useAcknowledgementStore } from "../store/ack-store";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useSalesOrderStore } from "../store/order-store";
import { usePaymentStore } from "../store/payment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import type { QuoteApprovalStep, TimelineEvent } from "../types/domain";

type AckTab = "overview" | "dispatch" | "activity";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "dispatch", label: "Dispatch", icon: FileCheck },
  { id: "activity", label: "Activity", icon: MessageSquare },
] as const;

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";
const primaryButtonClass = "rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800";
const secondaryButtonClass =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-fin-01";
}

function approvalStatusForAck(status: string): QuoteApprovalStep["status"] {
  if (status === "Pending Finance Approval") {
    return "Pending";
  }
  if (status === "Draft") {
    return "Not Started";
  }
  return "Approved";
}

export function AcknowledgementDetailPage() {
  const navigate = useNavigate();
  const { ackId } = useParams();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<AckTab>("overview");
  const [message, setMessage] = useState("");

  const currentRole = useDemoStore((state) => state.currentRole);
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const { salesOrders } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
  }));
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({
    proformaInvoices: state.proformaInvoices,
  }));
  const { payments } = usePaymentStore((state) => ({
    payments: state.payments,
  }));
  const {
    acknowledgements,
    acknowledgementActivities,
    approveAcknowledgement,
    emailAcknowledgement,
    markLedgerSynced,
  } = useAcknowledgementStore((state) => ({
    acknowledgements: state.acknowledgements,
    acknowledgementActivities: state.acknowledgementActivities,
    approveAcknowledgement: state.approveAcknowledgement,
    emailAcknowledgement: state.emailAcknowledgement,
    markLedgerSynced: state.markLedgerSynced,
  }));

  const actorId = actorIdForRole(currentRole, users);
  const acknowledgement = acknowledgements.find((item) => item.id === ackId);
  const workflowOrder = useMemo(() => {
    if (!workflowModeEnabled) {
      return undefined;
    }
    const candidate = searchParams.get("orderId") ?? workflowOrderId;
    if (!candidate) {
      return undefined;
    }
    const normalizedCandidate = candidate.toLowerCase();
    return salesOrders.find(
      (order) => order.id.toLowerCase() === normalizedCandidate || order.orderNo.toLowerCase() === normalizedCandidate,
    );
  }, [salesOrders, searchParams, workflowModeEnabled, workflowOrderId]);
  const payment = acknowledgement ? payments.find((item) => item.id === acknowledgement.paymentId) : undefined;
  const pi = acknowledgement ? proformaInvoices.find((item) => item.id === acknowledgement.piId) : undefined;
  const customer = acknowledgement ? customers.find((item) => item.id === acknowledgement.customerId) : undefined;
  const withOrderContext = (path: string) => {
    if (!workflowOrder || /[?&]orderId=/.test(path)) {
      return path;
    }
    return `${path}${path.includes("?") ? "&" : "?"}orderId=${workflowOrder.id}`;
  };
  const acknowledgementMatchesWorkflowOrder = Boolean(
    !workflowOrder ||
      !acknowledgement ||
      acknowledgement.paymentId === workflowOrder.paymentId ||
      acknowledgement.piId === workflowOrder.piId,
  );

  const approvalSteps = useMemo<QuoteApprovalStep[]>(
    () => [
      {
        id: "ack-approval-1",
        step: "Finance Approval",
        role: "finance_team",
        status: approvalStatusForAck(acknowledgement?.status ?? "Draft"),
        actorId: acknowledgement?.approverId,
        actedAt: acknowledgement?.approverId ? acknowledgement.updatedAt : undefined,
      },
    ],
    [acknowledgement],
  );

  const timelineEvents = useMemo<TimelineEvent[]>(
    () =>
      acknowledgementActivities
        .filter((activity) => activity.acknowledgementId === ackId)
        .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
        .map((activity) => ({
          id: activity.id,
          title: activity.title,
          description: activity.description,
          timestamp: activity.timestamp,
          actor: users.find((user) => user.id === activity.actorId)?.name ?? "System",
          visibleTo: ["finance_team", "admin", "sales_manager", "sales_head"],
        })),
    [ackId, acknowledgementActivities, users],
  );

  if (!acknowledgement) {
    return (
      <EmptyState
        title="Acknowledgement not found"
        description="This acknowledgement may not exist in the current demo state."
        cta={
          <button className={iconButtonPrimaryClass} onClick={() => navigate("/acknowledgements")} title="Back to acknowledgements" aria-label="Back to acknowledgements">
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />
    );
  }

  const canApprove = acknowledgement.status === "Pending Finance Approval" || acknowledgement.status === "Draft";
  const canEmail = acknowledgement.status === "Approved";
  const canSync = acknowledgement.status === "Emailed";

  const runPrimaryWorkflowAction = () => {
    if (canApprove) {
      approveAcknowledgement(acknowledgement.id, actorId);
      setMessage("Acknowledgement approved.");
      return;
    }

    if (canEmail) {
      emailAcknowledgement(acknowledgement.id, actorId);
      setMessage("Acknowledgement emailed to customer.");
      setActiveTab("dispatch");
      return;
    }

    if (canSync) {
      markLedgerSynced(acknowledgement.id, actorId);
      setMessage("Acknowledgement marked ledger synced.");
      setActiveTab("dispatch");
    }
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
              <Link className="hover:text-slate-700" to={withOrderContext("/acknowledgements")}>
                Acknowledgements
              </Link>
              <span>/</span>
            </nav>
            <h1 className="text-lg font-semibold leading-tight text-slate-900 sm:text-xl">{acknowledgement.ackNo}</h1>
            <StatusBadge status={acknowledgement.status} />
            <StatusBadge status={acknowledgement.ledgerSyncStatus} />
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            {customer?.displayName ?? "Unknown Customer"} | Payment {acknowledgement.paymentRef}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button className={iconButtonClass} onClick={() => navigate(-1)} title="Back" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          {payment ? (
            <button
              className={iconButtonClass}
              onClick={() => navigate(withOrderContext(`/payments/${payment.id}`))}
              title="Open linked payment"
              aria-label="Open linked payment"
            >
              <ArrowUpRight className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </section>

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}
      {!acknowledgementMatchesWorkflowOrder && workflowOrder ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Workflow sanity check: this acknowledgement is not linked to order {workflowOrder.orderNo}.{" "}
          <button
            className="font-medium text-amber-900 underline"
            onClick={() =>
              navigate(
                workflowOrder.paymentId
                  ? `/acknowledgements?paymentId=${workflowOrder.paymentId}&orderId=${workflowOrder.id}`
                  : `/acknowledgements?orderId=${workflowOrder.id}`,
              )
            }
          >
            Open linked acknowledgement context
          </button>
          .
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <section className="space-y-4">
          <section className="rounded-xl border border-slate-200 bg-white p-2 shadow-panel">
            <div className="flex flex-wrap gap-2">
              {tabs.map((tab) => {
                const TabIcon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      activeTab === tab.id
                        ? "bg-slate-900 text-white"
                        : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                    }`}
                    onClick={() => setActiveTab(tab.id)}
                    title={tab.label}
                    aria-label={tab.label}
                  >
                    <TabIcon className="h-4 w-4" />
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {activeTab === "overview" ? (
            <div className="space-y-4">
              <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">Workflow Actions</h2>
                    <p className="mt-1 text-sm text-slate-600">Keep finance approval, customer dispatch, and ledger confirmation here.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {canApprove ? <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>Approve</button> : null}
                    {canEmail ? <button className={secondaryButtonClass} onClick={runPrimaryWorkflowAction}>Email to Customer</button> : null}
                    {canSync ? <button className={secondaryButtonClass} onClick={runPrimaryWorkflowAction}>Mark Ledger Synced</button> : null}
                  </div>
                </div>
              </section>

              <SummaryPanel
                title="Receipt Preview"
                items={[
                  { label: "Ack Number", value: acknowledgement.ackNo },
                  { label: "Receipt Date", value: acknowledgement.receiptDate },
                  { label: "Payment Reference", value: acknowledgement.paymentRef },
                  { label: "PI Number", value: pi?.piNo ?? "N/A" },
                  {
                    label: "Amount",
                    value: payment ? `${payment.currency} ${payment.amount.toLocaleString()}` : "N/A",
                  },
                  { label: "Customer", value: customer?.displayName ?? "N/A" },
                ]}
              />

              <ApprovalRail steps={approvalSteps} />
            </div>
          ) : null}

          {activeTab === "dispatch" ? (
            <div className="space-y-4">
              <SummaryPanel
                title="Dispatch Card"
                items={[
                  {
                    label: "Email Status",
                    value: acknowledgement.status === "Emailed" || acknowledgement.status === "Ledger Synced" ? "Sent" : "Pending",
                  },
                  { label: "Emailed At", value: acknowledgement.emailedAt ?? "Not sent yet" },
                  { label: "Recipient", value: customer?.contactInfo.email ?? "N/A" },
                ]}
              />

              <SummaryPanel
                title="Ledger Status"
                items={[
                  { label: "Sync Status", value: acknowledgement.ledgerSyncStatus },
                  { label: "Last Updated", value: acknowledgement.updatedAt },
                  { label: "Approver", value: users.find((user) => user.id === acknowledgement.approverId)?.name ?? "Pending" },
                ]}
              />
            </div>
          ) : null}

          {activeTab === "activity" ? <ActivityTimeline events={timelineEvents} /> : null}
        </section>

        <RightRail title="Linked Context">
          <div className="space-y-2 text-sm">
            <p className="font-medium text-slate-900">Payment: {payment?.paymentRef ?? "N/A"}</p>
            <p className="text-slate-700">PI: {pi?.piNo ?? "N/A"}</p>
            <p className="text-slate-700">Customer: {customer?.displayName ?? "N/A"}</p>
          </div>
          <div className="border-t border-slate-200 pt-3">
            <p className="text-sm font-medium text-slate-900">Linked Records</p>
            <div className="mt-2 space-y-2">
              {payment ? (
                <Link
                  className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  to={withOrderContext(`/payments/${payment.id}`)}
                >
                  Open Linked Payment
                </Link>
              ) : null}
              {pi ? (
                <Link
                  className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  to={withOrderContext(`/proforma-invoices/${pi.id}`)}
                >
                  Open Linked PI
                </Link>
              ) : null}
              {payment ? (
                <Link
                  className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  to={withOrderContext(`/lc?paymentId=${payment.id}`)}
                >
                  Open LC Cases
                </Link>
              ) : null}
            </div>
          </div>
        </RightRail>
      </div>
    </div>
  );
}
