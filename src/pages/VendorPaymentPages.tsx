import { useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, Plus } from "lucide-react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { deriveVendorPOs, deriveVendorPayments, type VendorPaymentRow } from "../lib/workflow-ui-derivations";
import { useCrmStore } from "../store/crm-store";
import { useSalesOrderStore } from "../store/order-store";

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const primaryButtonClass = "rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800";
const secondaryButtonClass =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";
const todayString = () => new Date().toISOString().slice(0, 10);

function useDerivedProcurementData() {
  const salesOrders = useSalesOrderStore((state) => state.salesOrders);
  const customers = useCrmStore((state) => state.customers);

  return useMemo(() => {
    const vendorPOs = deriveVendorPOs(salesOrders, customers);
    const vendorPayments = deriveVendorPayments(vendorPOs);
    return { vendorPOs, vendorPayments };
  }, [customers, salesOrders]);
}

export function VendorPaymentsPage() {
  const navigate = useNavigate();
  const { vendorPayments } = useDerivedProcurementData();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modeFilter, setModeFilter] = useState("all");

  const filteredRows = useMemo(
    () =>
      vendorPayments.filter((row) => {
        const term = search.toLowerCase();
        const matchesSearch =
          !term ||
          row.paymentRef.toLowerCase().includes(term) ||
          row.poNo.toLowerCase().includes(term) ||
          row.orderNo.toLowerCase().includes(term) ||
          row.supplierName.toLowerCase().includes(term);
        const matchesStatus = statusFilter === "all" || row.status === statusFilter;
        const matchesMode = modeFilter === "all" || row.mode === modeFilter;
        return matchesSearch && matchesStatus && matchesMode;
      }),
    [modeFilter, search, statusFilter, vendorPayments],
  );

  const kpis = useMemo(
    () => [
      {
        id: "vp-kpi-1",
        label: "Vendor Payments",
        value: String(vendorPayments.length),
        delta: "Procurement disbursements",
        trend: "flat" as const,
      },
      {
        id: "vp-kpi-2",
        label: "Pending Approval",
        value: String(vendorPayments.filter((row) => row.status === "Pending Approval").length),
        delta: "Needs finance action",
        trend: "up" as const,
      },
      {
        id: "vp-kpi-3",
        label: "Posted",
        value: String(vendorPayments.filter((row) => row.status === "Posted").length),
        delta: "Awaiting reconciliation",
        trend: "flat" as const,
      },
      {
        id: "vp-kpi-4",
        label: "Reconciled",
        value: String(vendorPayments.filter((row) => row.status === "Reconciled").length),
        delta: "Closed out",
        trend: "up" as const,
      },
    ],
    [vendorPayments],
  );

  const columns: DataColumn<VendorPaymentRow>[] = [
    {
      key: "paymentRef",
      header: "Vendor Payment Ref",
      render: (row) => (
        <button className="font-medium text-indigo-700 hover:underline" onClick={() => navigate(`/vendor-payments/${row.id}`)}>
          {row.paymentRef}
        </button>
      ),
    },
    { key: "poNo", header: "Vendor PO", render: (row) => row.poNo },
    { key: "orderNo", header: "Order", render: (row) => row.orderNo },
    { key: "supplier", header: "Supplier", render: (row) => row.supplierName },
    { key: "mode", header: "Mode", render: (row) => row.mode },
    { key: "paymentDate", header: "Payment Date", render: (row) => row.paymentDate },
    { key: "amount", header: "Amount", render: (row) => `${row.currency} ${row.amount.toLocaleString()}` },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vendor Payment Register"
        subtitle="Track supplier payments, SWIFT references, and reconciliation state for procurement."
        primaryAction={
          <button className={primaryButtonClass} onClick={() => navigate("/vendor-payments/new")}>
            <span className="inline-flex items-center gap-2">
              <Plus className="h-4 w-4" />
              New Vendor Payment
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
        searchPlaceholder="Search by payment ref, vendor PO, order, supplier"
        filters={[
          {
            id: "status",
            label: "Status",
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: "all", label: "All Statuses" },
              { value: "Draft", label: "Draft" },
              { value: "Pending Approval", label: "Pending Approval" },
              { value: "Posted", label: "Posted" },
              { value: "Reconciled", label: "Reconciled" },
            ],
          },
          {
            id: "mode",
            label: "Mode",
            value: modeFilter,
            onChange: setModeFilter,
            options: [
              { value: "all", label: "All Modes" },
              { value: "TT/SWIFT", label: "TT/SWIFT" },
              { value: "LC", label: "LC" },
              { value: "Advance", label: "Advance" },
            ],
          },
        ]}
      />

      <DataTable
        columns={columns}
        rows={filteredRows}
        rowKey={(row) => row.id}
        onRowClick={(row) => navigate(`/vendor-payments/${row.id}`)}
      />
    </div>
  );
}

