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
import { useAcknowledgementStore } from "../store/ack-store";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useFulfilmentStore } from "../store/fulfilment-store";
import { usePaymentStore } from "../store/payment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import { useSalesOrderStore } from "../store/order-store";
import type { Acknowledgement } from "../types/domain";

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-fin-01";
}

export function AcknowledgementsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedPaymentId = searchParams.get("paymentId") ?? "";

  const currentRole = useDemoStore((state) => state.currentRole);
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const { salesOrders } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
  }));
  const { fulfilmentTasks } = useFulfilmentStore((state) => ({
    fulfilmentTasks: state.fulfilmentTasks,
  }));
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({
    proformaInvoices: state.proformaInvoices,
  }));
  const { payments, generateAcknowledgementRequest } = usePaymentStore((state) => ({
    payments: state.payments,
    generateAcknowledgementRequest: state.generateAcknowledgementRequest,
  }));
  const { acknowledgements, generateAcknowledgement } =
    useAcknowledgementStore((state) => ({
      acknowledgements: state.acknowledgements,
      generateAcknowledgement: state.generateAcknowledgement,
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
  const eligiblePayments = useMemo(
    () =>
      payments.filter(
        (payment) =>
          !workflowOrder || payment.id === workflowOrder.paymentId || payment.piId === workflowOrder.piId,
      ),
    [payments, workflowOrder],
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [ledgerFilter, setLedgerFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [message, setMessage] = useState("");

  const initialPayment =
    (workflowOrder?.paymentId ? eligiblePayments.find((payment) => payment.id === workflowOrder.paymentId) : undefined) ??
    eligiblePayments.find((payment) => payment.id === preselectedPaymentId) ??
    eligiblePayments[0];
  const [panelOpen, setPanelOpen] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState(initialPayment?.id ?? "");

  const piById = useMemo(
    () => proformaInvoices.reduce<Record<string, (typeof proformaInvoices)[number]>>((acc, pi) => ({ ...acc, [pi.id]: pi }), {}),
    [proformaInvoices],
  );
  const paymentById = useMemo(
    () => payments.reduce<Record<string, (typeof payments)[number]>>((acc, payment) => ({ ...acc, [payment.id]: payment }), {}),
    [payments],
  );
  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, customer) => ({ ...acc, [customer.id]: customer.displayName }), {}),
    [customers],
  );
  const customerOptions = useMemo(
    () => ["all", ...Array.from(new Set(acknowledgements.map((ack) => ack.customerId)))],
    [acknowledgements],
  );

  const filteredAcknowledgements = useMemo(
    () =>
      acknowledgements.filter((ack) => {
        if (
          workflowOrder &&
          ack.paymentId !== workflowOrder.paymentId &&
          ack.piId !== workflowOrder.piId
        ) {
          return false;
        }
        const term = search.toLowerCase();
        const customer = customerById[ack.customerId]?.toLowerCase() ?? "";
        const piNo = piById[ack.piId]?.piNo.toLowerCase() ?? "";
        const matchesSearch =
          !term ||
          ack.ackNo.toLowerCase().includes(term) ||
          ack.paymentRef.toLowerCase().includes(term) ||
          customer.includes(term) ||
          piNo.includes(term);
        const matchesStatus = statusFilter === "all" || ack.status === statusFilter;
        const matchesLedger = ledgerFilter === "all" || ack.ledgerSyncStatus === ledgerFilter;
        const matchesCustomer = workflowOrder ? true : customerFilter === "all" || ack.customerId === customerFilter;
        return matchesSearch && matchesStatus && matchesLedger && matchesCustomer;
      }),
    [acknowledgements, customerById, customerFilter, ledgerFilter, piById, search, statusFilter, workflowOrder],
  );

  const kpis = useMemo(
    () => [
      {
        id: "ack-kpi-1",
        label: "Total Acknowledgements",
        value: String(acknowledgements.length),
        delta: "Finance queue",
        trend: "flat" as const,
      },
      {
        id: "ack-kpi-2",
        label: "Pending Approval",
        value: String(acknowledgements.filter((ack) => ack.status === "Pending Finance Approval").length),
        delta: "Requires review",
        trend: "down" as const,
      },
      {
        id: "ack-kpi-3",
        label: "Emailed",
        value: String(acknowledgements.filter((ack) => ack.status === "Emailed" || ack.status === "Ledger Synced").length),
        delta: "Dispatched",
        trend: "up" as const,
      },
      {
        id: "ack-kpi-4",
        label: "Ledger Synced",
        value: String(acknowledgements.filter((ack) => ack.ledgerSyncStatus === "Synced").length),
        delta: "Accounting ready",
        trend: "up" as const,
      },
    ],
    [acknowledgements],
  );

  const activeFilterCount = useMemo(
    () =>
      Number(search.trim().length > 0) +
      Number(statusFilter !== "all") +
      Number(ledgerFilter !== "all") +
      Number(!workflowOrder && customerFilter !== "all"),
    [customerFilter, ledgerFilter, search, statusFilter, workflowOrder],
  );

  const columns: DataColumn<Acknowledgement>[] = [
    {
      key: "ackNo",
      header: "Ack No",
      render: (ack) => (
        <button
          className="font-medium text-indigo-700 hover:underline"
          onClick={() => navigate(withOrderContext(`/acknowledgements/${ack.id}`))}
        >
          {ack.ackNo}
        </button>
      ),
    },
    { key: "paymentRef", header: "Payment Ref", render: (ack) => ack.paymentRef },
    { key: "pi", header: "PI", render: (ack) => piById[ack.piId]?.piNo ?? "N/A" },
    { key: "customer", header: "Customer", render: (ack) => customerById[ack.customerId] ?? "N/A" },
    { key: "receiptDate", header: "Receipt Date", render: (ack) => ack.receiptDate },
    { key: "status", header: "Status", render: (ack) => <StatusBadge status={ack.status} /> },
    { key: "ledger", header: "Ledger", render: (ack) => <StatusBadge status={ack.ledgerSyncStatus} /> },
    {
      key: "actions",
      header: "Action",
      className: "w-48",
      render: (ack) => {
        const linkedOrder = salesOrders.find(
          (order) => order.paymentId === ack.paymentId || order.piId === ack.piId,
        );
        const hasDispatchTask = Boolean(
          linkedOrder && fulfilmentTasks.some((task) => task.orderId === linkedOrder.id),
        );
        const converted =
          Boolean(linkedOrder) &&
          hasDispatchTask &&
          linkedOrder!.status === "Released to Operations" &&
          ack.status === "Ledger Synced";
        const canConvert =
          Boolean(linkedOrder) &&
          !hasDispatchTask &&
          linkedOrder!.status === "Released to Operations" &&
          ack.status === "Ledger Synced";
        return (
          canConvert && linkedOrder ? (
            <button
              className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              onClick={(event) => {
                event.stopPropagation();
                navigate(withOrderContext(`/fulfilment/${linkedOrder.id}`));
              }}
            >
              Open Dispatch Planning
            </button>
          ) : converted && linkedOrder ? (
            <NextStageLinkCard
              label="Dispatch Planning"
              itemId={linkedOrder.orderNo}
              onClick={() => navigate(withOrderContext(`/fulfilment/${linkedOrder.id}`))}
            />
          ) : (
            <span className="text-xs font-medium text-slate-500">Locked</span>
          )
        );
      },
    },
  ];

  const onGenerate = () => {
    const payment = paymentById[selectedPaymentId];
    if (!payment) {
      setMessage("Select a payment before generating acknowledgement.");
      return;
    }
    const pi = piById[payment.piId];
    if (!pi) {
      setMessage("Linked PI not found for selected payment.");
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
    setPanelOpen(false);
    setMessage(`${acknowledgement.ackNo} generated.`);
    navigate(withOrderContext(`/acknowledgements/${acknowledgement.id}`));
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Receipt Acknowledgements"
        subtitle="Review receipt acknowledgements and move ready items to dispatch planning."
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
              onClick={() => setMessage(`Exported ${filteredAcknowledgements.length} acknowledgement rows (demo action).`)}
              title="Export acknowledgement list"
              aria-label="Export acknowledgement list"
            >
              <Download className="h-4 w-4" />
            </button>
          </>
        }
        primaryAction={
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800"
            onClick={() =>
              navigate(
                withOrderContext(
                  `/acknowledgements/new${
                    eligiblePayments[0]?.id ? `?paymentId=${encodeURIComponent(eligiblePayments[0].id)}` : ""
                  }`,
                ),
              )
            }
            title="Generate acknowledgement"
            aria-label="Generate acknowledgement"
          >
            <Plus className="h-4 w-4" />
          </button>
        }
      />

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}
      {workflowOrder ? (
        <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm text-cyan-900">
          Workflow context: {workflowOrder.orderNo}. Showing linked acknowledgements.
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
          searchPlaceholder="Search by ack no, payment, PI or customer"
          filters={[
            {
              id: "status",
              label: "Status",
              value: statusFilter,
              onChange: setStatusFilter,
              options: [
                { label: "All Statuses", value: "all" },
                { label: "Draft", value: "Draft" },
                { label: "Pending Finance Approval", value: "Pending Finance Approval" },
                { label: "Approved", value: "Approved" },
                { label: "Emailed", value: "Emailed" },
                { label: "Ledger Synced", value: "Ledger Synced" },
              ],
            },
            {
              id: "ledger",
              label: "Ledger Sync",
              value: ledgerFilter,
              onChange: setLedgerFilter,
              options: [
                { label: "All States", value: "all" },
                { label: "Not Synced", value: "Not Synced" },
                { label: "Pending", value: "Pending" },
                { label: "Synced", value: "Synced" },
              ],
            },
            ...(!workflowOrder
              ? [
                  {
                    id: "customer",
                    label: "Customer",
                    value: customerFilter,
                    onChange: setCustomerFilter,
                    options: customerOptions.map((customerId) => ({
                      label: customerId === "all" ? "All Customers" : customerById[customerId] ?? "Unknown Customer",
                      value: customerId,
                    })),
                  },
                ]
              : []),
          ]}
        />
      ) : null}

      <DataTable columns={columns} rows={filteredAcknowledgements} rowKey={(ack) => ack.id} />

      <SlidePanel
        open={panelOpen}
        title="Generate Acknowledgement"
        description="Create a receipt acknowledgement from a linked payment record."
        mode="fullscreen"
        onClose={() => setPanelOpen(false)}
      >
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Payment Reference</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={selectedPaymentId}
              onChange={(event) => setSelectedPaymentId(event.target.value)}
            >
              {eligiblePayments.map((payment) => {
                const pi = piById[payment.piId];
                return (
                  <option key={payment.id} value={payment.id}>
                    {payment.paymentRef} | {pi?.piNo ?? "N/A"} | {customerById[pi?.customerId ?? ""] ?? "Unknown"}
                  </option>
                );
              })}
            </select>
          </label>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
            {selectedPaymentId && paymentById[selectedPaymentId] ? (
              <>
                <p>Payment: {paymentById[selectedPaymentId].paymentRef}</p>
                <p>
                  Amount: {paymentById[selectedPaymentId].currency} {paymentById[selectedPaymentId].amount.toLocaleString()}
                </p>
                <p>PI: {piById[paymentById[selectedPaymentId].piId]?.piNo ?? "N/A"}</p>
              </>
            ) : (
              <p>Select a payment to preview acknowledgement context.</p>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              onClick={() => setPanelOpen(false)}
            >
              Cancel
            </button>
            <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white" onClick={onGenerate}>
              Generate
            </button>
          </div>
        </div>
      </SlidePanel>
    </div>
  );
}
