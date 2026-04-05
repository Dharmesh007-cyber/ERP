import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  GitBranch,
  LayoutGrid,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { ApprovalRail } from "../components/shared/ApprovalRail";
import { EmptyState } from "../components/shared/EmptyState";
import { LineItemTable } from "../components/shared/LineItemTable";
import { RightRail } from "../components/shared/RightRail";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { roleMeta } from "../config/roles";
import { useAdminStore } from "../store/admin-store";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { usePaymentStore } from "../store/payment-store";
import { useProductPricingStore } from "../store/product-pricing-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import { useQuoteStore } from "../store/quote-store";
import { useSalesOrderStore } from "../store/order-store";
import type { QuoteActivity, TimelineEvent } from "../types/domain";

type QuoteTab = "overview" | "approvals" | "versions" | "activity";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "approvals", label: "Approvals", icon: ShieldCheck },
  { id: "versions", label: "Versions", icon: GitBranch },
  { id: "activity", label: "Activity", icon: MessageSquare },
] as const;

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

function activityToTimeline(activity: QuoteActivity, users: { id: string; name: string }[]) {
  const visibleTo: TimelineEvent["visibleTo"] = ["sales_manager", "sales_head", "finance_team", "admin"];
  return {
    id: activity.id,
    title: activity.title,
    description: activity.description,
    timestamp: activity.timestamp,
    actor: users.find((user) => user.id === activity.actorId)?.name ?? "System",
    visibleTo,
  };
}

