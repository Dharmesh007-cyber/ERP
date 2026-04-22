import { useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, FileCheck, LayoutGrid, MessageSquare } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { EmptyState } from "../components/shared/EmptyState";
import { LineItemTable } from "../components/shared/LineItemTable";
import { MilestoneTracker } from "../components/shared/MilestoneTracker";
import { RightRail } from "../components/shared/RightRail";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useProductPricingStore } from "../store/product-pricing-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import { useQuoteStore } from "../store/quote-store";
import { useSalesOrderStore } from "../store/order-store";
import type { PIActivity, TimelineEvent } from "../types/domain";

type PITab = "overview" | "acceptance" | "activity";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "acceptance", label: "Acceptance", icon: FileCheck },
  { id: "activity", label: "Activity", icon: MessageSquare },
] as const;

const piSteps = ["Draft", "Pending Approval", "Approved", "Sent", "Accepted"];

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";
const primaryButtonClass = "rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800";
const secondaryButtonClass =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";
const dangerButtonClass =
  "rounded-lg border border-rose-300 px-4 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50";

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-sales-01";
}

function activityToTimeline(activity: PIActivity, users: { id: string; name: string }[]): TimelineEvent {
  return {
    id: activity.id,
    title: activity.title,
    description: activity.description,
    timestamp: activity.timestamp,
    actor: users.find((user) => user.id === activity.actorId)?.name ?? "System",
    visibleTo: ["sales_manager", "sales_head", "finance_team", "admin"],
  };
}

