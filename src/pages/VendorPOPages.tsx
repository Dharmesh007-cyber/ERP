import { useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, Plus } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { deriveVendorPOs, type VendorPORow } from "../lib/workflow-ui-derivations";
import { useCrmStore } from "../store/crm-store";
import { useSalesOrderStore } from "../store/order-store";

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const primaryButtonClass = "rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800";
const secondaryButtonClass =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";
const todayString = () => new Date().toISOString().slice(0, 10);

function useVendorPORows() {
  const salesOrders = useSalesOrderStore((state) => state.salesOrders);
  const customers = useCrmStore((state) => state.customers);
  return useMemo(() => deriveVendorPOs(salesOrders, customers), [customers, salesOrders]);
}

export function VendorPOPage() {
  const navigate = useNavigate();
  const rows = useVendorPORows();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [supplierFilter, setSupplierFilter] = useState("all");

  const supplierOptions = useMemo(
    () => ["all", ...Array.from(new Set(rows.map((row) => row.supplierName)))],
    [rows],
  );
  const filteredRows = useMemo(
    () =>
      rows.filter((row) => {
        const term = search.toLowerCase();
        const matchesSearch =
          !term ||
          row.poNo.toLowerCase().includes(term) ||
          row.orderNo.toLowerCase().includes(term) ||
          row.customerName.toLowerCase().includes(term) ||
          row.supplierName.toLowerCase().includes(term);
        const matchesStatus = statusFilter === "all" || row.status === statusFilter;
        const matchesSupplier = supplierFilter === "all" || row.supplierName === supplierFilter;
        return matchesSearch && matchesStatus && matchesSupplier;
      }),
    [rows, search, statusFilter, supplierFilter],
  );

  const kpis = useMemo(
    () => [
      {
        id: "vpo-kpi-1",
        label: "Vendor POs",
        value: String(rows.length),
        delta: "Procurement register",
        trend: "flat" as const,
      },
      {
        id: "vpo-kpi-2",
        label: "Issued",
        value: String(rows.filter((row) => row.status === "Issued").length),
        delta: "Released to supplier",
        trend: "up" as const,
      },
      {
        id: "vpo-kpi-3",
        label: "Partially Received",
        value: String(rows.filter((row) => row.status === "Partially Received").length),
        delta: "Pending completion",
        trend: "down" as const,
      },
      {
        id: "vpo-kpi-4",
        label: "Closed",
        value: String(rows.filter((row) => row.status === "Closed").length),
        delta: "Procurement completed",
        trend: "up" as const,
      },
    ],
    [rows],
  );

  const columns: DataColumn<VendorPORow>[] = [
    {
      key: "poNo",
      header: "Vendor PO",
      render: (row) => (
        <button className="font-medium text-indigo-700 hover:underline" onClick={() => navigate(`/vendor-po/${row.id}`)}>
          {row.poNo}
        </button>
      ),
    },
    { key: "orderNo", header: "Order", render: (row) => row.orderNo },
    { key: "customer", header: "Customer", render: (row) => row.customerName },
    { key: "supplier", header: "Supplier", render: (row) => row.supplierName },
    { key: "placed", header: "Order Placed", render: (row) => row.orderPlacedDate },
    { key: "loading", header: "Loading Date", render: (row) => row.tentativeLoadingDate },
    { key: "qty", header: "Qty", render: (row) => row.quantity.toLocaleString() },
    { key: "containers", header: "20DC", render: (row) => row.containerCount20Dc },
    { key: "route", header: "POL -> POD", render: (row) => `${row.pol} -> ${row.pod}` },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vendor PO Workspace"
        subtitle="Create and track vendor purchase orders mapped to sales orders and shipment readiness."
        primaryAction={
          <button className={primaryButtonClass} onClick={() => navigate("/vendor-po/new")}>
            <span className="inline-flex items-center gap-2">
              <Plus className="h-4 w-4" />
              New Vendor PO
            </span>
          </button>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.id} metric={kpi} />
        ))}
      </section>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by PO, order, customer, supplier"
        filters={[
          {
            id: "status",
            label: "Status",
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: "all", label: "All Statuses" },
              { value: "Draft", label: "Draft" },
              { value: "Issued", label: "Issued" },
              { value: "Partially Received", label: "Partially Received" },
              { value: "Closed", label: "Closed" },
            ],
          },
          {
            id: "supplier",
            label: "Supplier",
            value: supplierFilter,
            onChange: setSupplierFilter,
            options: supplierOptions.map((option) => ({
              value: option,
              label: option === "all" ? "All Suppliers" : option,
            })),
          },
        ]}
      />

      <DataTable
        columns={columns}
        rows={filteredRows}
        rowKey={(row) => row.id}
        onRowClick={(row) => navigate(`/vendor-po/${row.id}`)}
      />
    </div>
  );
}

