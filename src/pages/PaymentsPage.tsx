import { useMemo, useState } from "react";
import { Download, Funnel, Plus } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { NextStageLinkCard } from "../components/shared/NextStageLinkCard";
import { PageHeader } from "../components/shared/PageHeader";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
import { getPIOutstanding, getPITotal } from "../lib/pi-finance";
import { useAcknowledgementStore } from "../store/ack-store";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useSalesOrderStore } from "../store/order-store";
import { paymentInstruments, usePaymentStore } from "../store/payment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import type { Payment, PaymentInstrumentType } from "../types/domain";

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-fin-01";
}

export function PaymentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedPiId = searchParams.get("piId") ?? "";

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
  const { payments, createPayment } = usePaymentStore((state) => ({
    payments: state.payments,
    createPayment: state.createPayment,
  }));
  const { acknowledgements } = useAcknowledgementStore((state) => ({
    acknowledgements: state.acknowledgements,
  }));
  const actorId = actorIdForRole(currentRole, users);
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
  const withOrderContext = (path: string) =>
    workflowOrder ? `${path}${path.includes("?") ? "&" : "?"}orderId=${workflowOrder.id}` : path;

  const eligiblePIs = useMemo(
    () =>
      proformaInvoices.filter(
        (pi) =>
          ["Approved", "Sent", "Accepted"].includes(pi.status) &&
          (!workflowOrder || pi.id === workflowOrder.piId),
      ),
    [proformaInvoices, workflowOrder],
  );

  const initialPI =
    (workflowOrder ? eligiblePIs.find((pi) => pi.id === workflowOrder.piId) : undefined) ??
    eligiblePIs.find((pi) => pi.id === preselectedPiId) ??
    eligiblePIs[0];
  const initialPiId = initialPI?.id ?? "";
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [instrumentFilter, setInstrumentFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(Boolean(preselectedPiId));
  const [message, setMessage] = useState("");

  const [newPayment, setNewPayment] = useState({
    piId: initialPiId,
    instrumentType: "TT/SWIFT" as PaymentInstrumentType,
    amount: initialPI ? getPITotal(initialPI) : 0,
    fxRate: 1,
  });

  const selectedPI = eligiblePIs.find((pi) => pi.id === newPayment.piId);
  const selectedPIOutstanding = selectedPI ? getPIOutstanding(selectedPI, payments) : 0;

  const piById = useMemo(
    () => proformaInvoices.reduce<Record<string, string>>((acc, pi) => ({ ...acc, [pi.id]: pi.piNo }), {}),
    [proformaInvoices],
  );
  const customerByPIId = useMemo(
    () =>
      proformaInvoices.reduce<Record<string, string>>((acc, pi) => {
        acc[pi.id] = customers.find((customer) => customer.id === pi.customerId)?.displayName ?? "Unknown Customer";
        return acc;
      }, {}),
    [customers, proformaInvoices],
  );
  const acknowledgementByPaymentId = useMemo(
    () =>
      acknowledgements.reduce<Record<string, (typeof acknowledgements)[number]>>(
        (acc, acknowledgement) => {
          const existing = acc[acknowledgement.paymentId];
          if (!existing || acknowledgement.updatedAt > existing.updatedAt) {
            acc[acknowledgement.paymentId] = acknowledgement;
          }
          return acc;
        },
        {},
      ),
    [acknowledgements],
  );
  const customerOptions = useMemo(
    () => ["all", ...Array.from(new Set(payments.map((payment) => customerByPIId[payment.piId]).filter(Boolean)))],
    [customerByPIId, payments],
  );

  const filteredPayments = useMemo(
    () =>
      payments.filter((payment) => {
        if (
          workflowOrder &&
          payment.id !== workflowOrder.paymentId &&
          payment.piId !== workflowOrder.piId
        ) {
          return false;
        }
        const term = search.toLowerCase();
        const piNo = piById[payment.piId]?.toLowerCase() ?? "";
        const customerName = customerByPIId[payment.piId]?.toLowerCase() ?? "";
        const matchesSearch =
          !term ||
          payment.paymentRef.toLowerCase().includes(term) ||
          payment.instrumentType.toLowerCase().includes(term) ||
          piNo.includes(term) ||
          customerName.includes(term);
        const matchesStatus = statusFilter === "all" || payment.reconciliationStatus === statusFilter;
        const matchesInstrument = instrumentFilter === "all" || payment.instrumentType === instrumentFilter;
        const matchesCustomer =
          workflowOrder ? true : customerFilter === "all" || customerByPIId[payment.piId] === customerFilter;
        return matchesSearch && matchesStatus && matchesInstrument && matchesCustomer;
      }),
    [customerByPIId, customerFilter, instrumentFilter, payments, piById, search, statusFilter, workflowOrder],
  );

  const exceptionPayments = payments.filter((payment) => payment.partialPayment && payment.approvalRequired);

  const kpis = useMemo(
    () => [
      {
        id: "pay-kpi-1",
        label: "Total Payments",
        value: String(payments.length),
        delta: "+2 this week",
        trend: "up" as const,
      },
      {
        id: "pay-kpi-2",
        label: "Reconciled",
        value: String(payments.filter((payment) => payment.reconciliationStatus === "Reconciled").length),
        delta: "+1",
        trend: "up" as const,
      },
      {
        id: "pay-kpi-3",
        label: "Partial Payments",
        value: String(payments.filter((payment) => payment.partialPayment).length),
        delta: "Stable",
        trend: "flat" as const,
      },
      {
        id: "pay-kpi-4",
        label: "Approval Needed",
        value: String(exceptionPayments.length),
        delta: exceptionPayments.length ? "Attention" : "Clear",
        trend: exceptionPayments.length ? ("up" as const) : ("flat" as const),
      },
    ],
    [exceptionPayments.length, payments],
  );

  const activeFilterCount = useMemo(
    () =>
      Number(search.trim().length > 0) +
      Number(statusFilter !== "all") +
      Number(instrumentFilter !== "all") +
      Number(!workflowOrder && customerFilter !== "all"),
    [customerFilter, instrumentFilter, search, statusFilter, workflowOrder],
  );

  const columns: DataColumn<Payment>[] = [
    {
      key: "ref",
      header: "Payment Ref",
      render: (payment) => (
        <button
          className="font-medium text-indigo-700 hover:underline"
          onClick={() => navigate(withOrderContext(`/payments/${payment.id}`))}
        >
          {payment.paymentRef}
        </button>
      ),
    },
    { key: "pi", header: "PI", render: (payment) => piById[payment.piId] ?? "Unknown PI" },
    { key: "customer", header: "Customer", render: (payment) => customerByPIId[payment.piId] ?? "Unknown Customer" },
    { key: "instrument", header: "Instrument", render: (payment) => payment.instrumentType },
    {
      key: "amount",
      header: "Amount",
      render: (payment) => `${payment.currency} ${payment.amount.toLocaleString()}`,
    },
    {
      key: "partial",
      header: "Partial",
      render: (payment) => <StatusBadge status={payment.partialPayment ? "Partial" : "Posted"} />,
    },
    {
      key: "status",
      header: "Reconciliation",
      render: (payment) => <StatusBadge status={payment.reconciliationStatus} />,
    },
    {
      key: "actions",
      header: "Action",
      className: "w-48",
      render: (payment) => {
        const nextAcknowledgement = acknowledgementByPaymentId[payment.id];
        const converted = Boolean(nextAcknowledgement);
        const readyForConversion =
          !nextAcknowledgement &&
          !payment.approvalRequired &&
          payment.reconciliationStatus !== "Draft" &&
          payment.reconciliationStatus !== "Pending Approval";
        return (
          readyForConversion ? (
            <button
              className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              onClick={(event) => {
                event.stopPropagation();
                navigate(withOrderContext(`/acknowledgements?paymentId=${payment.id}`));
              }}
            >
              Create Acknowledgement
            </button>
          ) : converted && nextAcknowledgement ? (
            <NextStageLinkCard
              label="Acknowledgement"
              itemId={nextAcknowledgement.ackNo}
              onClick={() => navigate(withOrderContext(`/acknowledgements/${nextAcknowledgement.id}`))}
            />
          ) : (
            <span className="text-xs font-medium text-slate-500">Locked</span>
          )
        );
      },
    },
  ];

  const onCreatePayment = () => {
    if (!selectedPI) {
      setMessage("Select a PI before posting payment.");
      return;
    }
    if (newPayment.amount <= 0) {
      setMessage("Payment amount must be greater than zero.");
      return;
    }

    const payment = createPayment({
      piId: selectedPI.id,
      instrumentType: newPayment.instrumentType,
      amount: newPayment.amount,
      currency: selectedPI.currency,
      fxRate: newPayment.fxRate,
      createdBy: actorId,
      outstandingAmount: selectedPIOutstanding || getPITotal(selectedPI),
    });
    setPanelOpen(false);
    setMessage(`${payment.paymentRef} posted.`);
    navigate(withOrderContext(`/payments/${payment.id}`));
  };

  const openNewPanel = () => {
    const defaultPI = eligiblePIs[0];
    setNewPayment({
      piId: defaultPI?.id ?? "",
      instrumentType: "TT/SWIFT",
      amount: defaultPI ? getPIOutstanding(defaultPI, payments) : 0,
      fxRate: 1,
    });
    setPanelOpen(true);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Payments"
        subtitle="Review payment status and move reconciled payments to acknowledgement."
        secondaryActions={
          <>
            <button
              type="button"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                filtersOpen
                  ? "border-slate-900 bg-slate-900 text-white hover:bg-slate-800"
                  : "border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
              onClick={() => setFiltersOpen((previous) => !previous)}
              title={`Toggle filters${activeFilterCount ? ` (${activeFilterCount} active)` : ""}`}
              aria-label={`Toggle filters${activeFilterCount ? ` (${activeFilterCount} active)` : ""}`}
            >
              <Funnel className="h-4 w-4" />
            </button>
            <button
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50"
              onClick={() => setMessage(`Exported ${filteredPayments.length} payment rows (demo action).`)}
              title="Export payment list"
              aria-label="Export payment list"
            >
              <Download className="h-4 w-4" />
            </button>
          </>
        }
        primaryAction={
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800"
            onClick={openNewPanel}
            title="New payment"
            aria-label="New payment"
          >
            <Plus className="h-4 w-4" />
          </button>
        }
      />

      {exceptionPayments.length ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {exceptionPayments.length} partial payment(s) require approval before reconciliation.
        </div>
      ) : null}
      {workflowOrder ? (
        <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm text-cyan-900">
          Workflow context: {workflowOrder.orderNo}. Showing only linked payments.
        </div>
      ) : null}

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {kpis.map((metric) => (
          <KpiCard key={metric.id} metric={metric} />
        ))}
      </section>

      {filtersOpen ? (
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by payment ref, PI, customer or instrument"
          filters={[
            {
              id: "status",
              label: "Reconciliation",
              value: statusFilter,
              onChange: setStatusFilter,
              options: [
                { label: "All States", value: "all" },
                { label: "Draft", value: "Draft" },
                { label: "Pending Approval", value: "Pending Approval" },
                { label: "Posted", value: "Posted" },
                { label: "Partial", value: "Partial" },
                { label: "Reconciled", value: "Reconciled" },
                { label: "Exception", value: "Exception" },
              ],
            },
            {
              id: "instrument",
              label: "Instrument",
              value: instrumentFilter,
              onChange: setInstrumentFilter,
              options: [{ label: "All Instruments", value: "all" }, ...paymentInstruments.map((i) => ({ label: i, value: i }))],
            },
            ...(!workflowOrder
              ? [
                  {
                    id: "customer",
                    label: "Customer",
                    value: customerFilter,
                    onChange: setCustomerFilter,
                    options: customerOptions.map((customer) => ({
                      label: customer === "all" ? "All Customers" : customer,
                      value: customer,
                    })),
                  },
                ]
              : []),
          ]}
        />
      ) : null}

      <DataTable columns={columns} rows={filteredPayments} rowKey={(payment) => payment.id} />

      <SlidePanel
        open={panelOpen}
        title="Record Payment"
        description="Create payment linked to a PI and track proof/reconciliation states."
        onClose={() => setPanelOpen(false)}
      >
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Proforma Invoice</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={newPayment.piId}
              onChange={(event) => {
                const nextPi = eligiblePIs.find((pi) => pi.id === event.target.value);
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
          <div className="grid gap-3 sm:grid-cols-2">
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
              <span className="text-sm font-medium text-slate-700">FX Rate</span>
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
          {selectedPI ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              <p>
                PI Total: {selectedPI.currency} {getPITotal(selectedPI).toLocaleString()}
              </p>
              <p>
                Outstanding Before Posting: {selectedPI.currency} {selectedPIOutstanding.toLocaleString()}
              </p>
              {newPayment.amount < selectedPIOutstanding ? (
                <p className="mt-1 text-amber-700">Partial payment detected. Approval will be required.</p>
              ) : null}
            </div>
          ) : null}
          <div className="flex justify-end gap-2">
            <button
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              onClick={() => setPanelOpen(false)}
            >
              Cancel
            </button>
            <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white" onClick={onCreatePayment}>
              Post Payment
            </button>
          </div>
        </div>
      </SlidePanel>
    </div>
  );
}
