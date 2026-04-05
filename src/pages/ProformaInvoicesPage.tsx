import { useMemo, useState } from "react";
import { Download, Funnel, Plus } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { NextStageLinkCard } from "../components/shared/NextStageLinkCard";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { usePaymentStore } from "../store/payment-store";
import { useSalesOrderStore } from "../store/order-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import { useQuoteStore } from "../store/quote-store";
import type { ProformaInvoice } from "../types/domain";

export function ProformaInvoicesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [message, setMessage] = useState("");

  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const customers = useCrmStore((state) => state.customers);
  const { salesOrders } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
  }));
  const quotes = useQuoteStore((state) => state.quotes);
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({
    proformaInvoices: state.proformaInvoices,
  }));
  const { payments } = usePaymentStore((state) => ({
    payments: state.payments,
  }));

  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, customer) => ({ ...acc, [customer.id]: customer.displayName }), {}),
    [customers],
  );
  const quoteById = useMemo(
    () => quotes.reduce<Record<string, string>>((acc, quote) => ({ ...acc, [quote.id]: quote.quoteNo }), {}),
    [quotes],
  );
  const customerOptions = useMemo(
    () => ["all", ...Array.from(new Set(proformaInvoices.map((pi) => pi.customerId)))],
    [proformaInvoices],
  );
  const paymentByPIId = useMemo(
    () =>
      payments.reduce<Record<string, (typeof payments)[number]>>((acc, payment) => {
        const existing = acc[payment.piId];
        if (!existing || payment.updatedAt > existing.updatedAt) {
          acc[payment.piId] = payment;
        }
        return acc;
      }, {}),
    [payments],
  );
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
  const approvalStatusForPI = (pi: ProformaInvoice) => {
    if (pi.status === "Pending Approval") {
      return "Pending Approval";
    }
    if (pi.status === "Rejected") {
      return "Rejected";
    }
    if (pi.status === "Draft") {
      return "Not Submitted";
    }
    return "Approved";
  };

  const filteredPIs = useMemo(
    () =>
      proformaInvoices.filter((pi) => {
        if (workflowOrder && pi.id !== workflowOrder.piId) {
          return false;
        }
        const term = search.toLowerCase();
        const customerName = customerById[pi.customerId]?.toLowerCase() ?? "";
        const quoteNo = quoteById[pi.quoteId]?.toLowerCase() ?? "";
        const matchesSearch =
          !term || pi.piNo.toLowerCase().includes(term) || customerName.includes(term) || quoteNo.includes(term);
        const matchesStatus = statusFilter === "all" || approvalStatusForPI(pi) === statusFilter;
        const matchesCustomer =
          workflowOrder ? true : customerFilter === "all" || pi.customerId === customerFilter;
        return matchesSearch && matchesStatus && matchesCustomer;
      }),
    [customerById, customerFilter, proformaInvoices, quoteById, search, statusFilter, workflowOrder],
  );

  const kpis = useMemo(
    () => [
      {
        id: "pi-kpi-1",
        label: "Total PIs",
        value: String(proformaInvoices.length),
        delta: "+1 this week",
        trend: "up" as const,
      },
      {
        id: "pi-kpi-2",
        label: "Pending Approval",
        value: String(proformaInvoices.filter((pi) => pi.status === "Pending Approval").length),
        delta: "Stable",
        trend: "flat" as const,
      },
      {
        id: "pi-kpi-3",
        label: "Sent",
        value: String(proformaInvoices.filter((pi) => pi.status === "Sent").length),
        delta: "+1",
        trend: "up" as const,
      },
      {
        id: "pi-kpi-4",
        label: "Accepted",
        value: String(proformaInvoices.filter((pi) => pi.status === "Accepted").length),
        delta: "0",
        trend: "flat" as const,
      },
    ],
    [proformaInvoices],
  );

  const activeFilterCount = useMemo(
    () =>
      Number(search.trim().length > 0) +
      Number(statusFilter !== "all") +
      Number(!workflowOrder && customerFilter !== "all"),
    [customerFilter, search, statusFilter, workflowOrder],
  );

  const columns: DataColumn<ProformaInvoice>[] = [
    {
      key: "piNo",
      header: "PI No",
      render: (pi) => (
        <button
          className="font-medium text-indigo-700 hover:underline"
          onClick={() => navigate(withOrderContext(`/proforma-invoices/${pi.id}`))}
        >
          {pi.piNo}
        </button>
      ),
    },
    { key: "quote", header: "Source Quote", render: (pi) => quoteById[pi.quoteId] ?? "Unknown Quote" },
    { key: "customer", header: "Customer", render: (pi) => customerById[pi.customerId] ?? "Unknown Customer" },
    { key: "currency", header: "Currency", render: (pi) => pi.currency },
    {
      key: "approvalStatus",
      header: "Approval Status",
      render: (pi) => <StatusBadge status={approvalStatusForPI(pi)} />,
    },
    {
      key: "sentAt",
      header: "Sent Date",
      render: (pi) => pi.emailLog[0]?.timestamp ?? "-",
    },
    {
      key: "actions",
      header: "Action",
      className: "w-44",
      render: (pi) => {
        const nextPayment = paymentByPIId[pi.id];
        const converted = Boolean(nextPayment);
        const canConvert = !nextPayment && pi.status === "Accepted";
        return (
          canConvert ? (
            <button
              className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              onClick={(event) => {
                event.stopPropagation();
                navigate(withOrderContext(`/payments?piId=${pi.id}`));
              }}
            >
              Record Payment
            </button>
          ) : converted && nextPayment ? (
            <NextStageLinkCard
              label="Payment"
              itemId={nextPayment.paymentRef}
              onClick={() => navigate(withOrderContext(`/payments/${nextPayment.id}`))}
            />
          ) : (
            <span className="text-xs font-medium text-slate-500">Locked</span>
          )
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Proforma Invoices"
        subtitle="Review approval status and move accepted PIs to payment."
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
              onClick={() => setMessage(`Exported ${filteredPIs.length} PI rows (demo action).`)}
              title="Export PI list"
              aria-label="Export PI list"
            >
              <Download className="h-4 w-4" />
            </button>
          </>
        }
        primaryAction={
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800"
            onClick={() => navigate("/proforma-invoices/new")}
            title="Create PI"
            aria-label="Create PI"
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
          Workflow context: {workflowOrder.orderNo}. Showing only the linked PI.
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
          searchPlaceholder="Search by PI number, quote or customer"
          filters={[
            {
              id: "status",
              label: "Approval Status",
              value: statusFilter,
              onChange: setStatusFilter,
              options: [
                { label: "All", value: "all" },
                { label: "Not Submitted", value: "Not Submitted" },
                { label: "Pending Approval", value: "Pending Approval" },
                { label: "Approved", value: "Approved" },
                { label: "Rejected", value: "Rejected" },
              ],
            },
            ...(!workflowOrder
              ? [
                  {
                    id: "customer",
                    label: "Customer",
                    value: customerFilter,
                    onChange: setCustomerFilter,
                    options: customerOptions.map((customer) => ({
                      label: customer === "all" ? "All Customers" : customerById[customer] ?? "Unknown Customer",
                      value: customer,
                    })),
                  },
                ]
              : []),
          ]}
        />
      ) : null}

      <DataTable columns={columns} rows={filteredPIs} rowKey={(pi) => pi.id} />
    </div>
  );
}
