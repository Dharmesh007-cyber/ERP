import { useMemo, useState } from "react";
import { Download, Funnel, Plus } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { PageHeader } from "../components/shared/PageHeader";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useLCStore } from "../store/lc-store";
import { useSalesOrderStore } from "../store/order-store";
import { usePaymentStore } from "../store/payment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import type { LCCase } from "../types/domain";

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-fin-01";
}

function isLCInstrument(instrument: string) {
  return instrument.includes("LC") || instrument === "SBLC";
}

function daysUntil(dateText: string) {
  const target = new Date(dateText);
  const now = new Date();
  const millis = target.getTime() - now.getTime();
  return Math.ceil(millis / (1000 * 60 * 60 * 24));
}

export function LCPage() {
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
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({
    proformaInvoices: state.proformaInvoices,
  }));
  const { payments } = usePaymentStore((state) => ({
    payments: state.payments,
  }));
  const { lcCases, createLCCase, generateLCPack } = useLCStore((state) => ({
    lcCases: state.lcCases,
    createLCCase: state.createLCCase,
    generateLCPack: state.generateLCPack,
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
  const [milestoneFilter, setMilestoneFilter] = useState("all");
  const [bankFilter, setBankFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [message, setMessage] = useState("");

  const paymentById = useMemo(
    () => payments.reduce<Record<string, (typeof payments)[number]>>((acc, payment) => ({ ...acc, [payment.id]: payment }), {}),
    [payments],
  );
  const piById = useMemo(
    () => proformaInvoices.reduce<Record<string, (typeof proformaInvoices)[number]>>((acc, pi) => ({ ...acc, [pi.id]: pi }), {}),
    [proformaInvoices],
  );
  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, customer) => ({ ...acc, [customer.id]: customer.displayName }), {}),
    [customers],
  );
  const customerOptions = useMemo(
    () => ["all", ...Array.from(new Set(lcCases.map((lcCase) => lcCase.customerId)))],
    [lcCases],
  );

  const initialPayment =
    (workflowOrder?.paymentId ? eligiblePayments.find((payment) => payment.id === workflowOrder.paymentId) : undefined) ??
    eligiblePayments.find((payment) => payment.id === preselectedPaymentId) ??
    eligiblePayments[0];
  const [panelOpen, setPanelOpen] = useState(false);
  const [newLC, setNewLC] = useState({
    paymentId: initialPayment?.id ?? "",
    issuingBank: "State Bank Trade Finance",
    expiryDate: "2026-05-30",
    terms: "Sight LC, standard documentation required.",
    lcNumber: initialPayment?.settlementDetails?.lcNumber ?? "",
    issueDate: initialPayment?.settlementDetails?.lcIssueDate ?? "",
    swiftRef: initialPayment?.settlementDetails?.lcSwiftRef ?? "",
    confirmedDate: initialPayment?.settlementDetails?.confirmationDate ?? "",
    lcCopyFile: initialPayment?.settlementDetails?.lcCopyFile ?? "",
    swiftCopyFile: initialPayment?.settlementDetails?.lcSwiftCopyFile ?? "",
  });

  const expiringCases = useMemo(
    () => lcCases.filter((lcCase) => lcCase.milestone !== "Closed" && daysUntil(lcCase.expiryDate) <= 14),
    [lcCases],
  );
  const unresolvedAlerts = useMemo(
    () => lcCases.reduce((count, lcCase) => count + lcCase.alerts.filter((alert) => !alert.resolved).length, 0),
    [lcCases],
  );

  const filteredCases = useMemo(
    () =>
      lcCases.filter((lcCase) => {
        if (
          workflowOrder &&
          lcCase.orderId !== workflowOrder.id &&
          lcCase.paymentId !== workflowOrder.paymentId &&
          lcCase.piId !== workflowOrder.piId
        ) {
          return false;
        }
        const term = search.toLowerCase();
        const piNo = piById[lcCase.piId]?.piNo.toLowerCase() ?? "";
        const customerName = customerById[lcCase.customerId]?.toLowerCase() ?? "";
        const matchesSearch =
          !term ||
          lcCase.lcNo.toLowerCase().includes(term) ||
          lcCase.paymentRef.toLowerCase().includes(term) ||
          lcCase.issuingBank.toLowerCase().includes(term) ||
          piNo.includes(term) ||
          customerName.includes(term);
        const matchesMilestone = milestoneFilter === "all" || lcCase.milestone === milestoneFilter;
        const matchesBank = bankFilter === "all" || lcCase.issuingBank === bankFilter;
        const matchesCustomer =
          workflowOrder ? true : customerFilter === "all" || lcCase.customerId === customerFilter;
        return matchesSearch && matchesMilestone && matchesBank && matchesCustomer;
      }),
    [bankFilter, customerById, customerFilter, lcCases, milestoneFilter, piById, search, workflowOrder],
  );

  const kpis = useMemo(
    () => [
      {
        id: "lc-kpi-1",
        label: "Total LC Cases",
        value: String(lcCases.length),
        delta: "Active tracker",
        trend: "flat" as const,
      },
      {
        id: "lc-kpi-2",
        label: "Expiring <= 14 Days",
        value: String(expiringCases.length),
        delta: expiringCases.length ? "Needs action" : "Clear",
        trend: expiringCases.length ? ("down" as const) : ("flat" as const),
      },
      {
        id: "lc-kpi-3",
        label: "Unresolved Alerts",
        value: String(unresolvedAlerts),
        delta: unresolvedAlerts ? "Monitor" : "Healthy",
        trend: unresolvedAlerts ? ("down" as const) : ("flat" as const),
      },
      {
        id: "lc-kpi-4",
        label: "Avg Utilization",
        value: `${Math.round(lcCases.reduce((sum, lcCase) => sum + lcCase.utilization, 0) / Math.max(lcCases.length, 1))}%`,
        delta: "Across open LC",
        trend: "up" as const,
      },
    ],
    [expiringCases.length, lcCases, unresolvedAlerts],
  );

  const activeFilterCount = useMemo(
    () =>
      Number(search.trim().length > 0) +
      Number(milestoneFilter !== "all") +
      Number(bankFilter !== "all") +
      Number(!workflowOrder && customerFilter !== "all"),
    [bankFilter, customerFilter, milestoneFilter, search, workflowOrder],
  );

  const getPrimaryAction = (lcCase: LCCase) => {
    if (lcCase.milestone === "Amended" || lcCase.milestone === "Expiring Soon") {
      return {
        label: "Generate LC Pack",
        run: () => {
          generateLCPack(lcCase.id, actorId);
          setMessage(`LC pack generated for ${lcCase.lcNo}.`);
        },
      };
    }

    return {
      label: "View Details",
      run: () => navigate(withOrderContext(`/lc/${lcCase.id}`)),
    };
  };

  const columns: DataColumn<LCCase>[] = [
    {
      key: "lcNo",
      header: "LC No",
      render: (lcCase) => (
        <button
          className="font-medium text-indigo-700 hover:underline"
          onClick={() => navigate(withOrderContext(`/lc/${lcCase.id}`))}
        >
          {lcCase.lcNo}
        </button>
      ),
    },
    { key: "paymentRef", header: "Payment Ref", render: (lcCase) => lcCase.paymentRef },
    {
      key: "lcRef",
      header: "LC Ref",
      render: (lcCase) => lcCase.referenceDetails?.lcNumber || lcCase.referenceDetails?.swiftRef || "Pending",
    },
    { key: "pi", header: "PI", render: (lcCase) => piById[lcCase.piId]?.piNo ?? "N/A" },
    { key: "customer", header: "Customer", render: (lcCase) => customerById[lcCase.customerId] ?? "N/A" },
    { key: "bank", header: "Issuing Bank", render: (lcCase) => lcCase.issuingBank },
    { key: "utilization", header: "Utilization", render: (lcCase) => `${lcCase.utilization}%` },
    {
      key: "milestone",
      header: "Milestone",
      render: (lcCase) => <StatusBadge status={lcCase.milestone} />,
    },
    { key: "expiry", header: "Expiry", render: (lcCase) => lcCase.expiryDate },
    {
      key: "actions",
      header: "Action",
      className: "w-36",
      render: (lcCase) => {
        const action = getPrimaryAction(lcCase);
        return (
          <button
            className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            onClick={(event) => {
              event.stopPropagation();
              action.run();
            }}
            title={action.label}
            aria-label={action.label}
          >
            {action.label}
          </button>
        );
      },
    },
  ];

  const onCreateCase = () => {
    const payment = paymentById[newLC.paymentId];
    if (!payment) {
      setMessage("Select a payment reference to create LC case.");
      return;
    }
    const pi = piById[payment.piId];
    if (!pi) {
      setMessage("Selected payment is missing linked PI context.");
      return;
    }
    const lcInstrument = isLCInstrument(payment.instrumentType) || payment.settlementDetails?.paymentCategory === "LC";
    if (lcInstrument && !newLC.lcNumber.trim()) {
      setMessage("LC case creation needs LC number.");
      return;
    }

    const lcCase = createLCCase({
      paymentId: payment.id,
      paymentRef: payment.paymentRef,
      piId: payment.piId,
      customerId: pi.customerId,
      amount: payment.amount,
      currency: payment.currency,
      issuingBank: newLC.issuingBank,
      expiryDate: newLC.expiryDate,
      terms: newLC.terms,
      referenceDetails: {
        lcNumber: newLC.lcNumber.trim() || undefined,
        issueDate: newLC.issueDate || undefined,
        swiftRef: newLC.swiftRef.trim() || undefined,
        confirmedDate: newLC.confirmedDate || undefined,
        lcCopyFile: newLC.lcCopyFile.trim() || undefined,
        swiftCopyFile: newLC.swiftCopyFile.trim() || undefined,
      },
      actorId,
    });
    setPanelOpen(false);
    setMessage(`${lcCase.lcNo} created.`);
    navigate(withOrderContext(`/lc/${lcCase.id}`));
  };

  const uniqueBanks = Array.from(new Set(lcCases.map((lcCase) => lcCase.issuingBank)));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Letter of Credit"
        subtitle="Review LC cases, monitor expiry and alerts, and move documentary work forward."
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
              onClick={() => setMessage(`Exported ${filteredCases.length} LC rows (demo action).`)}
              title="Export LC case list"
              aria-label="Export LC case list"
            >
              <Download className="h-4 w-4" />
            </button>
          </>
        }
        primaryAction={
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800"
            onClick={() => navigate(withOrderContext(`/lc/new${eligiblePayments[0]?.id ? `?paymentId=${encodeURIComponent(eligiblePayments[0].id)}` : ""}`))}
            title="Create LC case"
            aria-label="Create LC case"
          >
            <Plus className="h-4 w-4" />
          </button>
        }
      />

      {expiringCases.length ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {expiringCases.length} LC case(s) are within 14 days of expiry.
        </div>
      ) : null}
      {workflowOrder ? (
        <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm text-cyan-900">
          Workflow context active for order {workflowOrder.orderNo}. LC cases are filtered to this order chain.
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
          searchPlaceholder="Search by LC no, payment, PI, customer or bank"
          filters={[
            {
              id: "milestone",
              label: "Milestone",
              value: milestoneFilter,
              onChange: setMilestoneFilter,
              options: [
                { label: "All Milestones", value: "all" },
                { label: "LC Received", value: "LC Received" },
                { label: "Docs Required", value: "Docs Required" },
                { label: "Negotiation", value: "Negotiation" },
                { label: "Realization", value: "Realization" },
                { label: "Amended", value: "Amended" },
                { label: "Expiring Soon", value: "Expiring Soon" },
                { label: "Closed", value: "Closed" },
              ],
            },
            {
              id: "bank",
              label: "Bank",
              value: bankFilter,
              onChange: setBankFilter,
              options: [{ label: "All Banks", value: "all" }, ...uniqueBanks.map((bank) => ({ label: bank, value: bank }))],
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

      <DataTable columns={columns} rows={filteredCases} rowKey={(lcCase) => lcCase.id} />

      <SlidePanel
        open={panelOpen}
        title="Create LC Case"
        description="Link an LC case to payment context, capture LC references, and initialize milestone/checklist tracking."
        mode="fullscreen"
        onClose={() => setPanelOpen(false)}
      >
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Payment Reference</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={newLC.paymentId}
              onChange={(event) => {
                const nextPayment = paymentById[event.target.value];
                setNewLC((prev) => ({
                  ...prev,
                  paymentId: event.target.value,
                  lcNumber: nextPayment?.settlementDetails?.lcNumber ?? prev.lcNumber,
                  issueDate: nextPayment?.settlementDetails?.lcIssueDate ?? prev.issueDate,
                  expiryDate: nextPayment?.settlementDetails?.lcExpiryDate ?? prev.expiryDate,
                  swiftRef: nextPayment?.settlementDetails?.lcSwiftRef ?? prev.swiftRef,
                  confirmedDate: nextPayment?.settlementDetails?.confirmationDate ?? prev.confirmedDate,
                  lcCopyFile: nextPayment?.settlementDetails?.lcCopyFile ?? prev.lcCopyFile,
                  swiftCopyFile: nextPayment?.settlementDetails?.lcSwiftCopyFile ?? prev.swiftCopyFile,
                }));
              }}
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
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Issuing Bank</span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={newLC.issuingBank}
              onChange={(event) => setNewLC((prev) => ({ ...prev, issuingBank: event.target.value }))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Expiry Date</span>
            <input
              type="date"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={newLC.expiryDate}
              onChange={(event) => setNewLC((prev) => ({ ...prev, expiryDate: event.target.value }))}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">LC Number</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newLC.lcNumber}
                onChange={(event) => setNewLC((prev) => ({ ...prev, lcNumber: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Issue Date</span>
              <input
                type="date"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newLC.issueDate}
                onChange={(event) => setNewLC((prev) => ({ ...prev, issueDate: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">LC SWIFT Ref</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newLC.swiftRef}
                onChange={(event) => setNewLC((prev) => ({ ...prev, swiftRef: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Confirmed On</span>
              <input
                type="date"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newLC.confirmedDate}
                onChange={(event) => setNewLC((prev) => ({ ...prev, confirmedDate: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">LC Copy File</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newLC.lcCopyFile}
                onChange={(event) => setNewLC((prev) => ({ ...prev, lcCopyFile: event.target.value }))}
                placeholder="lc-copy.pdf"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">LC SWIFT File</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={newLC.swiftCopyFile}
                onChange={(event) => setNewLC((prev) => ({ ...prev, swiftCopyFile: event.target.value }))}
                placeholder="mt700.pdf"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Terms</span>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={newLC.terms}
              onChange={(event) => setNewLC((prev) => ({ ...prev, terms: event.target.value }))}
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              onClick={() => setPanelOpen(false)}
            >
              Cancel
            </button>
            <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white" onClick={onCreateCase}>
              Create Case
            </button>
          </div>
        </div>
      </SlidePanel>
    </div>
  );
}
