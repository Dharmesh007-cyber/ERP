import { useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, Download } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { deriveCommercialInvoices, type CommercialInvoiceRow } from "../lib/workflow-ui-derivations";
import { useCrmStore } from "../store/crm-store";
import { useSalesOrderStore } from "../store/order-store";
import { useShipmentStore } from "../store/shipment-store";

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const secondaryButtonClass =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";

function useCommercialInvoices() {
  const salesOrders = useSalesOrderStore((state) => state.salesOrders);
  const shipments = useShipmentStore((state) => state.shipments);
  const customers = useCrmStore((state) => state.customers);
  return useMemo(() => deriveCommercialInvoices(salesOrders, shipments, customers), [customers, salesOrders, shipments]);
}

export function CommercialInvoicesPage() {
  const navigate = useNavigate();
  const rows = useCommercialInvoices();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [incotermFilter, setIncotermFilter] = useState("all");

  const filteredRows = useMemo(
    () =>
      rows.filter((row) => {
        const term = search.toLowerCase();
        const matchesSearch =
          !term ||
          row.invoiceNo.toLowerCase().includes(term) ||
          row.orderNo.toLowerCase().includes(term) ||
          row.customerName.toLowerCase().includes(term) ||
          (row.shipmentNo ?? "").toLowerCase().includes(term);
        const matchesStatus = statusFilter === "all" || row.status === statusFilter;
        const matchesIncoterm = incotermFilter === "all" || row.incoterm === incotermFilter;
        return matchesSearch && matchesStatus && matchesIncoterm;
      }),
    [incotermFilter, rows, search, statusFilter],
  );

  const kpis = useMemo(
    () => [
      {
        id: "ci-kpi-1",
        label: "Commercial Invoices",
        value: String(rows.length),
        delta: "Generated in workflow",
        trend: "flat" as const,
      },
      {
        id: "ci-kpi-2",
        label: "Draft",
        value: String(rows.filter((row) => row.status === "Draft").length),
        delta: "Pending review",
        trend: "down" as const,
      },
      {
        id: "ci-kpi-3",
        label: "Approved",
        value: String(rows.filter((row) => row.status === "Approved").length),
        delta: "Ready to distribute",
        trend: "up" as const,
      },
      {
        id: "ci-kpi-4",
        label: "Sent",
        value: String(rows.filter((row) => row.status === "Sent").length),
        delta: "Shared with counterparties",
        trend: "up" as const,
      },
    ],
    [rows],
  );

  const columns: DataColumn<CommercialInvoiceRow>[] = [
    {
      key: "invoiceNo",
      header: "Invoice No",
      render: (row) => (
        <button className="font-medium text-indigo-700 hover:underline" onClick={() => navigate(`/commercial-invoices/${row.id}`)}>
          {row.invoiceNo}
        </button>
      ),
    },
    { key: "orderNo", header: "Order", render: (row) => row.orderNo },
    { key: "shipmentNo", header: "Shipment", render: (row) => row.shipmentNo ?? "Unassigned" },
    { key: "customer", header: "Customer", render: (row) => row.customerName },
    { key: "incoterm", header: "Incoterm", render: (row) => row.incoterm },
    { key: "amount", header: "Amount", render: (row) => `${row.currency} ${row.totalAmount.toLocaleString()}` },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Commercial Invoices"
        subtitle="Dedicated CI register with shipment linkage, terms visibility, and export-ready detail screens."
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.id} metric={kpi} />
        ))}
      </section>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by invoice, order, shipment, customer"
        filters={[
          {
            id: "status",
            label: "Status",
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: "all", label: "All Statuses" },
              { value: "Draft", label: "Draft" },
              { value: "Approved", label: "Approved" },
              { value: "Sent", label: "Sent" },
            ],
          },
          {
            id: "incoterm",
            label: "Incoterm",
            value: incotermFilter,
            onChange: setIncotermFilter,
            options: [
              { value: "all", label: "All Incoterms" },
              { value: "FOB", label: "FOB" },
              { value: "CIF", label: "CIF" },
              { value: "CFR", label: "CFR" },
              { value: "EXW", label: "EXW" },
            ],
          },
        ]}
      />

      <DataTable
        columns={columns}
        rows={filteredRows}
        rowKey={(row) => row.id}
        onRowClick={(row) => navigate(`/commercial-invoices/${row.id}`)}
      />
    </div>
  );
}

export function CommercialInvoiceDetailPage() {
  const navigate = useNavigate();
  const { invoiceId } = useParams();
  const rows = useCommercialInvoices();
  const normalizedId = invoiceId?.toLowerCase() ?? "";
  const row = rows.find((item) => item.id.toLowerCase() === normalizedId || item.invoiceNo.toLowerCase() === normalizedId);

  if (!row) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-3 py-5 shadow-panel">
        <p className="text-sm font-semibold text-slate-900">Commercial invoice not found</p>
        <p className="mt-1 text-sm text-slate-600">This invoice does not exist in the current UI dataset.</p>
        <button className={`${secondaryButtonClass} mt-3`} onClick={() => navigate("/commercial-invoices")}>
          Back to Commercial Invoices
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold text-slate-900">{row.invoiceNo}</h1>
            <StatusBadge status={row.status} />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {row.customerName} | {row.currency} {row.totalAmount.toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className={iconButtonClass} onClick={() => navigate(-1)} title="Back" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            className={iconButtonClass}
            onClick={() => navigate(`/orders/${row.orderId}`)}
            title="Open linked order"
            aria-label="Open linked order"
          >
            <ArrowUpRight className="h-4 w-4" />
          </button>
          <button className={iconButtonClass} onClick={() => navigate("/commercial-invoices")} title="Export UI action" aria-label="Export">
            <Download className="h-4 w-4" />
          </button>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Issue Date</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.issueDate}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Due Date</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.dueDate}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Incoterm</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.incoterm}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Route</p>
          <p className="mt-1 text-sm font-medium text-slate-900">
            {row.pol} {"->"} {row.pod}
          </p>
        </article>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white shadow-panel">
        <div className="border-b border-slate-200 px-3 py-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Invoice Lines</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Description</th>
                <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Qty</th>
                <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Unit Price</th>
                <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {row.lineItems.map((lineItem) => (
                <tr key={lineItem.id}>
                  <td className="px-3 py-2 text-sm text-slate-800">{lineItem.description}</td>
                  <td className="px-3 py-2 text-sm text-slate-800">{lineItem.quantity.toLocaleString()}</td>
                  <td className="px-3 py-2 text-sm text-slate-800">
                    {row.currency} {lineItem.unitPrice.toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-sm font-medium text-slate-900">
                    {row.currency} {lineItem.amount.toLocaleString()}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50">
                <td className="px-3 py-2 text-sm font-semibold text-slate-900" colSpan={3}>
                  Total
                </td>
                <td className="px-3 py-2 text-sm font-semibold text-slate-900">
                  {row.currency} {row.totalAmount.toLocaleString()}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