interface VendorPaymentFormState {
  vendorPoId: string;
  mode: "TT/SWIFT" | "LC" | "Advance";
  amount: string;
  paymentDate: string;
  confirmedDate: string;
  swiftRef: string;
  proofFile: string;
  lcNumber: string;
  lcIssueDate: string;
  lcExpiryDate: string;
  lcSwiftRef: string;
  remarks: string;
}

export function VendorPaymentBuilderPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { vendorPOs } = useDerivedProcurementData();
  const preselectedVendorPoId = searchParams.get("vendorPoId") ?? vendorPOs[0]?.id ?? "";
  const selectedVendorPO = vendorPOs.find((vendorPO) => vendorPO.id === preselectedVendorPoId);
  const defaultAmount = selectedVendorPO
    ? Math.round(selectedVendorPO.lineItems.reduce((sum, lineItem) => sum + lineItem.amount, 0) * 0.7)
    : 0;

  const [form, setForm] = useState<VendorPaymentFormState>({
    vendorPoId: preselectedVendorPoId,
    mode: "TT/SWIFT",
    amount: String(defaultAmount),
    paymentDate: todayString(),
    confirmedDate: todayString(),
    swiftRef: "SWF000000",
    proofFile: "payment-advice.pdf",
    lcNumber: selectedVendorPO ? `LC/2026/VP-${selectedVendorPO.poNo.slice(-3)}` : "",
    lcIssueDate: todayString(),
    lcExpiryDate: "",
    lcSwiftRef: "",
    remarks: "Remittance initiated and awaiting posting.",
  });
  const [message, setMessage] = useState("");

  const activeVendorPO = vendorPOs.find((vendorPO) => vendorPO.id === form.vendorPoId);
  const submitPreview = () => {
    if (!activeVendorPO) {
      setMessage("Select a vendor PO before generating a payment preview.");
      return;
    }
    const suffix = activeVendorPO.poNo.replace(/[^0-9]/g, "").slice(-3) || "001";
    setMessage(
      `UI preview generated for VPAY-2026-${suffix} (${form.mode}, ${form.mode === "LC" ? form.lcNumber : form.swiftRef}). Backend persistence is not enabled in this scope.`,
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="New Vendor Payment"
        subtitle="Capture payment mode, banking references, LC attributes, and proof metadata for procurement disbursement."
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
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vendor PO</span>
            <select
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.vendorPoId}
              onChange={(event) => setForm((current) => ({ ...current, vendorPoId: event.target.value }))}
            >
              {vendorPOs.map((vendorPO) => (
                <option key={vendorPO.id} value={vendorPO.id}>
                  {vendorPO.poNo} ({vendorPO.supplierName})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Payment Mode</span>
            <select
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.mode}
              onChange={(event) =>
                setForm((current) => ({ ...current, mode: event.target.value as VendorPaymentFormState["mode"] }))
              }
            >
              <option value="TT/SWIFT">TT/SWIFT</option>
              <option value="LC">LC</option>
              <option value="Advance">Advance</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Amount</span>
            <input
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.amount}
              onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))}
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Payment Date</span>
            <input
              type="date"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.paymentDate}
              onChange={(event) => setForm((current) => ({ ...current, paymentDate: event.target.value }))}
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Confirmed Date</span>
            <input
              type="date"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.confirmedDate}
              onChange={(event) => setForm((current) => ({ ...current, confirmedDate: event.target.value }))}
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {form.mode === "LC" ? "Bank / SWIFT Ref" : "SWIFT/Bank Ref"}
            </span>
            <input
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.swiftRef}
              onChange={(event) => setForm((current) => ({ ...current, swiftRef: event.target.value }))}
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Proof File Name</span>
            <input
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.proofFile}
              onChange={(event) => setForm((current) => ({ ...current, proofFile: event.target.value }))}
            />
          </label>

          {form.mode === "LC" ? (
            <>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">LC Number</span>
                <input
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                  value={form.lcNumber}
                  onChange={(event) => setForm((current) => ({ ...current, lcNumber: event.target.value }))}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">LC Issue Date</span>
                <input
                  type="date"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                  value={form.lcIssueDate}
                  onChange={(event) => setForm((current) => ({ ...current, lcIssueDate: event.target.value }))}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">LC Expiry Date</span>
                <input
                  type="date"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                  value={form.lcExpiryDate}
                  onChange={(event) => setForm((current) => ({ ...current, lcExpiryDate: event.target.value }))}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">LC SWIFT Ref</span>
                <input
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                  value={form.lcSwiftRef}
                  onChange={(event) => setForm((current) => ({ ...current, lcSwiftRef: event.target.value }))}
                />
              </label>
            </>
          ) : null}

          <label className="space-y-1 md:col-span-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Remarks</span>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              value={form.remarks}
              onChange={(event) => setForm((current) => ({ ...current, remarks: event.target.value }))}
            />
          </label>
        </div>

        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          Linked order: <span className="font-medium">{activeVendorPO?.orderNo ?? "N/A"}</span>
          {" | "}
          Supplier: <span className="font-medium">{activeVendorPO?.supplierName ?? "N/A"}</span>
          {" | "}
          Date: <span className="font-medium">{form.paymentDate || "N/A"}</span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button className={primaryButtonClass} onClick={submitPreview}>
            Generate UI Preview
          </button>
          <button className={secondaryButtonClass} onClick={() => navigate("/vendor-payments")}>
            Back to Vendor Payments
          </button>
        </div>
      </section>
    </div>
  );
}

