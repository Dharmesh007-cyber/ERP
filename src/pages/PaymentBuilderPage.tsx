import { useMemo, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { PageHeader } from "../components/shared/PageHeader";
import { getPIOutstanding, getPITotal } from "../lib/pi-finance";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useSalesOrderStore } from "../store/order-store";
import { paymentInstruments, usePaymentStore } from "../store/payment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import type { PaymentInstrumentType } from "../types/domain";

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-fin-01";
}

const todayString = () => new Date().toISOString().slice(0, 10);

function isLCInstrument(instrument: PaymentInstrumentType) {
  return instrument.includes("LC") || instrument === "SBLC";
}

export function PaymentBuilderPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedPiId = searchParams.get("piId") ?? "";
  const currentRole = useDemoStore((state) => state.currentRole);
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);

  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({ proformaInvoices: state.proformaInvoices }));
  const { payments, createPayment } = usePaymentStore((state) => ({
    payments: state.payments,
    createPayment: state.createPayment,
  }));
  const { salesOrders } = useSalesOrderStore((state) => ({ salesOrders: state.salesOrders }));

  const actorId = actorIdForRole(currentRole, users);
  const workflowOrder = useMemo(() => {
    if (!workflowModeEnabled) {
      return undefined;
    }
    const candidate = searchParams.get("orderId") ?? workflowOrderId;
    if (!candidate) {
      return undefined;
    }
    const normalized = candidate.toLowerCase();
    return salesOrders.find((order) => order.id.toLowerCase() === normalized || order.orderNo.toLowerCase() === normalized);
  }, [salesOrders, searchParams, workflowModeEnabled, workflowOrderId]);

  const withOrderContext = (path: string) => {
    if (!workflowOrder) {
      return path;
    }
    return `${path}${path.includes("?") ? "&" : "?"}orderId=${encodeURIComponent(workflowOrder.id)}`;
  };

  const eligiblePIs = useMemo(() => {
    const base = proformaInvoices.filter((pi) => pi.status !== "Draft");
    if (!workflowOrder) {
      return base;
    }
    return base.filter((pi) => pi.id === workflowOrder.piId);
  }, [proformaInvoices, workflowOrder]);

  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, c) => ({ ...acc, [c.id]: c.displayName }), {}),
    [customers],
  );
  const customerByPIId = useMemo(() => {
    const byId = new Map(customers.map((c) => [c.id, c] as const));
    return eligiblePIs.reduce<Record<string, string>>((acc, pi) => {
      acc[pi.id] = byId.get(pi.customerId)?.displayName ?? "Unknown";
      return acc;
    }, {});
  }, [customers, eligiblePIs]);

  const initialPI = eligiblePIs.find((pi) => pi.id === preselectedPiId) ?? eligiblePIs[0];
  const [piId, setPiId] = useState(initialPI?.id ?? "");
  const selectedPI = eligiblePIs.find((pi) => pi.id === piId);
  const selectedPIOutstanding = selectedPI ? getPIOutstanding(selectedPI, payments) : 0;

  const [newPayment, setNewPayment] = useState(() => {
    const pi = initialPI;
    return {
      piId: pi?.id ?? "",
      instrumentType: "TT/SWIFT" as PaymentInstrumentType,
      paymentCategory: "Advance (100%)" as "Advance (100%)" | "Advance (30%)" | "Partial" | "LC",
      amount: pi ? getPIOutstanding(pi, payments) : 0,
      fxRate: 1,
      receiptDate: todayString(),
      confirmationDate: todayString(),
      swiftOrUtrRef: "",
      bankName: "",
      receiptProofFile: "",
      remarks: "",
      lcNumber: "",
      lcIssueDate: todayString(),
      lcExpiryDate: "",
      lcValue: "",
      lcSwiftRef: "",
      lcCopyFile: "",
      lcSwiftCopyFile: "",
    };
  });

  const paymentModeIsLc = isLCInstrument(newPayment.instrumentType);

  const onSave = () => {
    if (!selectedPI) {
      return;
    }
    const payment = createPayment({
      piId: selectedPI.id,
      instrumentType: newPayment.instrumentType,
      amount: Number(newPayment.amount) || 0,
      currency: selectedPI.currency,
      fxRate: Number(newPayment.fxRate) || 1,
      settlementDetails: {
        paymentCategory: newPayment.paymentCategory,
        receiptDate: newPayment.receiptDate || undefined,
        confirmationDate: newPayment.confirmationDate || undefined,
        swiftOrUtrRef: newPayment.swiftOrUtrRef.trim() || undefined,
        bankName: newPayment.bankName.trim() || undefined,
        receiptProofFile: newPayment.receiptProofFile.trim() || undefined,
        remarks: newPayment.remarks.trim() || undefined,
        lcNumber: newPayment.lcNumber.trim() || undefined,
        lcIssueDate: newPayment.lcIssueDate || undefined,
        lcExpiryDate: newPayment.lcExpiryDate || undefined,
        lcValue: newPayment.lcValue ? Number(newPayment.lcValue) : undefined,
        lcSwiftRef: newPayment.lcSwiftRef.trim() || undefined,
        lcCopyFile: newPayment.lcCopyFile.trim() || undefined,
        lcSwiftCopyFile: newPayment.lcSwiftCopyFile.trim() || undefined,
      },
      createdBy: actorId,
      outstandingAmount: selectedPIOutstanding || getPITotal(selectedPI),
    });
    navigate(withOrderContext(`/payments/${payment.id}`));
  };

  const piCustomer = selectedPI ? customerById[selectedPI.customerId] ?? "Unknown" : "—";

  return (
    <div className="space-y-4">
      <PageHeader
        title="New Payment"
        subtitle={selectedPI ? `PI ${selectedPI.piNo} | ${piCustomer} | ${selectedPI.currency}` : "Create a new payment record."}
        primaryAction={
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-3 text-sm font-medium text-white transition hover:bg-slate-800"
            onClick={onSave}
            title="Post payment"
            aria-label="Post payment"
          >
            <Check className="h-4 w-4" />
            Post Payment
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
            <span className="text-sm font-medium text-slate-700">Proforma Invoice</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={newPayment.piId}
              onChange={(event) => {
                const nextPi = eligiblePIs.find((pi) => pi.id === event.target.value);
                setPiId(event.target.value);
                setNewPayment((prev) => ({
                  ...prev,
                  piId: event.target.value,
                  amount: nextPi ? getPIOutstanding(nextPi, payments) : prev.amount,
                }));
              }}
            >
              {eligiblePIs.map((pi) => (
                <option key={pi.id} value={pi.id}>
                  {pi.piNo} | {customerByPIId[pi.id]} | {pi.currency}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Instrument</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={newPayment.instrumentType}
              onChange={(event) =>
                setNewPayment((prev) => ({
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
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Payment class</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={newPayment.paymentCategory}
              onChange={(event) =>
                setNewPayment((prev) => ({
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
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Amount</span>
            <input
              type="number"
              min={0}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={newPayment.amount}
              onChange={(event) => setNewPayment((prev) => ({ ...prev, amount: Number(event.target.value) || 0 }))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">FX rate</span>
            <input
              type="number"
              min={0}
              step="0.01"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={newPayment.fxRate}
              onChange={(event) => setNewPayment((prev) => ({ ...prev, fxRate: Number(event.target.value) || 1 }))}
            />
          </label>
        </div>

        {!paymentModeIsLc ? (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Receipt date</span>
              <input
                type="date"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newPayment.receiptDate}
                onChange={(event) => setNewPayment((prev) => ({ ...prev, receiptDate: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">SWIFT / UTR ref</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newPayment.swiftOrUtrRef}
                onChange={(event) => setNewPayment((prev) => ({ ...prev, swiftOrUtrRef: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Bank name</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newPayment.bankName}
                onChange={(event) => setNewPayment((prev) => ({ ...prev, bankName: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Receipt proof file</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newPayment.receiptProofFile}
                onChange={(event) => setNewPayment((prev) => ({ ...prev, receiptProofFile: event.target.value }))}
                placeholder="e.g. swift-confirmation.pdf"
              />
            </label>
            <label className="block space-y-1 lg:col-span-2">
              <span className="text-sm font-medium text-slate-700">Remarks</span>
              <textarea
                rows={3}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newPayment.remarks}
                onChange={(event) => setNewPayment((prev) => ({ ...prev, remarks: event.target.value }))}
              />
            </label>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">LC number</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newPayment.lcNumber}
                onChange={(event) => setNewPayment((prev) => ({ ...prev, lcNumber: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">LC value</span>
              <input
                type="number"
                min={0}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newPayment.lcValue}
                onChange={(event) => setNewPayment((prev) => ({ ...prev, lcValue: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Issue date</span>
              <input
                type="date"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newPayment.lcIssueDate}
                onChange={(event) => setNewPayment((prev) => ({ ...prev, lcIssueDate: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Expiry date</span>
              <input
                type="date"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newPayment.lcExpiryDate}
                onChange={(event) => setNewPayment((prev) => ({ ...prev, lcExpiryDate: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">LC SWIFT ref</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newPayment.lcSwiftRef}
                onChange={(event) => setNewPayment((prev) => ({ ...prev, lcSwiftRef: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Remarks</span>
              <textarea
                rows={3}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newPayment.remarks}
                onChange={(event) => setNewPayment((prev) => ({ ...prev, remarks: event.target.value }))}
              />
            </label>
          </div>
        )}
      </section>
    </div>
  );
}

