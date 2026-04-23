import { useMemo, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { PageHeader } from "../components/shared/PageHeader";
import { useDemoStore } from "../store/demo-store";
import { useLCStore } from "../store/lc-store";
import { usePaymentStore } from "../store/payment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";

const todayString = () => new Date().toISOString().slice(0, 10);

export function LCBuilderPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedPaymentId = searchParams.get("paymentId") ?? "";
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const currentRole = useDemoStore((state) => state.currentRole);

  const { payments } = usePaymentStore((state) => ({ payments: state.payments }));
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({ proformaInvoices: state.proformaInvoices }));
  const { createLCCase } = useLCStore((state) => ({
    createLCCase: state.createLCCase,
  }));

  const workflowOrder = useMemo(() => {
    if (!workflowModeEnabled) {
      return undefined;
    }
    const candidate = searchParams.get("orderId") ?? workflowOrderId;
    return candidate ? { id: candidate } : undefined;
  }, [searchParams, workflowModeEnabled, workflowOrderId]);

  const withOrderContext = (path: string) => {
    if (!workflowOrder?.id) {
      return path;
    }
    return `${path}${path.includes("?") ? "&" : "?"}orderId=${encodeURIComponent(workflowOrder.id)}`;
  };

  const eligiblePayments = useMemo(() => {
    const base = payments.filter((p) => p.instrumentType.includes("LC") || p.instrumentType === "SBLC");
    return base.length ? base : payments;
  }, [payments]);

  const paymentById = useMemo(() => eligiblePayments.reduce<Record<string, (typeof eligiblePayments)[number]>>((acc, p) => {
    acc[p.id] = p;
    return acc;
  }, {}), [eligiblePayments]);

  const piById = useMemo(
    () => proformaInvoices.reduce<Record<string, (typeof proformaInvoices)[number]>>((acc, pi) => ({ ...acc, [pi.id]: pi }), {}),
    [proformaInvoices],
  );

  const initialPayment = eligiblePayments.find((p) => p.id === preselectedPaymentId) ?? eligiblePayments[0];

  const [paymentId, setPaymentId] = useState(initialPayment?.id ?? "");
  const linkedPayment = paymentById[paymentId];

  const [draft, setDraft] = useState(() => ({
    issuingBank: "",
    expiryDate: linkedPayment?.settlementDetails?.lcExpiryDate ?? "",
    lcNumber: linkedPayment?.settlementDetails?.lcNumber ?? "",
    issueDate: linkedPayment?.settlementDetails?.lcIssueDate ?? todayString(),
    swiftRef: linkedPayment?.settlementDetails?.lcSwiftRef ?? "",
    confirmedDate: linkedPayment?.settlementDetails?.confirmationDate ?? todayString(),
    terms: "LC at Sight",
    lcCopyFile: linkedPayment?.settlementDetails?.lcCopyFile ?? "",
    swiftCopyFile: linkedPayment?.settlementDetails?.lcSwiftCopyFile ?? "",
  }));

  const actorId = currentRole === "finance_team" ? "usr-fin-01" : "usr-sales-01";

  const onSave = () => {
    if (!linkedPayment) {
      return;
    }
    const pi = piById[linkedPayment.piId];
    if (!pi) {
      return;
    }
    const lcCase = createLCCase({
      paymentId,
      paymentRef: linkedPayment.paymentRef,
      piId: linkedPayment.piId,
      customerId: pi.customerId,
      amount: linkedPayment.amount,
      currency: linkedPayment.currency,
      issuingBank: draft.issuingBank,
      expiryDate: draft.expiryDate,
      terms: draft.terms,
      referenceDetails: {
        lcNumber: draft.lcNumber.trim() || undefined,
        issueDate: draft.issueDate || undefined,
        swiftRef: draft.swiftRef.trim() || undefined,
        confirmedDate: draft.confirmedDate || undefined,
        lcCopyFile: draft.lcCopyFile.trim() || undefined,
        swiftCopyFile: draft.swiftCopyFile.trim() || undefined,
      },
      actorId,
    });
    navigate(withOrderContext(`/lc/${lcCase.id}`));
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="New LC Case"
        subtitle="Link an LC case to payment context, capture references, and initialize milestone tracking."
        primaryAction={
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-3 text-sm font-medium text-white transition hover:bg-slate-800"
            onClick={onSave}
            title="Create LC case"
            aria-label="Create LC case"
          >
            <Check className="h-4 w-4" />
            Save
          </button>
        }
        secondaryActions={
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onClick={() => navigate(-1)}
            title="Back"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        }
      />

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-panel">
        <div className="grid gap-4 lg:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Payment reference</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={paymentId}
              onChange={(e) => {
                const next = e.target.value;
                const p = paymentById[next];
                setPaymentId(next);
                setDraft((prev) => ({
                  ...prev,
                  lcNumber: p?.settlementDetails?.lcNumber ?? prev.lcNumber,
                  issueDate: p?.settlementDetails?.lcIssueDate ?? prev.issueDate,
                  expiryDate: p?.settlementDetails?.lcExpiryDate ?? prev.expiryDate,
                  swiftRef: p?.settlementDetails?.lcSwiftRef ?? prev.swiftRef,
                  confirmedDate: p?.settlementDetails?.confirmationDate ?? prev.confirmedDate,
                  lcCopyFile: p?.settlementDetails?.lcCopyFile ?? prev.lcCopyFile,
                  swiftCopyFile: p?.settlementDetails?.lcSwiftCopyFile ?? prev.swiftCopyFile,
                }));
              }}
            >
              {eligiblePayments.map((p) => {
                const pi = piById[p.piId];
                return (
                  <option key={p.id} value={p.id}>
                    {p.paymentRef} | {pi?.piNo ?? "N/A"} | {p.instrumentType}
                  </option>
                );
              })}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Issuing bank</span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={draft.issuingBank}
              onChange={(e) => setDraft((prev) => ({ ...prev, issuingBank: e.target.value }))}
              placeholder="e.g. HDFC Bank"
            />
          </label>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">LC number</span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={draft.lcNumber}
              onChange={(e) => setDraft((prev) => ({ ...prev, lcNumber: e.target.value }))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Issue date</span>
            <input
              type="date"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={draft.issueDate}
              onChange={(e) => setDraft((prev) => ({ ...prev, issueDate: e.target.value }))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Expiry date</span>
            <input
              type="date"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={draft.expiryDate}
              onChange={(e) => setDraft((prev) => ({ ...prev, expiryDate: e.target.value }))}
            />
          </label>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">SWIFT reference</span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={draft.swiftRef}
              onChange={(e) => setDraft((prev) => ({ ...prev, swiftRef: e.target.value }))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Confirmed date</span>
            <input
              type="date"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={draft.confirmedDate}
              onChange={(e) => setDraft((prev) => ({ ...prev, confirmedDate: e.target.value }))}
            />
          </label>
          <label className="block space-y-1 lg:col-span-2">
            <span className="text-sm font-medium text-slate-700">Terms</span>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={draft.terms}
              onChange={(e) => setDraft((prev) => ({ ...prev, terms: e.target.value }))}
            />
          </label>
        </div>
      </section>
    </div>
  );
}

