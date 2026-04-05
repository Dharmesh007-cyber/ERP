import { useMemo, useState } from "react";
import { ArrowUpRight, Download, Funnel } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { EmptyState } from "../components/shared/EmptyState";
import { FilterBar } from "../components/shared/FilterBar";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { useAcknowledgementStore } from "../store/ack-store";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { usePaymentStore } from "../store/payment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import { useQuoteStore } from "../store/quote-store";
import { useSalesOrderStore } from "../store/order-store";
import type { ApprovalTask } from "../types/domain";

type TaskUrgency = "Overdue" | "Due Today" | "Due Soon" | "Upcoming";

interface InboxTask extends ApprovalTask {
  urgency: TaskUrgency;
  dueInDays: number;
}

const documentApprovalTasks: ApprovalTask[] = [
  {
    id: "doc-apr-001",
    module: "Documents",
    reference: "DOC-PACK-031",
    customer: "Meridian Petrochem",
    requestedBy: "Mira Sen",
    dueDate: "2026-03-11",
    amount: "N/A",
    status: "Awaiting Clarification",
    route: "/documents",
    visibleTo: ["sales_head", "finance_team", "admin"],
  },
  {
    id: "doc-apr-002",
    module: "Documents",
    reference: "DOC-PACK-034",
    customer: "Aster Commodities",
    requestedBy: "Mira Sen",
    dueDate: "2026-03-13",
    amount: "N/A",
    status: "Pending Review",
    route: "/documents",
    visibleTo: ["finance_team", "admin"],
  },
];

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";

type InboxAction = {
  label: string;
  run: () => void;
};

function daysToDue(dueDate: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dueDate}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function urgencyFromDays(days: number): TaskUrgency {
  if (days < 0) {
    return "Overdue";
  }
  if (days === 0) {
    return "Due Today";
  }
  if (days <= 2) {
    return "Due Soon";
  }
  return "Upcoming";
}

function datePart(value: string) {
  return value.slice(0, 10);
}

