import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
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
import { StatusBadge } from "../components/shared/StatusBadge";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { roleMeta } from "../config/roles";
import { salesOrderReleaseBlockers, salesOrderSubtotal } from "../lib/order-utils";
import { useAdminStore } from "../store/admin-store";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { usePaymentStore } from "../store/payment-store";
import { useProductPricingStore } from "../store/product-pricing-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import { useQuoteStore } from "../store/quote-store";
import { useSalesOrderStore } from "../store/order-store";
import type { SalesOrderActivity, SalesOrderComplianceStatus, SalesOrderKycChecklist, TimelineEvent } from "../types/domain";

type OrderTab = "overview" | "approvals" | "risk" | "activity";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "approvals", label: "Approvals", icon: ShieldCheck },
  { id: "risk", label: "Risk & Compliance", icon: AlertTriangle },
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

function orderActivityToTimeline(activity: SalesOrderActivity, users: { id: string; name: string }[]): TimelineEvent {
  return {
    id: activity.id,
    title: activity.title,
    description: activity.description,
    timestamp: activity.timestamp,
    actor: users.find((user) => user.id === activity.actorId)?.name ?? "System",
    visibleTo: ["sales_manager", "sales_head", "finance_team", "operations_team", "admin"],
  };
}

const emptyKycChecklist = (): SalesOrderKycChecklist => ({
  panVerified: false,
  gstActive: false,
  iecValid: false,
  customerNotBlacklisted: false,
  pricingApproved: false,
  deliveryAddressConfirmed: false,
});

function buildKycDraft(order: {
  kycProfile?: {
    enquiryReference?: string;
    confirmationDate?: string;
    customerPoNumber?: string;
    panNumber?: string;
    gstNumber?: string;
    iecCode?: string;
    siteAddress?: string;
    documents?: {
      poConfirmationFile?: string;
      panCopyFile?: string;
      gstCertificateFile?: string;
      iecCertificateFile?: string;
      signedKycFormFile?: string;
    };
    checklist?: SalesOrderKycChecklist;
  };
} | undefined) {
  return {
    enquiryReference: order?.kycProfile?.enquiryReference ?? "",
    confirmationDate: order?.kycProfile?.confirmationDate ?? "",
    customerPoNumber: order?.kycProfile?.customerPoNumber ?? "",
    panNumber: order?.kycProfile?.panNumber ?? "",
    gstNumber: order?.kycProfile?.gstNumber ?? "",
    iecCode: order?.kycProfile?.iecCode ?? "",
    siteAddress: order?.kycProfile?.siteAddress ?? "",
    documents: {
      poConfirmationFile: order?.kycProfile?.documents?.poConfirmationFile ?? "",
      panCopyFile: order?.kycProfile?.documents?.panCopyFile ?? "",
      gstCertificateFile: order?.kycProfile?.documents?.gstCertificateFile ?? "",
      iecCertificateFile: order?.kycProfile?.documents?.iecCertificateFile ?? "",
      signedKycFormFile: order?.kycProfile?.documents?.signedKycFormFile ?? "",
    },
    checklist: order?.kycProfile?.checklist ?? emptyKycChecklist(),
  };
}

