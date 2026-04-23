import { useMemo, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { PageHeader } from "../components/shared/PageHeader";
import { useAcknowledgementStore } from "../store/ack-store";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { usePaymentStore } from "../store/payment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-fin-01";
}

export function AcknowledgementBuilderPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedPaymentId = searchParams.get("paymentId") ?? "";
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const currentRole = useDemoStore((state) => state.currentRole);

  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const { payments, generateAcknowledgementRequest } = usePaymentStore((state) => ({
    payments: state.payments,
    generateAcknowledgementRequest: state.generateAcknowledgementRequest,
  }));
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({ proformaInvoices: state.proformaInvoices }));
  const { createAcknowledgement } = useAcknowledgementStore((state) => ({
    createAcknowledgement: state.generateAcknowledgement,
  }));

  const actorId = actorIdForRole(currentRole, users);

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

  const paymentById = useMemo(
    () => payments.reduce<Record<string, (typeof payments)[number]>>((acc, p) => ({ ...acc, [p.id]: p }), {}),
    [payments],
  );
  const piById = useMemo(
    () => proformaInvoices.reduce<Record<string, (typeof proformaInvoices)[number]>>((acc, pi) => ({ ...acc, [pi.id]: pi }), {}),
    [proformaInvoices],
  );
  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, c) => ({ ...acc, [c.id]: c.displayName }), {}),
    [customers],
  );

  const eligiblePayments = useMemo(() => payments.filter((p) => p.reconciliationStatus !== "Draft"), [payments]);
  const initialPaymentId = eligiblePayments.find((p) => p.id === preselectedPaymentId)?.id ?? eligiblePayments[0]?.id ?? "";
  const [paymentId, setPaymentId] = useState(initialPaymentId);

  const selectedPayment = paymentById[paymentId];
  const selectedPI = selectedPayment ? piById[selectedPayment.piId] : undefined;
  const selectedCustomer = selectedPI ? customerById[selectedPI.customerId] ?? "Unknown" : "—";

  const onSave = () => {
    if (!selectedPayment || !selectedPI) {
      return;
    }

    const acknowledgement = createAcknowledgement({
      paymentId,
      paymentRef: selectedPayment.paymentRef,
      piId: selectedPI.id,
      customerId: selectedPI.customerId,
      actorId,
    });
    generateAcknowledgementRequest(selectedPayment.id, actorId);
    navigate(withOrderContext(`/acknowledgements/${acknowledgement.id}`));
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="New Receipt Acknowledgement"
        subtitle={selectedPayment ? `${selectedPayment.paymentRef} | ${selectedCustomer}` : "Generate from a linked payment."}
        primaryAction={
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-3 text-sm font-medium text-white transition hover:bg-slate-800"
            onClick={onSave}
            title="Generate acknowledgement"
            aria-label="Generate acknowledgement"
          >
            <Check className="h-4 w-4" />
            Generate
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
              onChange={(e) => setPaymentId(e.target.value)}
            >
              {eligiblePayments.map((p) => {
                const pi = piById[p.piId];
                return (
                  <option key={p.id} value={p.id}>
                    {p.paymentRef} | {pi?.piNo ?? "N/A"} | {p.currency} {p.amount.toLocaleString()}
                  </option>
                );
              })}
            </select>
          </label>
        </div>

        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          {selectedPayment && selectedPI ? (
            <>
              <p>Payment: {selectedPayment.paymentRef}</p>
              <p>
                Amount: {selectedPayment.currency} {selectedPayment.amount.toLocaleString()}
              </p>
              <p>PI: {selectedPI.piNo}</p>
              <p>Customer: {selectedCustomer}</p>
            </>
          ) : (
            <p>Select a payment to preview acknowledgement context.</p>
          )}
        </div>

      </section>
    </div>
  );
}