export function QuoteDetailPage() {
  const navigate = useNavigate();
  const { quoteId } = useParams();
  const [activeTab, setActiveTab] = useState<QuoteTab>("overview");
  const [sendPanelOpen, setSendPanelOpen] = useState(false);
  const [sendNote, setSendNote] = useState("Please review attached quotation and confirm acceptance.");
  const [message, setMessage] = useState("");

  const currentRole = useDemoStore((state) => state.currentRole);
  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const products = useProductPricingStore((state) => state.products);
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({
    proformaInvoices: state.proformaInvoices,
  }));
  const { payments } = usePaymentStore((state) => ({
    payments: state.payments,
  }));
  const { salesOrders } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
  }));
  const { quotes, quoteActivities, approveQuote, rejectQuote, sendQuoteToClient, reviseQuote, submitQuoteForApproval } =
    useQuoteStore((state) => ({
      quotes: state.quotes,
      quoteActivities: state.quoteActivities,
      approveQuote: state.approveQuote,
      rejectQuote: state.rejectQuote,
      sendQuoteToClient: state.sendQuoteToClient,
      reviseQuote: state.reviseQuote,
      submitQuoteForApproval: state.submitQuoteForApproval,
    }));

  const quote = quotes.find((item) => item.id === quoteId);
  const actorId = actorIdForRole(currentRole, users);
  const customer = quote ? customers.find((item) => item.id === quote.customerId) : undefined;
  const linkedPI = quote
    ? proformaInvoices
        .filter((pi) => pi.quoteId === quote.id)
        .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))[0]
    : undefined;
  const linkedPayment = linkedPI
    ? payments
        .filter((payment) => payment.piId === linkedPI.id)
        .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))[0]
    : undefined;
  const linkedOrder = linkedPI
    ? salesOrders
        .filter((order) => order.piId === linkedPI.id)
        .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))[0]
    : undefined;
  const quoteRule = useAdminStore((state) =>
    state.approvalRules.find((rule) => rule.appliesTo === "Quotations" && rule.status === "Active"),
  );

  const timelineEvents = useMemo(
    () =>
      quoteActivities
        .filter((activity) => activity.quoteId === quoteId)
        .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
        .map((activity) => activityToTimeline(activity, users)),
    [quoteActivities, quoteId, users],
  );

  if (!quote) {
    return (
      <EmptyState
        title="Quote not found"
        description="This quote may have been removed or is not available in the current demo state."
        cta={
          <button className={iconButtonPrimaryClass} onClick={() => navigate("/quotes")} title="Back to quotes" aria-label="Back to quotes">
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />
    );
  }

  const canApproveSales = currentRole === "sales_head" && quote.status === "Pending Sales Head";
  const canApproveFinance = currentRole === "finance_team" && quote.status === "Pending Finance";
  const canSend = (currentRole === "sales_manager" || currentRole === "sales_head" || currentRole === "admin") && quote.status === "Approved";
  const canResubmit =
    currentRole === "sales_manager" && (quote.status === "Draft" || quote.status === "Revised" || quote.status === "Rejected");
  const canConvertToOrder =
    Boolean(linkedPI) || quote.status === "Approved" || quote.status === "Sent";
  const canEditDraft = currentRole === "sales_manager" && (quote.status === "Draft" || quote.status === "Revised" || quote.status === "Rejected");
  const canReviseQuote = currentRole === "sales_manager" && (quote.status === "Approved" || quote.status === "Sent" || quote.status === "Expired");

  const onReject = (role: "sales_head" | "finance_team") => {
    const note = window.prompt("Rejection note", "Please revise pricing/terms and resubmit.");
    rejectQuote(quote.id, actorId, role, note ?? undefined);
    setMessage("Quote rejected.");
    setActiveTab("approvals");
  };

  const runPrimaryWorkflowAction = () => {
    if (canApproveSales) {
      approveQuote(quote.id, actorId, "sales_head");
      setMessage(`${quote.quoteNo} approved by Sales Head.`);
      return;
    }

    if (canApproveFinance) {
      approveQuote(quote.id, actorId, "finance_team");
      setMessage(`${quote.quoteNo} approved by Finance.`);
      return;
    }

    if (canResubmit) {
      submitQuoteForApproval(quote.id, actorId);
      setMessage("Quote resubmitted for approval.");
      setActiveTab("approvals");
      return;
    }

    if (canSend) {
      setSendPanelOpen(true);
    }
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
              <Link className="hover:text-slate-700" to="/quotes">
                Quotations
              </Link>
              <span>/</span>
            </nav>
            <h1 className="text-lg font-semibold leading-tight text-slate-900 sm:text-xl">
              {quote.quoteNo} (v{quote.versionNo})
            </h1>
            <StatusBadge status={quote.status} />
            <StatusBadge status={quote.businessUnit} />
            <StatusBadge status={quote.currency} />
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            {customer?.displayName ?? "Unknown Customer"} | Valid till {quote.validityDate}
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
                    <p className="mt-1 text-sm text-slate-600">Keep versioning and downstream conversion here instead of in the page header.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {canApproveSales ? (
                      <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>
                        Approve (Sales Head)
                      </button>
                    ) : null}
                    {canApproveFinance ? (
                      <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>
                        Approve (Finance)
                      </button>
                    ) : null}
                    {canResubmit ? (
                      <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>
                        Submit for Approval
                      </button>
                    ) : null}
                    {canSend ? (
                      <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>
                        Send Quote
                      </button>
                    ) : null}
                    {canEditDraft ? (
                      <button className={secondaryButtonClass} onClick={() => navigate(`/quotes/new?quoteId=${quote.id}`)}>
                        Edit Draft
                      </button>
                    ) : null}
                    {canReviseQuote ? (
                      <button
                        className={secondaryButtonClass}
                        onClick={() => {
                          const revised = reviseQuote(quote.id, actorId);
                          if (revised) {
                            navigate(`/quotes/new?quoteId=${revised.id}`);
                          }
                        }}
                      >
                        Revise Quote
                      </button>
                    ) : null}
                    {canConvertToOrder ? (
                      <button
                        className={primaryButtonClass}
                        onClick={() => {
                          if (linkedOrder) {
                            navigate(`/orders/${linkedOrder.id}`);
                            return;
                          }
                          if (linkedPI && linkedPayment) {
                            navigate(
                              `/orders/new?piId=${encodeURIComponent(linkedPI.id)}&paymentId=${encodeURIComponent(linkedPayment.id)}`,
                            );
                            return;
                          }
                          if (linkedPI) {
                            navigate(`/payments?piId=${encodeURIComponent(linkedPI.id)}`);
                            return;
                          }
                          navigate(`/proforma-invoices/new?quoteId=${encodeURIComponent(quote.id)}`);
                        }}
                      >
                        {linkedOrder
                          ? "Open Order"
                          : linkedPI && linkedPayment
                            ? "Create Order"
                            : linkedPI
                              ? "Record Payment"
                              : "Create PI"}
                      </button>
                    ) : null}
                  </div>
                </div>
              </section>

              <SummaryPanel
                title="Quote Overview"
                items={[
                  { label: "Customer", value: customer?.displayName ?? "Unknown" },
                  { label: "Business Unit", value: quote.businessUnit },
                  { label: "Currency", value: quote.currency },
                  { label: "FX Mode", value: quote.fxMode },
                  { label: "FX Rate", value: quote.fxRate },
                  { label: "Validity", value: quote.validityDate },
                ]}
              />
              <LineItemTable items={quote.lineItems} products={products} currency={quote.currency} editable={false} />
              <SummaryPanel
                title="Commercial Totals"
                items={[
                  { label: "Sub Total", value: `${quote.currency} ${quote.totals.subTotal.toLocaleString()}` },
                  {
                    label: "Discount",
                    value: `${quote.currency} ${quote.totals.discountAmount.toLocaleString()} (${quote.discountPercent}%)`,
                  },
                  { label: "Tax", value: `${quote.currency} ${quote.totals.taxAmount.toLocaleString()} (${quote.taxPercent}%)` },
                  { label: "Grand Total", value: `${quote.currency} ${quote.totals.grandTotal.toLocaleString()}` },
                ]}
              />
            </div>
          ) : null}

          {activeTab === "approvals" ? (
            <div className="space-y-4">
              <section className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 shadow-panel">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-indigo-950">Approval Context</h2>
                    <p className="mt-1 text-sm text-indigo-900">
                      {quoteRule?.helperText ?? "Default quote approval flow applies for this demo."}
                    </p>
                    <p className="mt-1 text-xs text-indigo-700">
                      Approvers: {quoteRule ? quoteRule.approvers.map((role) => roleMeta[role].label).join(", ") : "Sales Head, Finance Team"}
                    </p>
                  </div>
                  <button className={secondaryButtonClass} onClick={() => navigate("/admin")}>
                    Open Admin Rules
                  </button>
                </div>
              </section>

              {canApproveSales || canApproveFinance || canResubmit ? (
                <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                  <div className="flex flex-wrap items-center gap-2">
                    {canApproveSales ? (
                      <>
                        <button className={primaryButtonClass} onClick={() => runPrimaryWorkflowAction()}>
                          Approve (Sales Head)
                        </button>
                        <button className={dangerButtonClass} onClick={() => onReject("sales_head")}>
                          Reject
                        </button>
                      </>
                    ) : null}
                    {canApproveFinance ? (
                      <>
                        <button className={primaryButtonClass} onClick={() => runPrimaryWorkflowAction()}>
                          Approve (Finance)
                        </button>
                        <button className={dangerButtonClass} onClick={() => onReject("finance_team")}>
                          Reject
                        </button>
                      </>
                    ) : null}
                    {canResubmit ? (
                      <button className={primaryButtonClass} onClick={() => runPrimaryWorkflowAction()}>
                        Submit for Approval
                      </button>
                    ) : null}
                  </div>
                </section>
              ) : null}

              <ApprovalRail steps={quote.approvalTrail} />
            </div>
          ) : null}

          {activeTab === "versions" ? (
            <section className="space-y-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Version History</h2>
                  <p className="mt-1 text-sm text-slate-600">Each revision stays visible here with its commercial context.</p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  {quote.versions.length} versions
                </span>
              </div>
              {quote.versions
                .slice()
                .sort((a, b) => b.versionNo - a.versionNo)
                .map((version) => (
                  <div key={version.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-slate-900">Version {version.versionNo}</p>
                        <StatusBadge status={version.status} />
                      </div>
                      {canEditDraft && version.versionNo === quote.versionNo ? (
                        <button
                          className={secondaryButtonClass}
                          onClick={() => navigate(`/quotes/new?quoteId=${quote.id}`)}
                        >
                          Open in Builder
                        </button>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {version.createdAt} | {users.find((user) => user.id === version.createdBy)?.name ?? "System"}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {version.currency} | FX {version.fxMode} @ {version.fxRate}
                    </p>
                  </div>
                ))}
            </section>
          ) : null}

          {activeTab === "activity" ? <ActivityTimeline events={timelineEvents} /> : null}
        </section>

        <RightRail title="Linked Context">
          <div className="space-y-2 text-sm">
            <p className="font-medium text-slate-900">{customer?.displayName ?? "Unknown Customer"}</p>
            <p className="text-slate-700">Payment Terms: {customer?.paymentTerms ?? "N/A"}</p>
            <p className="text-slate-700">Country: {customer?.country ?? "N/A"}</p>
            <p className="text-slate-700">KYC: {customer?.kycStatus ?? "N/A"}</p>
            <p className="text-slate-700">Updated: {quote.updatedAt}</p>
            {quote.sentAt ? <p className="text-slate-700">Sent: {quote.sentAt}</p> : null}
          </div>

          {customer ? (
            <div className="border-t border-slate-200 pt-3">
              <p className="text-sm font-medium text-slate-900">Linked Records</p>
              <Link
                className="mt-2 block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                to={`/crm/customers/${customer.id}`}
              >
                Open Customer Record
              </Link>
            </div>
          ) : null}
        </RightRail>
      </div>

      <SlidePanel
        open={sendPanelOpen}
        title="Send Quote to Client"
        description="Mock email flow for demo storytelling."
        onClose={() => setSendPanelOpen(false)}
      >
        <div className="space-y-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
            <p>To: {customer?.contactInfo.email || "customer@example.com"}</p>
            <p>Subject: Quotation {quote.quoteNo}</p>
          </div>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Message</span>
            <textarea
              rows={5}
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
                sendQuoteToClient(quote.id, actorId, sendNote);
                setSendPanelOpen(false);
                setMessage("Quote sent to client.");
              }}
            >
              Send Quote
            </button>
          </div>
        </div>
      </SlidePanel>
    </div>
  );
}