export function OrderDetailPage() {
  const navigate = useNavigate();
  const { orderId } = useParams();
  const [activeTab, setActiveTab] = useState<OrderTab>("overview");
  const [message, setMessage] = useState("");
  const [riskInput, setRiskInput] = useState("Credit limit watch");

  const currentRole = useDemoStore((state) => state.currentRole);
  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const products = useProductPricingStore((state) => state.products);
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({
    proformaInvoices: state.proformaInvoices,
  }));
  const quotes = useQuoteStore((state) => state.quotes);
  const { payments } = usePaymentStore((state) => ({
    payments: state.payments,
  }));
  const {
    salesOrders,
    salesOrderActivities,
    updateSalesOrder,
    submitOrderForReview,
    approveOrder,
    rejectOrder,
    releaseToOperations,
  } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
    salesOrderActivities: state.salesOrderActivities,
    updateSalesOrder: state.updateSalesOrder,
    submitOrderForReview: state.submitOrderForReview,
    approveOrder: state.approveOrder,
    rejectOrder: state.rejectOrder,
    releaseToOperations: state.releaseToOperations,
  }));

  const actorId = actorIdForRole(currentRole, users);
  const normalizedOrderParam = orderId?.toLowerCase() ?? "";
  const order = salesOrders.find(
    (item) => item.id.toLowerCase() === normalizedOrderParam || item.orderNo.toLowerCase() === normalizedOrderParam,
  );
  const pi = order ? proformaInvoices.find((item) => item.id === order.piId) : undefined;
  const sourceQuote = pi ? quotes.find((item) => item.id === pi.quoteId) : undefined;
  const payment = order?.paymentId ? payments.find((item) => item.id === order.paymentId) : undefined;
  const customer = order ? customers.find((item) => item.id === order.customerId) : undefined;
  const orderRule = useAdminStore((state) =>
    state.approvalRules.find((rule) => rule.appliesTo === "Sales Orders" && rule.status === "Active"),
  );
  const [kycDraft, setKycDraft] = useState(() => buildKycDraft(order));

  useEffect(() => {
    setKycDraft(buildKycDraft(order));
  }, [order?.id]);

  const timelineEvents = useMemo(
    () => {
      if (!order) {
        return [];
      }
      return salesOrderActivities
        .filter((activity) => activity.orderId === order.id)
        .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
        .map((activity) => orderActivityToTimeline(activity, users));
    },
    [order, salesOrderActivities, users],
  );

  if (!order) {
    return (
      <EmptyState
        title="Sales order not found"
        description="This order may not exist in the current demo state."
        cta={
          <button className={iconButtonPrimaryClass} onClick={() => navigate("/orders")} title="Back to orders" aria-label="Back to orders">
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />
    );
  }

  const salesHeadStep = order.approvalTrail.find((step) => step.role === "sales_head");
  const financeStep = order.approvalTrail.find((step) => step.role === "finance_team");
  const canSubmit =
    (currentRole === "sales_manager" || currentRole === "sales_head" || currentRole === "admin") &&
    (order.status === "Draft" || order.status === "On Hold");
  const canApproveSales = (currentRole === "sales_head" || currentRole === "admin") && salesHeadStep?.status === "Pending";
  const canApproveFinance = (currentRole === "finance_team" || currentRole === "admin") && financeStep?.status === "Pending";
  const blockers = salesOrderReleaseBlockers(order, payment);
  const canRelease = order.status === "Approved";
  const kycChecksDone = Object.values(order.kycProfile?.checklist ?? emptyKycChecklist()).filter(Boolean).length;

  const runPrimaryWorkflowAction = () => {
    if (canApproveSales) {
      approveOrder(order.id, actorId, "sales_head");
      setMessage("Sales Head approval captured.");
      setActiveTab("approvals");
      return;
    }

    if (canApproveFinance) {
      approveOrder(order.id, actorId, "finance_team");
      setMessage("Finance approval captured.");
      setActiveTab("approvals");
      return;
    }

    if (canSubmit) {
      submitOrderForReview(order.id, actorId);
      setMessage("Order submitted for review.");
      setActiveTab("approvals");
      return;
    }

    if (canRelease) {
      if (blockers.length) {
        setMessage(`Release blocked: ${blockers[0]}`);
        return;
      }
      releaseToOperations(order.id, actorId);
      setMessage("Order released to operations.");
    }
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
              <Link className="hover:text-slate-700" to="/orders">
                Orders
              </Link>
              <span>/</span>
            </nav>
            <h1 className="text-lg font-semibold leading-tight text-slate-900 sm:text-xl">{order.orderNo}</h1>
            <StatusBadge status={order.status} />
            <StatusBadge status={order.complianceStatus} />
            {payment ? <StatusBadge status={payment.reconciliationStatus} /> : null}
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            {customer?.displayName ?? "Unknown Customer"} | {order.currency} {order.amount.toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button className={iconButtonClass} onClick={() => navigate(-1)} title="Back" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          {pi ? (
            <button
              className={iconButtonClass}
              onClick={() => navigate(`/proforma-invoices/${pi.id}`)}
              title="Open linked PI"
              aria-label="Open linked PI"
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
                    <p className="mt-1 text-sm text-slate-600">Keep approvals, release, and release-readiness checks here instead of in the header.</p>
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
                    {canSubmit ? <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>Submit for Review</button> : null}
                    {canRelease ? <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>Release to Operations</button> : null}
                  </div>
                </div>
              </section>

              <SummaryPanel
                title="Order Overview"
                items={[
                  { label: "Order Number", value: order.orderNo },
                  { label: "Source Quote", value: sourceQuote?.quoteNo ?? "N/A" },
                  { label: "Linked PI", value: pi?.piNo ?? "N/A" },
                  { label: "Linked Payment", value: payment?.paymentRef ?? "N/A" },
                  { label: "Customer", value: customer?.displayName ?? "N/A" },
                  { label: "Status", value: order.status },
                  { label: "Compliance", value: order.complianceStatus },
                  { label: "KYC Checklist", value: `${kycChecksDone}/${Object.keys(emptyKycChecklist()).length}` },
                  {
                    label: "PAN / GST / IEC",
                    value:
                      order.kycProfile?.panNumber && order.kycProfile?.gstNumber && order.kycProfile?.iecCode
                        ? "Provided"
                        : "Missing",
                  },
                  { label: "Tax Amount", value: `${order.currency} ${order.taxAmount.toLocaleString()}` },
                  { label: "Released At", value: order.releasedAt ?? "Not released" },
                ]}
              />
              <LineItemTable items={order.lineItems} products={products} currency={order.currency} editable={false} />
              <SummaryPanel
                title="Value Summary"
                items={[
                  { label: "Line Subtotal", value: `${order.currency} ${salesOrderSubtotal(order).toLocaleString()}` },
                  { label: "Tax Amount", value: `${order.currency} ${order.taxAmount.toLocaleString()}` },
                  { label: "Order Amount", value: `${order.currency} ${order.amount.toLocaleString()}` },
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
                      {orderRule?.helperText ?? "Default order review flow applies for this demo."}
                    </p>
                    <p className="mt-1 text-xs text-indigo-700">
                      Approvers: {orderRule ? orderRule.approvers.map((role) => roleMeta[role].label).join(", ") : "Sales Head, Finance Team"}
                    </p>
                  </div>
                  <button className={secondaryButtonClass} onClick={() => navigate("/admin")}>
                    Open Admin Rules
                  </button>
                </div>
              </section>

              {canApproveSales || canApproveFinance ? (
                <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                  <div className="flex flex-wrap items-center gap-2">
                    {canApproveSales ? (
                      <>
                        <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>Approve (Sales Head)</button>
                        <button
                          className={dangerButtonClass}
                          onClick={() => {
                            const note = window.prompt("Rejection note", "Please clear risk/compliance holds.");
                            rejectOrder(order.id, actorId, "sales_head", note ?? undefined);
                            setMessage("Order rejected.");
                          }}
                        >
                          Reject
                        </button>
                      </>
                    ) : null}
                    {canApproveFinance ? (
                      <>
                        <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>Approve (Finance)</button>
                        <button
                          className={dangerButtonClass}
                          onClick={() => {
                            const note = window.prompt("Rejection note", "Please clear risk/compliance holds.");
                            rejectOrder(order.id, actorId, "finance_team", note ?? undefined);
                            setMessage("Order rejected.");
                          }}
                        >
                          Reject
                        </button>
                      </>
                    ) : null}
                  </div>
                </section>
              ) : null}

              <ApprovalRail steps={order.approvalTrail} />
            </div>
          ) : null}

          {activeTab === "risk" ? (
            <section className="space-y-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <h2 className="text-base font-semibold text-slate-900">Risk & Compliance</h2>
              <section className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-800">Order Intake & KYC</h3>
                  <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-600">
                    {Object.values(kycDraft.checklist).filter(Boolean).length}/{Object.keys(kycDraft.checklist).length}
                  </span>
                </div>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Enquiry Reference</span>
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      value={kycDraft.enquiryReference}
                      onChange={(event) => setKycDraft((prev) => ({ ...prev, enquiryReference: event.target.value }))}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Confirmation Date</span>
                    <input
                      type="date"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      value={kycDraft.confirmationDate}
                      onChange={(event) => setKycDraft((prev) => ({ ...prev, confirmationDate: event.target.value }))}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Customer PO Number</span>
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      value={kycDraft.customerPoNumber}
                      onChange={(event) => setKycDraft((prev) => ({ ...prev, customerPoNumber: event.target.value }))}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Delivery Site Address</span>
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      value={kycDraft.siteAddress}
                      onChange={(event) => setKycDraft((prev) => ({ ...prev, siteAddress: event.target.value }))}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">PAN Number</span>
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      value={kycDraft.panNumber}
                      onChange={(event) => setKycDraft((prev) => ({ ...prev, panNumber: event.target.value }))}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">GST Number</span>
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      value={kycDraft.gstNumber}
                      onChange={(event) => setKycDraft((prev) => ({ ...prev, gstNumber: event.target.value }))}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">IEC Code</span>
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      value={kycDraft.iecCode}
                      onChange={(event) => setKycDraft((prev) => ({ ...prev, iecCode: event.target.value }))}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">PO Confirmation File</span>
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      value={kycDraft.documents.poConfirmationFile}
                      onChange={(event) =>
                        setKycDraft((prev) => ({
                          ...prev,
                          documents: { ...prev.documents, poConfirmationFile: event.target.value },
                        }))
                      }
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">PAN Copy</span>
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      value={kycDraft.documents.panCopyFile}
                      onChange={(event) =>
                        setKycDraft((prev) => ({
                          ...prev,
                          documents: { ...prev.documents, panCopyFile: event.target.value },
                        }))
                      }
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">GST Certificate</span>
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      value={kycDraft.documents.gstCertificateFile}
                      onChange={(event) =>
                        setKycDraft((prev) => ({
                          ...prev,
                          documents: { ...prev.documents, gstCertificateFile: event.target.value },
                        }))
                      }
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">IEC Certificate</span>
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      value={kycDraft.documents.iecCertificateFile}
                      onChange={(event) =>
                        setKycDraft((prev) => ({
                          ...prev,
                          documents: { ...prev.documents, iecCertificateFile: event.target.value },
                        }))
                      }
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Signed KYC Form</span>
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      value={kycDraft.documents.signedKycFormFile}
                      onChange={(event) =>
                        setKycDraft((prev) => ({
                          ...prev,
                          documents: { ...prev.documents, signedKycFormFile: event.target.value },
                        }))
                      }
                    />
                  </label>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {([
                    { key: "panVerified", label: "PAN verified" },
                    { key: "gstActive", label: "GST active" },
                    { key: "iecValid", label: "IEC valid" },
                    { key: "customerNotBlacklisted", label: "Customer not blacklisted" },
                    { key: "pricingApproved", label: "Pricing approved" },
                    { key: "deliveryAddressConfirmed", label: "Delivery address confirmed" },
                  ] as const).map((item) => (
                    <label key={item.key} className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={kycDraft.checklist[item.key]}
                        onChange={(event) =>
                          setKycDraft((prev) => ({
                            ...prev,
                            checklist: {
                              ...prev.checklist,
                              [item.key]: event.target.checked,
                            },
                          }))
                        }
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>

                <div className="mt-3">
                  <button
                    className={secondaryButtonClass}
                    onClick={() => {
                      updateSalesOrder(order.id, {
                        kycProfile: {
                          enquiryReference: kycDraft.enquiryReference || undefined,
                          confirmationDate: kycDraft.confirmationDate || undefined,
                          customerPoNumber: kycDraft.customerPoNumber || undefined,
                          panNumber: kycDraft.panNumber || undefined,
                          gstNumber: kycDraft.gstNumber || undefined,
                          iecCode: kycDraft.iecCode || undefined,
                          siteAddress: kycDraft.siteAddress || undefined,
                          documents: {
                            poConfirmationFile: kycDraft.documents.poConfirmationFile || undefined,
                            panCopyFile: kycDraft.documents.panCopyFile || undefined,
                            gstCertificateFile: kycDraft.documents.gstCertificateFile || undefined,
                            iecCertificateFile: kycDraft.documents.iecCertificateFile || undefined,
                            signedKycFormFile: kycDraft.documents.signedKycFormFile || undefined,
                          },
                          checklist: { ...kycDraft.checklist },
                        },
                      });
                      setMessage("Order intake and KYC details saved.");
                    }}
                  >
                    Save KYC Details
                  </button>
                </div>
              </section>

              <div className="space-y-2">
                {order.riskFlags.map((flag) => (
                  <div key={flag} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm">
                    <span>{flag}</span>
                    <button
                      className={secondaryButtonClass}
                      onClick={() => {
                        updateSalesOrder(order.id, {
                          riskFlags: order.riskFlags.filter((item) => item !== flag),
                        });
                        setMessage(`Cleared risk flag: ${flag}`);
                      }}
                    >
                      Clear
                    </button>
                  </div>
                ))}
                {!order.riskFlags.length ? <p className="text-xs text-slate-500">No active risk flags.</p> : null}
              </div>
              <div className="flex gap-2">
                <input
                  className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm"
                  value={riskInput}
                  onChange={(event) => setRiskInput(event.target.value)}
                />
                <button
                  className={secondaryButtonClass}
                  onClick={() => {
                    if (!riskInput.trim()) {
                      return;
                    }
                    updateSalesOrder(order.id, {
                      riskFlags: Array.from(new Set([...order.riskFlags, riskInput.trim()])),
                    });
                    setMessage("Risk flag added.");
                  }}
                >
                  Add
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  className={secondaryButtonClass}
                  onClick={() => {
                    updateSalesOrder(order.id, { complianceStatus: "Cleared" as SalesOrderComplianceStatus });
                    setMessage("Compliance marked cleared.");
                  }}
                >
                  Mark Compliance Cleared
                </button>
                <button
                  className={secondaryButtonClass}
                  onClick={() => {
                    updateSalesOrder(order.id, { complianceStatus: "Blocked" as SalesOrderComplianceStatus });
                    setMessage("Compliance marked blocked.");
                  }}
                >
                  Mark Compliance Blocked
                </button>
              </div>
            </section>
          ) : null}

          {activeTab === "activity" ? <ActivityTimeline events={timelineEvents} /> : null}
        </section>

        <RightRail title="Release Readiness">
          <div className="space-y-2 text-sm">
            <p className="text-slate-700">Source Quote: {sourceQuote?.quoteNo ?? "N/A"}</p>
            <p className="font-medium text-slate-900">Linked PI: {pi?.piNo ?? "N/A"}</p>
            <p className="text-slate-700">Linked Payment: {payment?.paymentRef ?? "N/A"}</p>
            <p className="text-slate-700">Compliance: {order.complianceStatus}</p>
            <p className="text-slate-700">KYC Checks: {kycChecksDone}/{Object.keys(emptyKycChecklist()).length}</p>
            <p className="text-slate-700">Open Risks: {order.riskFlags.length}</p>
          </div>
          <div className="border-t border-slate-200 pt-3">
            {blockers.length ? (
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">Blocked Because</p>
                {blockers.map((blocker) => (
                  <p key={blocker} className="text-xs text-rose-700">
                    {blocker}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-xs text-emerald-700">No blockers found. Order can be released.</p>
            )}
          </div>
          <div className="space-y-2 border-t border-slate-200 pt-3">
            {pi ? (
              <Link
                className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                to={`/proforma-invoices/${pi.id}`}
              >
                Open Linked PI
              </Link>
            ) : null}
            {sourceQuote ? (
              <Link
                className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                to={`/quotes/${sourceQuote.id}`}
              >
                Open Source Quotation
              </Link>
            ) : null}
            {payment ? (
              <Link
                className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                to={`/payments/${payment.id}`}
              >
                Open Linked Payment
              </Link>
            ) : null}
            <Link
              className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              to={`/fulfilment/${order.id}`}
            >
              Open Dispatch Planning
            </Link>
            <Link
              className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              to="/approvals"
            >
              Open Approval Inbox
            </Link>
          </div>
        </RightRail>
      </div>
    </div>
  );
}