export function VendorPaymentDetailPage() {
  const navigate = useNavigate();
  const { vendorPaymentId } = useParams();
  const { vendorPayments } = useDerivedProcurementData();
  const normalizedId = vendorPaymentId?.toLowerCase() ?? "";
  const row = vendorPayments.find(
    (item) => item.id.toLowerCase() === normalizedId || item.paymentRef.toLowerCase() === normalizedId,
  );

  if (!row) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-3 py-5 shadow-panel">
        <p className="text-sm font-semibold text-slate-900">Vendor payment not found</p>
        <p className="mt-1 text-sm text-slate-600">This payment is not available in the current UI dataset.</p>
        <button className={`${secondaryButtonClass} mt-3`} onClick={() => navigate("/vendor-payments")}>
          Back to Vendor Payments
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold text-slate-900">{row.paymentRef}</h1>
            <StatusBadge status={row.status} />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {row.currency} {row.amount.toLocaleString()} | {row.mode} | {row.supplierName}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className={iconButtonClass} onClick={() => navigate(-1)} title="Back" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            className={iconButtonClass}
            onClick={() => navigate(`/vendor-po/${row.vendorPoId}`)}
            title="Open linked vendor PO"
            aria-label="Open linked vendor PO"
          >
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vendor PO</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.poNo}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Order</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.orderNo}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Bank Ref</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.swiftRef}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Proof Metadata</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.proofFile}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Payment Date</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.paymentDate}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Confirmed Date</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{row.confirmedDate}</p>
        </article>
        {row.mode === "LC" ? (
          <>
            <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">LC Number</p>
              <p className="mt-1 text-sm font-medium text-slate-900">{row.lcNumber ?? "N/A"}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">LC SWIFT Ref</p>
              <p className="mt-1 text-sm font-medium text-slate-900">{row.lcSwiftRef ?? "N/A"}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">LC Issue</p>
              <p className="mt-1 text-sm font-medium text-slate-900">{row.lcIssueDate ?? "N/A"}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">LC Expiry</p>
              <p className="mt-1 text-sm font-medium text-slate-900">{row.lcExpiryDate ?? "N/A"}</p>
            </article>
          </>
        ) : null}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Finance Notes</h2>
        <p className="mt-2 text-sm text-slate-700">
          {row.remarks}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          This UI screen models vendor-payment references, proof metadata, and reconciliation status visibility without backend persistence.
        </p>
      </section>
    </div>
  );
}