interface VendorPOFormState {
  orderId: string;
  orderPlacedDate: string;
  vendorPoNo: string;
  supplierName: string;
  packingType: VendorPORow["packingType"];
  loadingPlant: string;
  pol: string;
  pod: string;
  destination: string;
  tentativeLoadingDate: string;
  containerCount20Dc: string;
  ffwAgent: string;
  attachmentName: string;
}

export function VendorPOBuilderPage() {
  const navigate = useNavigate();
  const salesOrders = useSalesOrderStore((state) => state.salesOrders);
  const customers = useCrmStore((state) => state.customers);
  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, customer) => ({ ...acc, [customer.id]: customer.displayName }), {}),
    [customers],
  );

  const [form, setForm] = useState<VendorPOFormState>({
    orderId: salesOrders[0]?.id ?? "",
    orderPlacedDate: todayString(),
    vendorPoNo: "VPO-2026-901",
    supplierName: "BlueRock Minerals LLC",
    packingType: "Bagged",
    loadingPlant: "Bandirma Mineral Plant",
    pol: "Mundra",
    pod: "Jebel Ali",
    destination: "Dubai",
    tentativeLoadingDate: todayString(),
    containerCount20Dc: "2",
    ffwAgent: "Global Freight Connect",
    attachmentName: "vendor-po-draft.pdf",
  });
  const [message, setMessage] = useState("");

  const selectedOrder = salesOrders.find((order) => order.id === form.orderId);
  const createPreview = () => {
    if (!selectedOrder) {
      setMessage("Select an order to generate the UI preview.");
      return;
    }
    const previewRef = form.vendorPoNo.trim() || `VPO-2026-${selectedOrder.orderNo.replace(/[^0-9]/g, "").slice(-3) || "001"}`;
    setMessage(
      `UI preview generated for ${previewRef} (${form.supplierName}, ${form.pol} -> ${form.pod}). Backend persistence is not enabled in this scope.`,
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="New Vendor PO"
        subtitle="Capture procurement order date, supplier PO reference, shipment routing, and logistics handoff metadata."
        secondaryActions={
          <button className={iconButtonClass} onClick={() => navigate(-1)} title="Back" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />

      {message ? (
        <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm text-cyan-900">{message}</div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-panel">
        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Sales Order</span>
            <select
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.orderId}
              onChange={(event) => setForm((current) => ({ ...current, orderId: event.target.value }))}
            >
              {salesOrders.map((order) => (
                <option key={order.id} value={order.id}>
                  {order.orderNo}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Date Entered in ERP</span>
            <input
              type="date"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.orderPlacedDate}
              onChange={(event) => setForm((current) => ({ ...current, orderPlacedDate: event.target.value }))}
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vendor PO Number</span>
            <input
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.vendorPoNo}
              onChange={(event) => setForm((current) => ({ ...current, vendorPoNo: event.target.value }))}
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Supplier</span>
            <input
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.supplierName}
              onChange={(event) => setForm((current) => ({ ...current, supplierName: event.target.value }))}
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Loading Plant</span>
            <input
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.loadingPlant}
              onChange={(event) => setForm((current) => ({ ...current, loadingPlant: event.target.value }))}
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Packing Type</span>
            <select
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.packingType}
              onChange={(event) =>
                setForm((current) => ({ ...current, packingType: event.target.value as VendorPORow["packingType"] }))
              }
            >
              <option value="Bagged">Bagged</option>
              <option value="Drum">Drum</option>
              <option value="Bulk">Bulk</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Port of Loading (POL)</span>
            <input
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.pol}
              onChange={(event) => setForm((current) => ({ ...current, pol: event.target.value }))}
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Port of Discharge (POD)</span>
            <input
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.pod}
              onChange={(event) => setForm((current) => ({ ...current, pod: event.target.value }))}
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Final Destination</span>
            <input
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.destination}
              onChange={(event) => setForm((current) => ({ ...current, destination: event.target.value }))}
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tentative Loading Date</span>
            <input
              type="date"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.tentativeLoadingDate}
              onChange={(event) => setForm((current) => ({ ...current, tentativeLoadingDate: event.target.value }))}
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">No. of Containers (20DC)</span>
            <input
              type="number"
              min={0}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.containerCount20Dc}
              onChange={(event) => setForm((current) => ({ ...current, containerCount20Dc: event.target.value }))}
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Freight Forwarder</span>
            <input
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.ffwAgent}
              onChange={(event) => setForm((current) => ({ ...current, ffwAgent: event.target.value }))}
            />
          </label>

          <label className="space-y-1 md:col-span-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">PO Attachment</span>
            <input
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.attachmentName}
              onChange={(event) => setForm((current) => ({ ...current, attachmentName: event.target.value }))}
              placeholder="vendor-po.pdf"
            />
          </label>
        </div>

        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          Linked customer:{" "}
          <span className="font-medium">
            {selectedOrder ? customerById[selectedOrder.customerId] ?? "Unknown Customer" : "No order selected"}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button className={primaryButtonClass} onClick={createPreview}>
            Generate UI Preview
          </button>
          <button className={secondaryButtonClass} onClick={() => navigate("/vendor-po")}>
            Back to Vendor PO
          </button>
        </div>
      </section>
    </div>
  );
}