export function PIDetailPage() {
  const navigate = useNavigate();
  const { piId } = useParams();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<PITab>("overview");
  const [sendPanelOpen, setSendPanelOpen] = useState(false);
  const [recipient, setRecipient] = useState("customer@example.com");
  const [sendNote, setSendNote] = useState("Please review attached Proforma Invoice.");
  const [message, setMessage] = useState("");

  const currentRole = useDemoStore((state) => state.currentRole);
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const products = useProductPricingStore((state) => state.products);
  const quotes = useQuoteStore((state) => state.quotes);
  const { salesOrders } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
  }));
  const { proformaInvoices, piActivities, approvePI, rejectPI, sendPI, markPIAccepted } =
    useProformaInvoiceStore((state) => ({
      proformaInvoices: state.proformaInvoices,
      piActivities: state.piActivities,
      approvePI: state.approvePI,
      rejectPI: state.rejectPI,
      sendPI: state.sendPI,
      markPIAccepted: state.markPIAccepted,
    }));

  const actorId = actorIdForRole(currentRole, users);
  const pi = proformaInvoices.find((item) => item.id === piId);
  const customer = pi ? customers.find((item) => item.id === pi.customerId) : undefined;
  const quote = pi ? quotes.find((item) => item.id === pi.quoteId) : undefined;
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
  const withOrderContext = (path: string) => {
    if (!workflowOrder || /[?&]orderId=/.test(path)) {
      return path;
    }
    return `${path}${path.includes("?") ? "&" : "?"}orderId=${workflowOrder.id}`;
  };
  const workflowMismatch = Boolean(workflowOrder && pi && workflowOrder.piId !== pi.id);

  const timelineEvents = useMemo(
    () =>
      piActivities
        .filter((activity) => activity.piId === piId)
        .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
        .map((activity) => activityToTimeline(activity, users)),
    [piActivities, piId, users],
  );

  if (!pi) {
    return (
      <EmptyState
        title="Proforma Invoice not found"
        description="This PI may not exist in the current demo state."
        cta={
          <button className={iconButtonPrimaryClass} onClick={() => navigate("/proforma-invoices")} title="Back to PI list" aria-label="Back to PI list">
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />
    );
  }

  const canApprove = (currentRole === "finance_team" || currentRole === "admin") && pi.status === "Pending Approval";
  const canSend =
    (currentRole === "sales_manager" || currentRole === "finance_team" || currentRole === "admin") &&
    (pi.status === "Approved" || pi.status === "Draft");
  const canAccept = pi.status === "Sent" || pi.status === "Approved";
  const unlockDownstream = pi.status === "Accepted" || pi.acceptanceState === "Accepted";

  const lineTotal = pi.lineItems.reduce((sum, item) => sum + item.amount, 0);
  const chargeTotal = pi.charges.freight + pi.charges.insurance + pi.charges.taxes + pi.charges.other;

  const runPrimaryWorkflowAction = () => {
    if (canApprove) {
      approvePI(pi.id, actorId);
      setMessage("PI approved.");
      return;
    }

    if (canSend) {
      setSendPanelOpen(true);
      return;
    }

    if (canAccept) {
      markPIAccepted(pi.id, actorId);
      setMessage("PI marked as Accepted.");
      setActiveTab("acceptance");
    }
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
              <Link className="hover:text-slate-700" to={withOrderContext("/proforma-invoices")}>
                Proforma Invoices
              </Link>
              <span>/</span>
            </nav>
            <h1 className="text-lg font-semibold leading-tight text-slate-900 sm:text-xl">{pi.piNo}</h1>
            <StatusBadge status={pi.status} />
            <StatusBadge status={pi.acceptanceState} />
            <StatusBadge status={pi.currency} />
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            {customer?.displayName ?? "Unknown Customer"} | Quote {quote?.quoteNo ?? "N/A"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button className={iconButtonClass} onClick={() => navigate(-1)} title="Back" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          {customer ? (
            <button
              className={iconButtonClass}
              onClick={() => navigate(`/crm/customers/${customer.id}`)}
              title="Open customer record"
              aria-label="Open customer record"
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
      {workflowMismatch ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Workflow sanity check: this PI is not linked to order {workflowOrder?.orderNo}.{" "}
          <button
            className="font-medium text-amber-900 underline"
            onClick={() => navigate(`/proforma-invoices/${workflowOrder?.piId}?orderId=${workflowOrder?.id}`)}
          >
            Open linked PI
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
                    <p className="mt-1 text-sm text-slate-600">Keep approval, sending, and downstream release logic here instead of in the header.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {canApprove ? (
                      <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>
                        Approve PI
                      </button>
                    ) : null}
                    {canSend ? (
                      <button className={secondaryButtonClass} onClick={() => setSendPanelOpen(true)}>
                        Send PI
                      </button>
                    ) : null}
                    {canAccept ? (
                      <button
                        className={secondaryButtonClass}
                        onClick={() => {
                          markPIAccepted(pi.id, actorId);
                          setMessage("PI marked as Accepted.");
                          setActiveTab("acceptance");
                        }}
                      >
                        Mark Accepted
                      </button>
                    ) : null}
                    {unlockDownstream ? (
                      <button className={primaryButtonClass} onClick={() => navigate(withOrderContext(`/orders/new?piId=${pi.id}`))}>
                        Create Order
                      </button>
                    ) : null}
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                <h2 className="text-base font-semibold text-slate-900">Status Tracker</h2>
                <div className="mt-3">
                  <MilestoneTracker steps={piSteps} current={pi.status} />
                </div>
              </section>

              <SummaryPanel
                title="PI Overview"
                items={[
                  { label: "PI Number", value: pi.piNo },
                  { label: "Source Quote", value: quote?.quoteNo ?? "-" },
                  { label: "Customer", value: customer?.displayName ?? "-" },
                  { label: "Currency", value: pi.currency },
                  { label: "Status", value: pi.status },
                  { label: "Acceptance", value: pi.acceptanceState },
                ]}
              />
              <LineItemTable items={pi.lineItems} products={products} currency={pi.currency} editable={false} />
              <SummaryPanel
                title="Charge Breakdown"
                items={[
                  { label: "Line Items Total", value: `${pi.currency} ${lineTotal.toLocaleString()}` },
                  { label: "Freight", value: `${pi.currency} ${pi.charges.freight.toLocaleString()}` },
                  { label: "Insurance", value: `${pi.currency} ${pi.charges.insurance.toLocaleString()}` },
                  { label: "Taxes", value: `${pi.currency} ${pi.charges.taxes.toLocaleString()}` },
                  { label: "Other", value: `${pi.currency} ${pi.charges.other.toLocaleString()}` },
                  { label: "Grand Total", value: `${pi.currency} ${(lineTotal + chargeTotal).toLocaleString()}` },
                ]}
              />
              <SummaryPanel
                title="Billing & Shipment Terms"
                items={[
                  { label: "Order Reference", value: pi.commercialTerms?.orderReference ?? "Not provided" },
                  { label: "Bill-To Name", value: pi.commercialTerms?.billToName ?? customer?.displayName ?? "Not provided" },
                  { label: "Tax ID", value: pi.commercialTerms?.billToTaxId ?? "Not provided" },
                  { label: "Billing Address", value: pi.commercialTerms?.billingAddress ?? "Not provided" },
                  { label: "Delivery Location", value: pi.commercialTerms?.deliveryLocation ?? "Not provided" },
                  { label: "Country", value: pi.commercialTerms?.destinationCountry ?? customer?.country ?? "Not provided" },
                  { label: "Incoterm", value: pi.commercialTerms?.incoterm ?? "Not provided" },
                  { label: "POL", value: pi.commercialTerms?.portOfLoading ?? "Not provided" },
                  { label: "POD", value: pi.commercialTerms?.portOfDischarge ?? "Not provided" },
                  { label: "Final Destination", value: pi.commercialTerms?.finalDestination ?? "Not provided" },
                  { label: "Payment Terms", value: pi.commercialTerms?.paymentTerms ?? "Not provided" },
                  {
                    label: "Validity",
                    value: pi.commercialTerms?.validityDays ? `${pi.commercialTerms.validityDays} days` : "Not provided",
                  },
                ]}
              />
              <SummaryPanel
                title="Instructions"
                items={[
                  { label: "Packing", value: pi.packingInstructions || "Not provided" },
                  { label: "Special", value: pi.specialInstructions || "Not provided" },
                ]}
              />
            </div>
          ) : null}

          {activeTab === "acceptance" ? (
            <div className="space-y-4">
              {(canApprove || canAccept) ? (
                <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                  <div className="flex flex-wrap items-center gap-2">
                    {canApprove ? (
                      <>
                        <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>
                          Approve
                        </button>
                        <button
                          className={dangerButtonClass}
                          onClick={() => {
                            const note = window.prompt("Rejection note", "Please revise charges and resubmit.");
                            rejectPI(pi.id, actorId, note ?? undefined);
                            setMessage("PI rejected.");
                          }}
                        >
                          Reject
                        </button>
                      </>
                    ) : null}
                    {canAccept ? (
                      <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>
                        Mark Accepted
                      </button>
                    ) : null}
                  </div>
                </section>
              ) : null}

              <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                <h2 className="text-base font-semibold text-slate-900">Acceptance & Email Log</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Current acceptance state: <span className="font-medium text-slate-900">{pi.acceptanceState}</span>
                </p>
                <div className="mt-3 space-y-2">
                  {pi.emailLog.map((entry) => (
                    <div key={entry.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2 text-sm">
                      <p className="font-medium text-slate-900">{entry.subject}</p>
                      <p className="text-xs text-slate-600">
                        {entry.timestamp} | {entry.recipient} | {entry.status}
                      </p>
                    </div>
                  ))}
                  {!pi.emailLog.length ? <p className="text-xs text-slate-500">No email log entries yet.</p> : null}
                </div>
              </section>
            </div>
          ) : null}

          {activeTab === "activity" ? <ActivityTimeline events={timelineEvents} /> : null}
        </section>

        <RightRail title="Linked Context">
          <div className="space-y-2 text-sm">
            <p className="font-medium text-slate-900">{customer?.displayName ?? "Unknown Customer"}</p>
            <p className="text-slate-700">Quote: {quote?.quoteNo ?? "N/A"}</p>
            <p className="text-slate-700">Incoterm: {pi.commercialTerms?.incoterm ?? "N/A"}</p>
            <p className="text-slate-700">
              Route: {pi.commercialTerms?.portOfLoading ?? "POL?"} → {pi.commercialTerms?.portOfDischarge ?? "POD?"}
            </p>
            <p className="text-slate-700">Updated: {pi.updatedAt}</p>
            <p className="text-slate-700">Email log entries: {pi.emailLog.length}</p>
          </div>

          <div className="border-t border-slate-200 pt-3">
            <p className="text-sm font-medium text-slate-900">Linked Records</p>
            <div className="mt-2 space-y-2">
              <Link
                className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                to={`/quotes/${pi.quoteId}`}
              >
                Open Source Quote
              </Link>
              {customer ? (
                <Link
                  className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  to={`/crm/customers/${customer.id}`}
                >
                  Open Customer Record
                </Link>
              ) : null}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-3">
            <p className="text-sm font-medium text-slate-900">Downstream Actions</p>
            <div className="mt-2 space-y-2">
              <button
                className={`w-full rounded-lg border px-3 py-2 text-left text-sm font-medium ${
                  unlockDownstream ? "border-slate-300 text-slate-700 hover:bg-slate-50" : "border-slate-200 text-slate-400"
                }`}
                onClick={() => unlockDownstream && navigate(withOrderContext(`/payments?piId=${pi.id}`))}
                disabled={!unlockDownstream}
              >
                Create Payment Record
              </button>
              <button
                className={`w-full rounded-lg border px-3 py-2 text-left text-sm font-medium ${
                  unlockDownstream ? "border-slate-300 text-slate-700 hover:bg-slate-50" : "border-slate-200 text-slate-400"
                }`}
                onClick={() => unlockDownstream && navigate(withOrderContext(`/orders/new?piId=${pi.id}`))}
                disabled={!unlockDownstream}
              >
                Create Order
              </button>
            </div>
            {!unlockDownstream ? (
              <p className="mt-2 text-xs text-slate-500">Payment and order actions unlock after PI acceptance.</p>
            ) : null}
          </div>
        </RightRail>
      </div>

      <SlidePanel
        open={sendPanelOpen}
        title="Send Proforma Invoice"
        description="Mock PI email flow."
        onClose={() => setSendPanelOpen(false)}
      >
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Recipient</span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={recipient}
              onChange={(event) => setRecipient(event.target.value)}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Message</span>
            <textarea
              rows={4}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={sendNote}
              onChange={(event) => setSendNote(event.target.value)}
            />
          </label>
          <div className="flex justify-end gap-2">
            <button className={secondaryButtonClass} onClick={() => setSendPanelOpen(false)}>
              Cancel
            </button>
            <button
              className={primaryButtonClass}
              onClick={() => {
                sendPI(pi.id, actorId, recipient, sendNote);
                setSendPanelOpen(false);
                setMessage("PI sent.");
                setActiveTab("acceptance");
              }}
            >
              Send PI
            </button>
          </div>
        </div>
      </SlidePanel>
    </div>
  );
}
