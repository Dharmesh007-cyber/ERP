import { useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, FileText, LayoutGrid, MessageSquare, ShieldCheck } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { EmptyState } from "../components/shared/EmptyState";
import { RightRail } from "../components/shared/RightRail";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { getPIPaidAmount, getPIOutstanding, getPITotal } from "../lib/pi-finance";
import { useAcknowledgementStore } from "../store/ack-store";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useSalesOrderStore } from "../store/order-store";
import { paymentInstruments, usePaymentStore } from "../store/payment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import type { PaymentActivity, PaymentInstrumentType, TimelineEvent } from "../types/domain";

type PaymentTab = "overview" | "proofs" | "reconciliation" | "activity";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "proofs", label: "Proofs", icon: FileText },
  { id: "reconciliation", label: "Reconciliation", icon: ShieldCheck },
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

const todayString = () => new Date().toISOString().slice(0, 10);

function isLCInstrument(instrument: PaymentInstrumentType) {
  return instrument.includes("LC") || instrument === "SBLC";
}

function paymentActivityToTimeline(activity: PaymentActivity, users: { id: string; name: string }[]): TimelineEvent {
  return {
    id: activity.id,
    title: activity.title,
    description: activity.description,
    timestamp: activity.timestamp,
    actor: users.find((user) => user.id === activity.actorId)?.name ?? "System",
    visibleTo: ["finance_team", "admin", "sales_manager", "sales_head"],
  };
}

