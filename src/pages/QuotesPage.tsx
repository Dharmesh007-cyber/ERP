import { useMemo, useState } from "react";
import { Download, Funnel, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { NextStageLinkCard } from "../components/shared/NextStageLinkCard";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { useCrmStore } from "../store/crm-store";
import { usePaymentStore } from "../store/payment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import { useQuoteStore } from "../store/quote-store";
import { useSalesOrderStore } from "../store/order-store";
import type { Quote } from "../types/domain";

export function QuotesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currencyFilter, setCurrencyFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [message, setMessage] = useState("");

  const customers = useCrmStore((state) => state.customers);
  const quotes = useQuoteStore((state) => state.quotes);
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({
    proformaInvoices: state.proformaInvoices,
  }));
  const { payments } = usePaymentStore((state) => ({
    payments: state.payments,
  }));
  const { salesOrders } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
  }));

  const latestPIByQuoteId = useMemo(
    () =>
      proformaInvoices.reduce<Record<string, (typeof proformaInvoices)[number]>>((acc, pi) => {
        const existing = acc[pi.quoteId];
        if (!existing || pi.updatedAt > existing.updatedAt) {
          acc[pi.quoteId] = pi;
        }
        return acc;
      }, {}),
    [proformaInvoices],
  );
  const latestPaymentByPIId = useMemo(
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
  const latestOrderByPIId = useMemo(
    () =>
      salesOrders.reduce<Record<string, (typeof salesOrders)[number]>>((acc, order) => {
        const existing = acc[order.piId];
        if (!existing || order.updatedAt > existing.updatedAt) {
          acc[order.piId] = order;
        }
        return acc;
      }, {}),
    [salesOrders],
  );
  const latestOrderByQuoteId = useMemo(
    () =>
      Object.entries(latestPIByQuoteId).reduce<Record<string, (typeof salesOrders)[number]>>((acc, [quoteId, pi]) => {
        const order = latestOrderByPIId[pi.id];
        if (order) {
          acc[quoteId] = order;
        }
        return acc;
      }, {}),
    [latestOrderByPIId, latestPIByQuoteId],
  );

  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, customer) => ({ ...acc, [customer.id]: customer.displayName }), {}),
    [customers],
  );
  const customerOptions = useMemo(
    () => ["all", ...Array.from(new Set(quotes.map((quote) => customerById[quote.customerId]).filter(Boolean)))],
    [customerById, quotes],
  );

  const filteredQuotes = useMemo(
    () =>
      quotes.filter((quote) => {
        const term = search.toLowerCase();
        const customerName = customerById[quote.customerId]?.toLowerCase() ?? "";
        const matchesSearch =
          !term ||
          quote.quoteNo.toLowerCase().includes(term) ||
          customerName.includes(term) ||
          quote.businessUnit.toLowerCase().includes(term);
        const matchesStatus = statusFilter === "all" || quote.status === statusFilter;
        const matchesCurrency = currencyFilter === "all" || quote.currency === currencyFilter;
        const matchesCustomer = customerFilter === "all" || customerById[quote.customerId] === customerFilter;
        return matchesSearch && matchesStatus && matchesCurrency && matchesCustomer;
      }),
    [currencyFilter, customerById, customerFilter, quotes, search, statusFilter],
  );

  const kpis = useMemo(
    () => [
      {
        id: "q-kpi-1",
        label: "Total Quotes",
        value: String(quotes.length),
        delta: "+2 this week",
        trend: "up" as const,
      },
      {
        id: "q-kpi-2",
        label: "Pending Approvals",
        value: String(quotes.filter((quote) => quote.status.includes("Pending")).length),
        delta: "Stable",
        trend: "flat" as const,
      },
      {
        id: "q-kpi-3",
        label: "Approved",
        value: String(quotes.filter((quote) => quote.status === "Approved").length),
        delta: "+1",
        trend: "up" as const,
      },
      {
        id: "q-kpi-4",
        label: "Sent to Client",
        value: String(quotes.filter((quote) => quote.status === "Sent").length),
        delta: "0",
        trend: "flat" as const,
      },
    ],
    [quotes],
  );

  const activeFilterCount = useMemo(
    () =>
      Number(search.trim().length > 0) +
      Number(statusFilter !== "all") +
      Number(currencyFilter !== "all") +
      Number(customerFilter !== "all"),
    [currencyFilter, customerFilter, search, statusFilter],
  );

  const columns: DataColumn<Quote>[] = [
    {
      key: "quoteNo",
      header: "Quote No",
      render: (quote) => (
        <button className="font-medium text-indigo-700 hover:underline" onClick={() => navigate(`/quotes/${quote.id}`)}>
          {quote.quoteNo}
        </button>
      ),
    },
    { key: "customer", header: "Customer", render: (quote) => customerById[quote.customerId] ?? "Unknown Customer" },
    {
      key: "unit",
      header: "Entity / BU",
      render: (quote) => (
        <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
          {quote.businessUnit}
        </span>
      ),
    },
    { key: "currency", header: "Currency", render: (quote) => quote.currency },
    { key: "status", header: "Status", render: (quote) => <StatusBadge status={quote.status} /> },
    { key: "version", header: "Version", render: (quote) => `v${quote.versionNo}` },
    { key: "validity", header: "Validity", render: (quote) => quote.validityDate },
    {
      key: "actions",
      header: "Order",
      className: "w-48",
      render: (quote) => {
        const linkedOrder = latestOrderByQuoteId[quote.id];
        const linkedPI = latestPIByQuoteId[quote.id];
        const linkedPayment = linkedPI ? latestPaymentByPIId[linkedPI.id] : undefined;
        const quoteCanStartFlow = quote.status === "Approved" || quote.status === "Sent";

        return (
          linkedOrder ? (
            <NextStageLinkCard
              label="Order"
              itemId={linkedOrder.orderNo}
              onClick={() => navigate(`/orders/${linkedOrder.id}`)}
            />
          ) : linkedPI && linkedPayment ? (
            <button
              className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              onClick={(event) => {
                event.stopPropagation();
                navigate(`/orders/new?piId=${encodeURIComponent(linkedPI.id)}&paymentId=${encodeURIComponent(linkedPayment.id)}`);
              }}
            >
              Create Order
            </button>
          ) : linkedPI ? (
            <button
              className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              onClick={(event) => {
                event.stopPropagation();
                navigate(`/payments?piId=${encodeURIComponent(linkedPI.id)}`);
              }}
            >
              Record Payment
            </button>
          ) : quoteCanStartFlow ? (
            <button
              className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              onClick={(event) => {
                event.stopPropagation();
                navigate(`/proforma-invoices/new?quoteId=${encodeURIComponent(quote.id)}`);
              }}
            >
              Create PI
            </button>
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
        title="Quotations"
        subtitle="Review quotations and convert eligible records to orders."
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
              onClick={() => setMessage(`Exported ${filteredQuotes.length} quote rows (demo action).`)}
              title="Export quote list"
              aria-label="Export quote list"
            >
              <Download className="h-4 w-4" />
            </button>
          </>
        }
        primaryAction={
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800"
            onClick={() => navigate("/quotes/new")}
            title="New quote"
            aria-label="New quote"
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

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {kpis.map((metric) => (
          <KpiCard key={metric.id} metric={metric} />
        ))}
      </section>

      {filtersOpen ? (
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by quote no, customer or business unit"
          filters={[
            {
              id: "status",
              label: "Status",
              value: statusFilter,
              onChange: setStatusFilter,
              options: [
                { label: "All Statuses", value: "all" },
                { label: "Draft", value: "Draft" },
                { label: "Pending Sales Head", value: "Pending Sales Head" },
                { label: "Pending Finance", value: "Pending Finance" },
                { label: "Approved", value: "Approved" },
                { label: "Sent", value: "Sent" },
                { label: "Revised", value: "Revised" },
                { label: "Expired", value: "Expired" },
                { label: "Rejected", value: "Rejected" },
              ],
            },
            {
              id: "currency",
              label: "Currency",
              value: currencyFilter,
              onChange: setCurrencyFilter,
              options: [
                { label: "All Currencies", value: "all" },
                { label: "USD", value: "USD" },
                { label: "INR", value: "INR" },
                { label: "EUR", value: "EUR" },
              ],
            },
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
          ]}
        />
      ) : null}

      <DataTable columns={columns} rows={filteredQuotes} rowKey={(quote) => quote.id} />
    </div>
  );
}