export function VendorPODetailPage() {
  const navigate = useNavigate();
  const { vendorPoId } = useParams();
  const rows = useVendorPORows();
  const normalizedId = vendorPoId?.toLowerCase() ?? "";
  const row = rows.find((item) => item.id.toLowerCase() === normalizedId || item.poNo.toLowerCase() === normalizedId);

  if (!row) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-3 py-5 shadow-panel">
        <p className="text-sm font-semibold text-slate-900">Vendor PO not found</p>
        <p className="mt-1 text-sm text-slate-600">This procurement record is not available in the current UI dataset.</p>
        <button className={`${secondaryButtonClass} mt-3`} onClick={() => navigate("/vendor-po")}>
          Back to Vendor PO
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold text-slate-900">{row.poNo}</h1>
            <StatusBadge status={row.status} />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Order {row.orderNo} | Supplier {row.supplierName} | Qty {row.quantity.toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className={iconButtonClass} onClick={() => navigate(-1)} title="Back" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            className={iconButtonClass}
            onClick={() => navigate(`/orders/${row.orderId}`)}
            title="Open order"
            aria-label="Open order"
          >
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Customer</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.customerName}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Packing</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.packingType}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Route</p>
          <p className="mt-1 text-sm font-medium text-slate-900">
            {row.pol} {"->"} {row.pod}
          </p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Destination</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.destination}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Order Placed</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.orderPlacedDate}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Loading Plant</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.loadingPlant}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tentative Loading</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.tentativeLoadingDate}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Containers (20DC)</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.containerCount20Dc}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">FFW Agent</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.ffwAgent}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Attachment</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.attachmentName}</p>
        </article>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white shadow-panel">
        <div className="border-b border-slate-200 px-3 py-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Line Items</h2>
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
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2">
        <p className="text-sm text-cyan-900">
          Ready for finance handoff. Open vendor payment workflow for this PO.
        </p>
        <Link
          to={`/vendor-payments/new?vendorPoId=${encodeURIComponent(row.id)}`}
          className="mt-2 inline-flex rounded-lg border border-cyan-300 bg-white px-3 py-1.5 text-xs font-medium text-cyan-900 hover:bg-cyan-100"
        >
          Create Vendor Payment
        </Link>
      </section>
    </div>
  );
}