export function PaymentDetailPage() {
  const navigate = useNavigate();
  const { paymentId } = useParams();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<PaymentTab>("overview");
  const [panelOpen, setPanelOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [proofFileName, setProofFileName] = useState("bank-proof.pdf");
  const [proofNote, setProofNote] = useState("Uploaded from payment detail.");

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
  const {
    payments,
    paymentActivities,
    updatePayment,
    addProof,
    requestPartialApproval,
    approvePartialPayment,
    reconcilePayment,
    generateAcknowledgementRequest,
  } = usePaymentStore((state) => ({
    payments: state.payments,
    paymentActivities: state.paymentActivities,
    updatePayment: state.updatePayment,
    addProof: state.addProof,
    requestPartialApproval: state.requestPartialApproval,
    approvePartialPayment: state.approvePartialPayment,
    reconcilePayment: state.reconcilePayment,
    generateAcknowledgementRequest: state.generateAcknowledgementRequest,
  }));
  const { generateAcknowledgement } = useAcknowledgementStore((state) => ({
    generateAcknowledgement: state.generateAcknowledgement,
  }));

  const actorId = actorIdForRole(currentRole, users);
  const payment = payments.find((item) => item.id === paymentId);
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

  const [editForm, setEditForm] = useState({
    instrumentType: payment?.instrumentType ?? ("TT/SWIFT" as PaymentInstrumentType),
    paymentCategory:
      payment?.settlementDetails?.paymentCategory ?? ("Advance (100%)" as "Advance (100%)" | "Advance (30%)" | "Partial" | "LC"),
    amount: payment?.amount ?? 0,
    fxRate: payment?.fxRate ?? 1,
    receiptDate: payment?.settlementDetails?.receiptDate ?? todayString(),
    confirmationDate: payment?.settlementDetails?.confirmationDate ?? todayString(),
    swiftOrUtrRef: payment?.settlementDetails?.swiftOrUtrRef ?? "",
    bankName: payment?.settlementDetails?.bankName ?? "",
    receiptProofFile: payment?.settlementDetails?.receiptProofFile ?? "",
    remarks: payment?.settlementDetails?.remarks ?? "",
    lcNumber: payment?.settlementDetails?.lcNumber ?? "",
    lcIssueDate: payment?.settlementDetails?.lcIssueDate ?? todayString(),
    lcExpiryDate: payment?.settlementDetails?.lcExpiryDate ?? "",
    lcValue: payment?.settlementDetails?.lcValue ? String(payment.settlementDetails.lcValue) : "",
    lcSwiftRef: payment?.settlementDetails?.lcSwiftRef ?? "",
    lcCopyFile: payment?.settlementDetails?.lcCopyFile ?? "",
    lcSwiftCopyFile: payment?.settlementDetails?.lcSwiftCopyFile ?? "",
  });

  const pi = payment ? proformaInvoices.find((item) => item.id === payment.piId) : undefined;
  const customer = pi ? customers.find((item) => item.id === pi.customerId) : undefined;
  const withOrderContext = (path: string) => {
    if (!workflowOrder || /[?&]orderId=/.test(path)) {
      return path;
    }
    return `${path}${path.includes("?") ? "&" : "?"}orderId=${workflowOrder.id}`;
  };
  const paymentMatchesWorkflowOrder = Boolean(
    !workflowOrder ||
      !payment ||
      payment.id === workflowOrder.paymentId ||
      payment.piId === workflowOrder.piId,
  );

  const piTotal = pi ? getPITotal(pi) : 0;
  const paidBeforeCurrent = payment ? getPIPaidAmount(payment.piId, payments.filter((item) => item.id !== payment.id)) : 0;
  const outstandingBeforeCurrent = Math.max(piTotal - paidBeforeCurrent, 0);
  const outstandingAfterCurrent = payment && pi ? getPIOutstanding(pi, payments) : 0;

  const timelineEvents = useMemo(
    () =>
      paymentActivities
        .filter((activity) => activity.paymentId === paymentId)
        .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
        .map((activity) => paymentActivityToTimeline(activity, users)),
    [paymentActivities, paymentId, users],
  );

  if (!payment) {
    return (
      <EmptyState
        title="Payment not found"
        description="This payment may not exist in the current demo state."
        cta={
          <button className={iconButtonPrimaryClass} onClick={() => navigate("/payments")} title="Back to payments" aria-label="Back to payments">
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />
    );
  }

  const canApprovePartial = (currentRole === "finance_team" || currentRole === "admin") && payment.approvalRequired;
  const canReconcile = !payment.approvalRequired && payment.reconciliationStatus !== "Reconciled";
  const paymentLcMode = isLCInstrument(payment.instrumentType) || payment.settlementDetails?.paymentCategory === "LC";
  const editFormLcMode = isLCInstrument(editForm.instrumentType) || editForm.paymentCategory === "LC";

  const runPrimaryWorkflowAction = () => {
    if (canApprovePartial) {
      approvePartialPayment(payment.id, actorId);
      setMessage("Partial payment approved.");
      setActiveTab("reconciliation");
      return;
    }

    if (canReconcile) {
      reconcilePayment(payment.id, actorId);
      setMessage("Reconciliation action applied.");
      setActiveTab("reconciliation");
    }
  };

  const generateAcknowledgementFromPayment = () => {
    if (!pi) {
      setMessage("Linked PI context not available for acknowledgement.");
      return;
    }

    const acknowledgement = generateAcknowledgement({
      paymentId: payment.id,
      paymentRef: payment.paymentRef,
      piId: payment.piId,
      customerId: pi.customerId,
      actorId,
    });
    generateAcknowledgementRequest(payment.id, actorId);
    navigate(withOrderContext(`/acknowledgements/${acknowledgement.id}`));
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
              <Link className="hover:text-slate-700" to={withOrderContext("/payments")}>
                Payments
              </Link>
              <span>/</span>
            </nav>
            <h1 className="text-lg font-semibold leading-tight text-slate-900 sm:text-xl">{payment.paymentRef}</h1>
            <StatusBadge status={payment.reconciliationStatus} />
            <StatusBadge status={payment.partialPayment ? "Partial" : "Posted"} />
            {payment.approvalRequired ? <StatusBadge status="Pending Approval" /> : null}
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            {customer?.displayName ?? "Unknown Customer"} | {payment.instrumentType}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button className={iconButtonClass} onClick={() => navigate(-1)} title="Back" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          {pi ? (
            <button
              className={iconButtonClass}
              onClick={() => navigate(withOrderContext(`/proforma-invoices/${pi.id}`))}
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
      {!paymentMatchesWorkflowOrder && workflowOrder ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Workflow sanity check: this payment is not linked to order {workflowOrder.orderNo}.{" "}
          <button
            className="font-medium text-amber-900 underline"
            onClick={() =>
              navigate(
                workflowOrder.paymentId
                  ? `/payments/${workflowOrder.paymentId}?orderId=${workflowOrder.id}`
                  : `/payments?piId=${workflowOrder.piId}&orderId=${workflowOrder.id}`,
              )
            }
          >
            Open linked payment context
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
                    <p className="mt-1 text-sm text-slate-600">Keep approval, reconciliation, and financial evidence actions here instead of in the header.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {canApprovePartial ? (
                      <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>
                        Approve Partial
                      </button>
                    ) : null}
                    {canReconcile ? (
                      <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>
                        Reconcile Payment
                      </button>
                    ) : null}
                    <button className={secondaryButtonClass} onClick={() => setPanelOpen(true)}>
                      Edit Payment
                    </button>
                    <button
                      className={secondaryButtonClass}
                      onClick={() => {
                        addProof(payment.id, actorId, proofFileName, proofNote);
                        setMessage("Proof metadata uploaded.");
                        setActiveTab("proofs");
                      }}
                    >
                      Upload Proof
                    </button>
                    <button className={primaryButtonClass} onClick={generateAcknowledgementFromPayment}>
                      Generate Ack
                    </button>
                  </div>
                </div>
              </section>

              <SummaryPanel
                title="Payment Overview"
                items={[
                  { label: "Payment Ref", value: payment.paymentRef },
                  { label: "Instrument", value: payment.instrumentType },
                  { label: "Payment Class", value: payment.settlementDetails?.paymentCategory ?? "Not specified" },
                  { label: "Amount", value: `${payment.currency} ${payment.amount.toLocaleString()}` },
                  { label: "Posted At", value: payment.postedAt },
                  { label: "FX Rate", value: payment.fxRate },
                  { label: "Reconciliation", value: payment.reconciliationStatus },
                ]}
              />
              <SummaryPanel
                title={paymentLcMode ? "LC Confirmation Details" : "Advance Receipt Details"}
                items={
                  paymentLcMode
                    ? [
                        { label: "LC Number", value: payment.settlementDetails?.lcNumber ?? "Not provided" },
                        { label: "LC Issue Date", value: payment.settlementDetails?.lcIssueDate ?? "Not provided" },
                        { label: "LC Expiry Date", value: payment.settlementDetails?.lcExpiryDate ?? "Not provided" },
                        {
                          label: "LC Value",
                          value: payment.settlementDetails?.lcValue
                            ? `${payment.currency} ${payment.settlementDetails.lcValue.toLocaleString()}`
                            : "Not provided",
                        },
                        { label: "LC SWIFT Ref", value: payment.settlementDetails?.lcSwiftRef ?? "Not provided" },
                        { label: "LC Copy File", value: payment.settlementDetails?.lcCopyFile ?? "Not provided" },
                        {
                          label: "LC SWIFT File",
                          value: payment.settlementDetails?.lcSwiftCopyFile ?? "Not provided",
                        },
                        {
                          label: "Confirmed On",
                          value: payment.settlementDetails?.confirmationDate ?? "Not provided",
                        },
                        { label: "Remarks", value: payment.settlementDetails?.remarks ?? "Not provided" },
                      ]
                    : [
                        { label: "Receipt Date", value: payment.settlementDetails?.receiptDate ?? "Not provided" },
                        {
                          label: "SWIFT / UTR Ref",
                          value: payment.settlementDetails?.swiftOrUtrRef ?? "Not provided",
                        },
                        { label: "Bank Name", value: payment.settlementDetails?.bankName ?? "Not provided" },
                        {
                          label: "Receipt Proof File",
                          value: payment.settlementDetails?.receiptProofFile ?? "Not provided",
                        },
                        {
                          label: "Confirmed On",
                          value: payment.settlementDetails?.confirmationDate ?? "Not provided",
                        },
                        { label: "Remarks", value: payment.settlementDetails?.remarks ?? "Not provided" },
                      ]
                }
              />
            </div>
          ) : null}

          {activeTab === "proofs" ? (
            <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <h2 className="text-base font-semibold text-slate-900">Proof Metadata</h2>
              <div className="mt-3 space-y-2">
                {payment.proofFiles.map((proof) => (
                  <div key={proof.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2">
                    <p className="text-sm font-medium text-slate-900">{proof.fileName}</p>
                    <p className="text-xs text-slate-600">
                      {proof.uploadedAt} | {users.find((u) => u.id === proof.uploadedBy)?.name ?? proof.uploadedBy}
                    </p>
                    {proof.note ? <p className="text-xs text-slate-500">{proof.note}</p> : null}
                  </div>
                ))}
                {!payment.proofFiles.length ? <p className="text-xs text-slate-500">No proof metadata uploaded yet.</p> : null}
              </div>
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Settlement Attachments</p>
                {!paymentLcMode ? (
                  <p className="mt-1">Receipt file: {payment.settlementDetails?.receiptProofFile || "Not captured"}</p>
                ) : (
                  <div className="mt-1 space-y-1">
                    <p>LC copy: {payment.settlementDetails?.lcCopyFile || "Not captured"}</p>
                    <p>LC SWIFT copy: {payment.settlementDetails?.lcSwiftCopyFile || "Not captured"}</p>
                  </div>
                )}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <input
                  className="rounded border border-slate-300 px-3 py-2 text-sm"
                  value={proofFileName}
                  onChange={(event) => setProofFileName(event.target.value)}
                />
                <input
                  className="rounded border border-slate-300 px-3 py-2 text-sm"
                  value={proofNote}
                  onChange={(event) => setProofNote(event.target.value)}
                />
              </div>
            </section>
          ) : null}

          {activeTab === "reconciliation" ? (
            <div className="space-y-4">
              <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                <div className="flex flex-wrap gap-2">
                  {payment.approvalRequired ? (
                    <button
                      className={secondaryButtonClass}
                      onClick={() => {
                        requestPartialApproval(payment.id, actorId, "Requested from payment detail.");
                        setMessage("Partial approval request sent.");
                      }}
                    >
                      Request Partial Approval
                    </button>
                  ) : null}
                  {canApprovePartial ? (
                    <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>
                      Approve Partial
                    </button>
                  ) : null}
                  {canReconcile ? (
                    <button className={primaryButtonClass} onClick={runPrimaryWorkflowAction}>
                      Reconcile Amount
                    </button>
                  ) : null}
                </div>
              </section>

              <SummaryPanel
                title="Reconciliation"
                items={[
                  { label: "PI Total", value: `${payment.currency} ${piTotal.toLocaleString()}` },
                  { label: "Paid Before This Payment", value: `${payment.currency} ${paidBeforeCurrent.toLocaleString()}` },
                  { label: "Outstanding Before This Payment", value: `${payment.currency} ${outstandingBeforeCurrent.toLocaleString()}` },
                  { label: "Outstanding After This Payment", value: `${payment.currency} ${outstandingAfterCurrent.toLocaleString()}` },
                  { label: "Partial Payment", value: payment.partialPayment ? "Yes" : "No" },
                  { label: "Approval Required", value: payment.approvalRequired ? "Yes" : "No" },
                ]}
              />
            </div>
          ) : null}

          {activeTab === "activity" ? <ActivityTimeline events={timelineEvents} /> : null}
        </section>

        <RightRail title="Linked Context">
          <div className="space-y-2 text-sm">
            <p className="font-medium text-slate-900">Linked PI: {pi?.piNo ?? "N/A"}</p>
            <p className="text-slate-700">Customer: {customer?.displayName ?? "N/A"}</p>
            <p className="text-slate-700">
              {paymentLcMode
                ? `LC Ref: ${payment.settlementDetails?.lcNumber || payment.settlementDetails?.lcSwiftRef || "Pending"}`
                : `SWIFT/UTR: ${payment.settlementDetails?.swiftOrUtrRef || "Pending"}`}
            </p>
            <p className="text-slate-700">
              Outstanding Balance: {payment.currency} {outstandingAfterCurrent.toLocaleString()}
            </p>
          </div>

          <div className="border-t border-slate-200 pt-3">
            <p className="text-sm font-medium text-slate-900">Linked Records</p>
            <div className="mt-2 space-y-2">
              {pi ? (
                <Link
                  className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  to={withOrderContext(`/proforma-invoices/${pi.id}`)}
                >
                  Open Linked PI
                </Link>
              ) : null}
              <Link
                className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                to={withOrderContext(`/lc?paymentId=${payment.id}`)}
              >
                Open LC Cases
              </Link>
              <Link
                className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                to={withOrderContext(`/acknowledgements?paymentId=${payment.id}`)}
              >
                Open Acknowledgements
              </Link>
              <Link
                className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                to={withOrderContext(`/orders/new?piId=${payment.piId}&paymentId=${payment.id}`)}
              >
                Create Order
              </Link>
            </div>
          </div>
        </RightRail>
      </div>

      <SlidePanel open={panelOpen} title="Edit Payment" onClose={() => setPanelOpen(false)}>
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Instrument</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={editForm.instrumentType}
              onChange={(event) =>
                setEditForm((prev) => ({
                  ...prev,
                  instrumentType: event.target.value as PaymentInstrumentType,
                  paymentCategory: isLCInstrument(event.target.value as PaymentInstrumentType) ? "LC" : prev.paymentCategory,
                }))
              }
            >
              {paymentInstruments.map((instrument) => (
                <option key={instrument} value={instrument}>
                  {instrument}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Payment Class</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={editForm.paymentCategory}
              onChange={(event) =>
                setEditForm((prev) => ({
                  ...prev,
                  paymentCategory: event.target.value as "Advance (100%)" | "Advance (30%)" | "Partial" | "LC",
                }))
              }
            >
              <option value="Advance (100%)">Advance (100%)</option>
              <option value="Advance (30%)">Advance (30%)</option>
              <option value="Partial">Partial</option>
              <option value="LC">LC</option>
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Amount</span>
              <input
                type="number"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={editForm.amount}
                onChange={(event) => setEditForm((prev) => ({ ...prev, amount: Number(event.target.value) || 0 }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">FX Rate</span>
              <input
                type="number"
                step="0.01"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={editForm.fxRate}
                onChange={(event) => setEditForm((prev) => ({ ...prev, fxRate: Number(event.target.value) || 1 }))}
              />
            </label>
          </div>
          {!editFormLcMode ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">Receipt Date</span>
                <input
                  type="date"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.receiptDate}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, receiptDate: event.target.value }))}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">SWIFT / UTR Ref</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.swiftOrUtrRef}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, swiftOrUtrRef: event.target.value }))}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">Bank Name</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.bankName}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, bankName: event.target.value }))}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">Receipt Proof File</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.receiptProofFile}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, receiptProofFile: event.target.value }))}
                />
              </label>
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-sm font-medium text-slate-700">Confirmation Date</span>
                <input
                  type="date"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.confirmationDate}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, confirmationDate: event.target.value }))}
                />
              </label>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">LC Number</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.lcNumber}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, lcNumber: event.target.value }))}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">LC Value</span>
                <input
                  type="number"
                  min={0}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.lcValue}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, lcValue: event.target.value }))}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">LC Issue Date</span>
                <input
                  type="date"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.lcIssueDate}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, lcIssueDate: event.target.value }))}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">LC Expiry Date</span>
                <input
                  type="date"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.lcExpiryDate}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, lcExpiryDate: event.target.value }))}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">LC SWIFT Ref</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.lcSwiftRef}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, lcSwiftRef: event.target.value }))}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">Confirmation Date</span>
                <input
                  type="date"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.confirmationDate}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, confirmationDate: event.target.value }))}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">LC Copy File</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.lcCopyFile}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, lcCopyFile: event.target.value }))}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">LC SWIFT File</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.lcSwiftCopyFile}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, lcSwiftCopyFile: event.target.value }))}
                />
              </label>
            </div>
          )}
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Remarks</span>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={editForm.remarks}
              onChange={(event) => setEditForm((prev) => ({ ...prev, remarks: event.target.value }))}
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              onClick={() => setPanelOpen(false)}
            >
              Cancel
            </button>
            <button
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
              onClick={() => {
                updatePayment(payment.id, {
                  instrumentType: editForm.instrumentType,
                  amount: editForm.amount,
                  fxRate: editForm.fxRate,
                  settlementDetails: {
                    paymentCategory: editFormLcMode ? "LC" : editForm.paymentCategory,
                    receiptDate: editForm.receiptDate || undefined,
                    confirmationDate: editForm.confirmationDate || undefined,
                    swiftOrUtrRef: editForm.swiftOrUtrRef || undefined,
                    bankName: editForm.bankName || undefined,
                    receiptProofFile: editForm.receiptProofFile || undefined,
                    remarks: editForm.remarks || undefined,
                    lcNumber: editForm.lcNumber || undefined,
                    lcIssueDate: editForm.lcIssueDate || undefined,
                    lcExpiryDate: editForm.lcExpiryDate || undefined,
                    lcValue: editForm.lcValue ? Number(editForm.lcValue) : undefined,
                    lcSwiftRef: editForm.lcSwiftRef || undefined,
                    lcCopyFile: editForm.lcCopyFile || undefined,
                    lcSwiftCopyFile: editForm.lcSwiftCopyFile || undefined,
                  },
                });
                setPanelOpen(false);
                setMessage("Payment updated.");
              }}
            >
              Save Changes
            </button>
          </div>
        </div>
      </SlidePanel>
    </div>
  );
}