export function ApprovalsPage() {
  const navigate = useNavigate();
  const currentRole = useDemoStore((state) => state.currentRole);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [urgencyFilter, setUrgencyFilter] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [message, setMessage] = useState("");

  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const { quotes } = useQuoteStore((state) => ({ quotes: state.quotes }));
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({
    proformaInvoices: state.proformaInvoices,
  }));
  const { payments } = usePaymentStore((state) => ({ payments: state.payments }));
  const { acknowledgements } = useAcknowledgementStore((state) => ({
    acknowledgements: state.acknowledgements,
  }));
  const { salesOrders } = useSalesOrderStore((state) => ({ salesOrders: state.salesOrders }));

  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, customer) => ({ ...acc, [customer.id]: customer.displayName }), {}),
    [customers],
  );
  const userById = useMemo(
    () => users.reduce<Record<string, string>>((acc, user) => ({ ...acc, [user.id]: user.name }), {}),
    [users],
  );
  const piById = useMemo(
    () => proformaInvoices.reduce<Record<string, (typeof proformaInvoices)[number]>>((acc, pi) => ({ ...acc, [pi.id]: pi }), {}),
    [proformaInvoices],
  );

  const tasks = useMemo<InboxTask[]>(() => {
    const quoteTasks: ApprovalTask[] = quotes.reduce<ApprovalTask[]>((acc, quote) => {
      if (quote.status === "Pending Sales Head") {
        acc.push({
          id: `task-quote-${quote.id}`,
          module: "Quotation",
          reference: quote.quoteNo,
          customer: customerById[quote.customerId] ?? "Unknown Customer",
          requestedBy: userById[quote.createdBy] ?? quote.createdBy,
          dueDate: quote.validityDate,
          amount: `${quote.currency} ${quote.totals.grandTotal.toLocaleString()}`,
          status: "Pending Review",
          route: `/quotes/${quote.id}`,
          visibleTo: ["sales_head", "admin"],
        });
      }
      if (quote.status === "Pending Finance") {
        acc.push({
          id: `task-quote-${quote.id}`,
          module: "Quotation",
          reference: quote.quoteNo,
          customer: customerById[quote.customerId] ?? "Unknown Customer",
          requestedBy: userById[quote.createdBy] ?? quote.createdBy,
          dueDate: quote.validityDate,
          amount: `${quote.currency} ${quote.totals.grandTotal.toLocaleString()}`,
          status: "Pending Finance",
          route: `/quotes/${quote.id}`,
          visibleTo: ["finance_team", "admin"],
        });
      }
      return acc;
    }, []);

    const piTasks: ApprovalTask[] = proformaInvoices
      .filter((pi) => pi.status === "Pending Approval")
      .map((pi) => ({
        id: `task-pi-${pi.id}`,
        module: "Proforma Invoice",
        reference: pi.piNo,
        customer: customerById[pi.customerId] ?? "Unknown Customer",
        requestedBy: userById[pi.createdBy] ?? pi.createdBy,
        dueDate: datePart(pi.updatedAt),
        amount: `${pi.currency} ${(pi.lineItems.reduce((sum, item) => sum + item.amount, 0) + pi.charges.freight + pi.charges.insurance + pi.charges.taxes + pi.charges.other).toLocaleString()}`,
        status: "Pending Review",
        route: `/proforma-invoices/${pi.id}`,
        visibleTo: ["finance_team", "admin"],
      }));

    const paymentTasks: ApprovalTask[] = payments
      .filter((payment) => payment.approvalRequired)
      .map((payment) => ({
        id: `task-payment-${payment.id}`,
        module: "Payment",
        reference: payment.paymentRef,
        customer: customerById[piById[payment.piId]?.customerId ?? ""] ?? "Unknown Customer",
        requestedBy: userById[payment.createdBy] ?? payment.createdBy,
        dueDate: datePart(payment.updatedAt),
        amount: `${payment.currency} ${payment.amount.toLocaleString()}`,
        status: "Pending Finance",
        route: `/payments/${payment.id}`,
        visibleTo: ["finance_team", "admin"],
      }));

    const acknowledgementTasks: ApprovalTask[] = acknowledgements
      .filter((ack) => ack.status === "Pending Finance Approval")
      .map((ack) => ({
        id: `task-ack-${ack.id}`,
        module: "Acknowledgement",
        reference: ack.ackNo,
        customer: customerById[ack.customerId] ?? "Unknown Customer",
        requestedBy: userById[ack.createdBy] ?? ack.createdBy,
        dueDate: datePart(ack.updatedAt),
        amount: paymentTasks.find((task) => task.reference === ack.paymentRef)?.amount ?? "N/A",
        status: "Pending Finance",
        route: `/acknowledgements/${ack.id}`,
        visibleTo: ["finance_team", "admin"],
      }));

    const orderTasks: ApprovalTask[] = salesOrders.reduce<ApprovalTask[]>((acc, order) => {
      if (order.status === "On Hold") {
        acc.push({
          id: `task-order-${order.id}`,
          module: "Sales Order",
          reference: order.orderNo,
          customer: customerById[order.customerId] ?? "Unknown Customer",
          requestedBy: userById[order.createdBy] ?? order.createdBy,
          dueDate: datePart(order.updatedAt),
          amount: `${order.currency} ${order.amount.toLocaleString()}`,
          status: "Escalated",
          route: `/orders/${order.id}`,
          visibleTo: ["sales_head", "finance_team", "admin"],
        });
        return acc;
      }
      if (order.status !== "Pending Review") {
        return acc;
      }
      const pendingStep = order.approvalTrail.find((step) => step.status === "Pending");
      if (pendingStep?.role === "finance_team") {
        acc.push({
          id: `task-order-${order.id}`,
          module: "Sales Order",
          reference: order.orderNo,
          customer: customerById[order.customerId] ?? "Unknown Customer",
          requestedBy: userById[order.createdBy] ?? order.createdBy,
          dueDate: datePart(order.updatedAt),
          amount: `${order.currency} ${order.amount.toLocaleString()}`,
          status: "Pending Finance",
          route: `/orders/${order.id}`,
          visibleTo: ["finance_team", "admin"],
        });
        return acc;
      }
      acc.push({
        id: `task-order-${order.id}`,
        module: "Sales Order",
        reference: order.orderNo,
        customer: customerById[order.customerId] ?? "Unknown Customer",
        requestedBy: userById[order.createdBy] ?? order.createdBy,
        dueDate: datePart(order.updatedAt),
        amount: `${order.currency} ${order.amount.toLocaleString()}`,
        status: "Pending Review",
        route: `/orders/${order.id}`,
        visibleTo: ["sales_head", "admin"],
      });
      return acc;
    }, []);

    return [...quoteTasks, ...piTasks, ...paymentTasks, ...acknowledgementTasks, ...orderTasks, ...documentApprovalTasks]
      .filter((task) => task.visibleTo.includes(currentRole))
      .map((task) => {
        const dueInDays = daysToDue(task.dueDate);
        return {
          ...task,
          dueInDays,
          urgency: urgencyFromDays(dueInDays),
        };
      })
      .sort((a, b) => a.dueInDays - b.dueInDays);
  }, [acknowledgements, currentRole, customerById, payments, piById, proformaInvoices, quotes, salesOrders, userById]);

  const moduleCounts = useMemo(
    () =>
      tasks.reduce<Record<string, number>>((acc, task) => {
        acc[task.module] = (acc[task.module] ?? 0) + 1;
        return acc;
      }, {}),
    [tasks],
  );
  const urgencyCounts = useMemo(
    () =>
      tasks.reduce<Record<TaskUrgency, number>>(
        (acc, task) => ({
          ...acc,
          [task.urgency]: acc[task.urgency] + 1,
        }),
        { Overdue: 0, "Due Today": 0, "Due Soon": 0, Upcoming: 0 },
      ),
    [tasks],
  );

  const moduleOptions = useMemo(() => Array.from(new Set(tasks.map((task) => task.module))).sort(), [tasks]);

  const filteredTasks = useMemo(
    () =>
      tasks.filter((task) => {
        const searchTerm = search.toLowerCase();
        const matchesSearch =
          !searchTerm ||
          task.reference.toLowerCase().includes(searchTerm) ||
          task.customer.toLowerCase().includes(searchTerm) ||
          task.module.toLowerCase().includes(searchTerm);
        const matchesStatus = statusFilter === "all" || task.status === statusFilter;
        const matchesModule = moduleFilter === "all" || task.module === moduleFilter;
        const matchesUrgency = urgencyFilter === "all" || task.urgency === urgencyFilter;
        return matchesSearch && matchesStatus && matchesModule && matchesUrgency;
      }),
    [moduleFilter, search, statusFilter, tasks, urgencyFilter],
  );

  const activeFilterCount = useMemo(
    () =>
      Number(search.trim().length > 0) + Number(statusFilter !== "all") + Number(moduleFilter !== "all") + Number(urgencyFilter !== "all"),
    [moduleFilter, search, statusFilter, urgencyFilter],
  );

  const getPrimaryAction = (task: InboxTask): InboxAction => ({
    label: "Open approval",
    run: () => navigate(task.route),
  });

  const columns: DataColumn<InboxTask>[] = [
    { key: "module", header: "Module", render: (task) => task.module },
    {
      key: "reference",
      header: "Reference",
      render: (task) => (
        <button className="font-medium text-indigo-700 hover:underline" onClick={() => navigate(task.route)}>
          {task.reference}
        </button>
      ),
    },
    { key: "customer", header: "Customer", render: (task) => task.customer },
    { key: "requestedBy", header: "Requested By", render: (task) => task.requestedBy },
    { key: "dueDate", header: "Due Date", render: (task) => task.dueDate },
    { key: "urgency", header: "Urgency", render: (task) => <StatusBadge status={task.urgency} /> },
    { key: "amount", header: "Amount", render: (task) => task.amount },
    { key: "status", header: "Status", render: (task) => <StatusBadge status={task.status} /> },
    {
      key: "actions",
      header: "Next Step",
      className: "w-20",
      render: (task) => {
        const action = getPrimaryAction(task);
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
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Approvals"
        subtitle="Role-based approval queue across quotations, finance, documents, and orders."
        chips={
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
              Pending: {tasks.length}
            </span>
            <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700">
              Overdue: {urgencyCounts.Overdue}
            </span>
          </div>
        }
        secondaryActions={
          <>
            <button
              type="button"
              className={`${filtersOpen ? iconButtonPrimaryClass : iconButtonClass}`}
              onClick={() => setFiltersOpen((previous) => !previous)}
              title={`Toggle filters${activeFilterCount ? ` (${activeFilterCount} active)` : ""}`}
              aria-label={`Toggle filters${activeFilterCount ? ` (${activeFilterCount} active)` : ""}`}
            >
              <Funnel className="h-4 w-4" />
            </button>
            <button
              className={iconButtonClass}
              onClick={() => setMessage(`Exported ${filteredTasks.length} approval rows (demo action).`)}
              title="Export approval queue"
              aria-label="Export approval queue"
            >
              <Download className="h-4 w-4" />
            </button>
          </>
        }
      />

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>
      ) : null}

      {!tasks.length ? (
        <EmptyState
          title="No approvals for this role"
          description="Switch to Sales Head, Finance Team, or Admin to view pending review tasks."
        />
      ) : (
        <>
          <section className="grid gap-4 xl:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">By Module</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(moduleCounts).map(([module, count]) => (
                  <span key={module} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700">
                    {module}: {count}
                  </span>
                ))}
              </div>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">By Urgency</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {(Object.keys(urgencyCounts) as TaskUrgency[]).map((urgency) => (
                  <span key={urgency} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700">
                    {urgency}: {urgencyCounts[urgency]}
                  </span>
                ))}
              </div>
            </section>
          </section>

          {filtersOpen ? (
            <FilterBar
              searchValue={search}
              onSearchChange={setSearch}
              searchPlaceholder="Search by module, customer or reference"
              filters={[
                {
                  id: "status",
                  label: "Status",
                  value: statusFilter,
                  onChange: setStatusFilter,
                  options: [
                    { label: "All Statuses", value: "all" },
                    { label: "Pending Review", value: "Pending Review" },
                    { label: "Pending Finance", value: "Pending Finance" },
                    { label: "Awaiting Clarification", value: "Awaiting Clarification" },
                    { label: "Escalated", value: "Escalated" },
                  ],
                },
                {
                  id: "module",
                  label: "Module",
                  value: moduleFilter,
                  onChange: setModuleFilter,
                  options: [
                    { label: "All Modules", value: "all" },
                    ...moduleOptions.map((module) => ({ label: module, value: module })),
                  ],
                },
                {
                  id: "urgency",
                  label: "Urgency",
                  value: urgencyFilter,
                  onChange: setUrgencyFilter,
                  options: [
                    { label: "All States", value: "all" },
                    { label: "Overdue", value: "Overdue" },
                    { label: "Due Today", value: "Due Today" },
                    { label: "Due Soon", value: "Due Soon" },
                    { label: "Upcoming", value: "Upcoming" },
                  ],
                },
              ]}
            />
          ) : null}
          <DataTable columns={columns} rows={filteredTasks} rowKey={(task) => task.id} onRowClick={(task) => navigate(task.route)} />
        </>
      )}
    </div>
  );
}
