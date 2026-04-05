import { useEffect, useMemo, useState } from "react";
import { Check, Download, Funnel, GitBranch, Plus, Truck } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { salesOrderReleaseBlockers } from "../lib/order-utils";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { usePaymentStore } from "../store/payment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import { useQuoteStore } from "../store/quote-store";
import { useSalesOrderStore } from "../store/order-store";
import type { SalesOrder } from "../types/domain";

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-sales-01";
}

export function OrdersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedCustomerId = searchParams.get("customerId") ?? "all";
  const currentRole = useDemoStore((state) => state.currentRole);
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const startOrderWorkflow = useDemoStore((state) => state.startOrderWorkflow);
  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({
    proformaInvoices: state.proformaInvoices,
  }));
  const quotes = useQuoteStore((state) => state.quotes);
  const { payments } = usePaymentStore((state) => ({
    payments: state.payments,
  }));
  const { salesOrders, submitOrderForReview, releaseToOperations } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
    submitOrderForReview: state.submitOrderForReview,
    releaseToOperations: state.releaseToOperations,
  }));

  const actorId = actorIdForRole(currentRole, users);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [complianceFilter, setComplianceFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState(preselectedCustomerId);
  const [filtersOpen, setFiltersOpen] = useState(preselectedCustomerId !== "all");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!workflowModeEnabled) {
      return;
    }
    const candidateOrderId = searchParams.get("orderId") ?? workflowOrderId;
    if (!candidateOrderId) {
      return;
    }
    navigate(`/orders/${encodeURIComponent(candidateOrderId)}?orderId=${encodeURIComponent(candidateOrderId)}`, {
      replace: true,
    });
  }, [navigate, searchParams, workflowModeEnabled, workflowOrderId]);

  const piById = useMemo(
    () => proformaInvoices.reduce<Record<string, string>>((acc, pi) => ({ ...acc, [pi.id]: pi.piNo }), {}),
    [proformaInvoices],
  );
  const quoteById = useMemo(
    () => quotes.reduce<Record<string, string>>((acc, quote) => ({ ...acc, [quote.id]: quote.quoteNo }), {}),
    [quotes],
  );
  const quoteByPIId = useMemo(
    () =>
      proformaInvoices.reduce<Record<string, string>>(
        (acc, pi) => ({ ...acc, [pi.id]: quoteById[pi.quoteId] ?? "N/A" }),
        {},
      ),
    [proformaInvoices, quoteById],
  );
  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, customer) => ({ ...acc, [customer.id]: customer.displayName }), {}),
    [customers],
  );
  const paymentById = useMemo(
    () => payments.reduce<Record<string, (typeof payments)[number]>>((acc, payment) => ({ ...acc, [payment.id]: payment }), {}),
    [payments],
  );
  const customerOptions = useMemo(
    () => customers.map((customer) => ({ label: customer.displayName, value: customer.id })),
    [customers],
  );

  const filteredOrders = useMemo(
    () =>
      salesOrders.filter((order) => {
        const term = search.toLowerCase();
        const matchesSearch =
          !term ||
          order.orderNo.toLowerCase().includes(term) ||
          (piById[order.piId] ?? "").toLowerCase().includes(term) ||
          (quoteByPIId[order.piId] ?? "").toLowerCase().includes(term) ||
          (customerById[order.customerId] ?? "").toLowerCase().includes(term);
        const matchesStatus = statusFilter === "all" || order.status === statusFilter;
        const matchesCompliance = complianceFilter === "all" || order.complianceStatus === complianceFilter;
        const matchesCustomer = customerFilter === "all" || order.customerId === customerFilter;
        return matchesSearch && matchesStatus && matchesCompliance && matchesCustomer;
      }),
    [complianceFilter, customerById, customerFilter, piById, quoteByPIId, salesOrders, search, statusFilter],
  );

  const kpis = useMemo(
    () => [
      {
        id: "so-kpi-1",
        label: "Total Orders",
        value: String(salesOrders.length),
        delta: "Commercial pipeline",
        trend: "flat" as const,
      },
      {
        id: "so-kpi-2",
        label: "Pending Review",
        value: String(salesOrders.filter((order) => order.status === "Pending Review").length),
        delta: "Approval queue",
        trend: "down" as const,
      },
      {
        id: "so-kpi-3",
        label: "Approved",
        value: String(salesOrders.filter((order) => order.status === "Approved").length),
        delta: "Ready for release checks",
        trend: "up" as const,
      },
      {
        id: "so-kpi-4",
        label: "Released",
        value: String(salesOrders.filter((order) => order.status === "Released to Operations").length),
        delta: "Operations handoff",
        trend: "up" as const,
      },
    ],
    [salesOrders],
  );

  const activeFilterCount = useMemo(
    () =>
      Number(search.trim().length > 0) +
      Number(statusFilter !== "all") +
      Number(complianceFilter !== "all") +
      Number(customerFilter !== "all"),
    [complianceFilter, customerFilter, search, statusFilter],
  );

  const getPrimaryAction = (order: SalesOrder) => {
    if (
      (currentRole === "sales_manager" || currentRole === "sales_head" || currentRole === "admin") &&
      (order.status === "Draft" || order.status === "On Hold")
    ) {
      return {
        label: "Submit for review",
        icon: Check,
        run: () => {
          submitOrderForReview(order.id, actorId);
          setMessage(`${order.orderNo} submitted for review.`);
        },
      };
    }

    if (order.status === "Approved") {
      return {
        label: "Release to operations",
        icon: Truck,
        run: () => {
          const payment = order.paymentId ? paymentById[order.paymentId] : undefined;
          const blockers = salesOrderReleaseBlockers(order, payment);
          if (blockers.length) {
            setMessage(`Release blocked for ${order.orderNo}: ${blockers[0]}`);
            return;
          }
          releaseToOperations(order.id, actorId);
          setMessage(`${order.orderNo} released to operations.`);
        },
      };
    }

    return null;
  };

  const columns: DataColumn<SalesOrder>[] = [
    {
      key: "orderNo",
      header: "Order No",
      render: (order) => (
        <button className="font-medium text-indigo-700 hover:underline" onClick={() => navigate(`/orders/${order.id}`)}>
          {order.orderNo}
        </button>
      ),
    },
    { key: "quote", header: "Quote", render: (order) => quoteByPIId[order.piId] ?? "N/A" },
    { key: "pi", header: "PI", render: (order) => piById[order.piId] ?? "N/A" },
    { key: "customer", header: "Customer", render: (order) => customerById[order.customerId] ?? "N/A" },
    {
      key: "amount",
      header: "Amount",
      render: (order) => `${order.currency} ${order.amount.toLocaleString()}`,
    },
    { key: "status", header: "Status", render: (order) => <StatusBadge status={order.status} /> },
    { key: "compliance", header: "Compliance", render: (order) => <StatusBadge status={order.complianceStatus} /> },
    {
      key: "workflow",
      header: "Workflow",
      className: "w-16",
      render: (order) => (
        <button
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-cyan-300 bg-cyan-50 text-cyan-800 transition hover:bg-cyan-100"
          onClick={(event) => {
            event.stopPropagation();
            startOrderWorkflow(order.id);
            navigate(`/orders/${order.id}?orderId=${encodeURIComponent(order.id)}`);
          }}
          title="Open workflow view"
          aria-label="Open workflow view"
        >
          <GitBranch className="h-3.5 w-3.5" />
        </button>
      ),
    },
    {
      key: "risk",
      header: "Risk Flags",
      render: (order) => (order.riskFlags.length ? `${order.riskFlags.length} open` : "Clear"),
    },
    {
      key: "actions",
      header: "Action",
      className: "w-20",
      render: (order) => {
        const action = getPrimaryAction(order);
        if (!action) {
          return <span className="text-xs font-medium text-slate-400">-</span>;
        }
        const ActionIcon = action.icon;

        return (
          <button
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 text-slate-700 transition hover:bg-slate-50"
            onClick={(event) => {
              event.stopPropagation();
              action.run();
            }}
            title={action.label}
            aria-label={action.label}
          >
            <ActionIcon className="h-3.5 w-3.5" />
          </button>
        );
      },
    },
  ];

  const canCreateOrder = currentRole !== "operations_team";

  return (
    <div className="space-y-4">
      <PageHeader
        title="Orders"
        subtitle="Quotations converted to orders with readiness, approvals, and release state."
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
              onClick={() => setMessage(`Exported ${filteredOrders.length} order rows (demo action).`)}
              title="Export order list"
              aria-label="Export order list"
            >
              <Download className="h-4 w-4" />
            </button>
          </>
        }
        primaryAction={
          canCreateOrder ? (
            <button
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800"
              onClick={() => navigate("/orders/new")}
              title="Create order"
              aria-label="Create order"
            >
              <Plus className="h-4 w-4" />
            </button>
          ) : null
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
          searchPlaceholder="Search by order no, quote, PI or customer"
          filters={[
            {
              id: "status",
              label: "Order Status",
              value: statusFilter,
              onChange: setStatusFilter,
              options: [
                { label: "All Statuses", value: "all" },
                { label: "Draft", value: "Draft" },
                { label: "Pending Review", value: "Pending Review" },
                { label: "Approved", value: "Approved" },
                { label: "Released to Operations", value: "Released to Operations" },
                { label: "On Hold", value: "On Hold" },
                { label: "Rejected", value: "Rejected" },
              ],
            },
            {
              id: "compliance",
              label: "Compliance",
              value: complianceFilter,
              onChange: setComplianceFilter,
              options: [
                { label: "All States", value: "all" },
                { label: "Pending", value: "Pending" },
                { label: "Cleared", value: "Cleared" },
                { label: "Blocked", value: "Blocked" },
              ],
            },
            {
              id: "customer",
              label: "Customer",
              value: customerFilter,
              onChange: setCustomerFilter,
              options: [{ label: "All Customers", value: "all" }, ...customerOptions],
            },
          ]}
        />
      ) : null}

      <DataTable columns={columns} rows={filteredOrders} rowKey={(order) => order.id} />
    </div>
  );
}
