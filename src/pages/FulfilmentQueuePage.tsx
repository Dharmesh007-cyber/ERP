import { useEffect, useMemo, useState } from "react";
import { Download, Funnel } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { NextStageLinkCard } from "../components/shared/NextStageLinkCard";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useFulfilmentStore } from "../store/fulfilment-store";
import { useSalesOrderStore } from "../store/order-store";
import { useShipmentStore } from "../store/shipment-store";
import type { FulfilmentTask } from "../types/domain";

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-sales-01";
}

export function FulfilmentQueuePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentRole = useDemoStore((state) => state.currentRole);
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const { salesOrders } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
  }));
  const {
    fulfilmentTasks,
    syncReleasedOrders,
  } = useFulfilmentStore((state) => ({
    fulfilmentTasks: state.fulfilmentTasks,
    syncReleasedOrders: state.syncReleasedOrders,
  }));
  const { shipments } = useShipmentStore((state) => ({
    shipments: state.shipments,
  }));

  const actorId = actorIdForRole(currentRole, users);
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    syncReleasedOrders(salesOrders, actorId);
  }, [actorId, salesOrders, syncReleasedOrders]);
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

  const orderById = useMemo(
    () => salesOrders.reduce<Record<string, (typeof salesOrders)[number]>>((acc, order) => ({ ...acc, [order.id]: order }), {}),
    [salesOrders],
  );
  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, customer) => ({ ...acc, [customer.id]: customer.displayName }), {}),
    [customers],
  );
  const customerOptions = useMemo(
    () => ["all", ...Array.from(new Set(salesOrders.map((order) => order.customerId)))],
    [salesOrders],
  );
  const latestShipmentByOrderId = useMemo(
    () =>
      shipments.reduce<Record<string, (typeof shipments)[number]>>((acc, shipment) => {
        const existing = acc[shipment.orderId];
        if (!existing || shipment.updatedAt > existing.updatedAt) {
          acc[shipment.orderId] = shipment;
        }
        return acc;
      }, {}),
    [shipments],
  );

  const filteredTasks = useMemo(
    () =>
      fulfilmentTasks.filter((task) => {
        if (workflowOrder && task.orderId !== workflowOrder.id) {
          return false;
        }
        const order = orderById[task.orderId];
        const customerName = order ? customerById[order.customerId] ?? "" : "";
        const searchTerm = search.toLowerCase();
        const matchesSearch =
          !searchTerm ||
          (order?.orderNo ?? "").toLowerCase().includes(searchTerm) ||
          customerName.toLowerCase().includes(searchTerm) ||
          task.availabilityStatus.toLowerCase().includes(searchTerm);
        const matchesPriority = priorityFilter === "all" || task.priority === priorityFilter;
        const matchesStatus = statusFilter === "all" || task.availabilityStatus === statusFilter;
        const matchesCustomer =
          workflowOrder ? true : customerFilter === "all" || (order?.customerId ?? "") === customerFilter;
        return matchesSearch && matchesPriority && matchesStatus && matchesCustomer;
      }),
    [customerById, customerFilter, fulfilmentTasks, orderById, priorityFilter, search, statusFilter, workflowOrder],
  );

  const shortageTasks = useMemo(
    () =>
      fulfilmentTasks.filter((task) =>
        task.lineAllocations.some((line) => line.availableQty < line.orderedQty || line.status === "Short"),
      ),
    [fulfilmentTasks],
  );

  const kpis = useMemo(
    () => [
      {
        id: "ful-kpi-1",
        label: "Queue Size",
        value: String(fulfilmentTasks.length),
        delta: "Released orders",
        trend: "flat" as const,
      },
      {
        id: "ful-kpi-2",
        label: "Shortage Alerts",
        value: String(shortageTasks.length),
        delta: shortageTasks.length ? "Needs action" : "Clear",
        trend: shortageTasks.length ? ("down" as const) : ("flat" as const),
      },
      {
        id: "ful-kpi-3",
        label: "Production Requests",
        value: String(fulfilmentTasks.filter((task) => task.productionRequired).length),
        delta: "Factory load",
        trend: "up" as const,
      },
      {
        id: "ful-kpi-4",
        label: "Ready to Dispatch",
        value: String(fulfilmentTasks.filter((task) => task.availabilityStatus === "Ready to Dispatch").length),
        delta: "Execution ready",
        trend: "up" as const,
      },
    ],
    [fulfilmentTasks, shortageTasks.length],
  );

  const activeFilterCount = useMemo(
    () =>
      Number(search.trim().length > 0) +
      Number(priorityFilter !== "all") +
      Number(statusFilter !== "all") +
      Number(!workflowOrder && customerFilter !== "all"),
    [customerFilter, priorityFilter, search, statusFilter, workflowOrder],
  );

  const columns: DataColumn<FulfilmentTask>[] = [
    {
      key: "orderNo",
      header: "Order",
      render: (task) => (
        <button
          className="font-medium text-indigo-700 hover:underline"
          onClick={() => navigate(`/fulfilment/${task.orderId}?orderId=${task.orderId}`)}
        >
          {orderById[task.orderId]?.orderNo ?? task.orderId}
        </button>
      ),
    },
    { key: "customer", header: "Customer", render: (task) => customerById[orderById[task.orderId]?.customerId ?? ""] ?? "N/A" },
    { key: "status", header: "Availability", render: (task) => <StatusBadge status={task.availabilityStatus} /> },
    { key: "reserved", header: "Reserved %", render: (task) => `${task.reservedQty}%` },
    { key: "production", header: "Production", render: (task) => <StatusBadge status={task.productionRequired ? "Pending" : "Clear"} /> },
    { key: "packing", header: "Packing", render: (task) => <StatusBadge status={task.packingRequired ? "Pending" : "Clear"} /> },
    { key: "eta", header: "Dispatch ETA", render: (task) => task.dispatchEta },
    { key: "priority", header: "Priority", render: (task) => <StatusBadge status={task.priority} /> },
    {
      key: "actions",
      header: "Action",
      className: "w-48",
      render: (task) => {
        const nextShipment = latestShipmentByOrderId[task.orderId];
        const converted = Boolean(nextShipment);
        const canConvert = !nextShipment && task.availabilityStatus === "Ready to Dispatch";
        return (
          canConvert ? (
            <button
              className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              onClick={(event) => {
                event.stopPropagation();
                navigate(`/shipments/new?orderId=${task.orderId}`);
              }}
            >
              Create Shipment
            </button>
          ) : converted && nextShipment ? (
            <NextStageLinkCard
              label="Shipment"
              itemId={nextShipment.shipmentNo}
              onClick={() => navigate(`/shipments/${nextShipment.id}?orderId=${task.orderId}`)}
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
        title="Dispatch Planning"
        subtitle="Plan dispatch and move ready orders to shipment."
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
              onClick={() => setMessage(`Exported ${filteredTasks.length} dispatch planning rows (demo action).`)}
              title="Export dispatch planning queue"
              aria-label="Export dispatch planning queue"
            >
              <Download className="h-4 w-4" />
            </button>
          </>
        }
      />

      {shortageTasks.length ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {shortageTasks.length} order(s) have stock shortages and remain blocked in dispatch planning.
        </div>
      ) : null}
      {workflowOrder ? (
        <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm text-cyan-900">
          Workflow context: {workflowOrder.orderNo}. Showing only this order.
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
          searchPlaceholder="Search by order, customer or status"
          filters={[
            {
              id: "priority",
              label: "Priority",
              value: priorityFilter,
              onChange: setPriorityFilter,
              options: [
                { label: "All Priorities", value: "all" },
                { label: "High", value: "High" },
                { label: "Medium", value: "Medium" },
                { label: "Low", value: "Low" },
              ],
            },
            {
              id: "status",
              label: "Availability",
              value: statusFilter,
              onChange: setStatusFilter,
              options: [
                { label: "All States", value: "all" },
                { label: "Awaiting Allocation", value: "Awaiting Allocation" },
                { label: "Partially Reserved", value: "Partially Reserved" },
                { label: "Reserved", value: "Reserved" },
                { label: "Production Requested", value: "Production Requested" },
                { label: "Packing Requested", value: "Packing Requested" },
                { label: "Ready to Dispatch", value: "Ready to Dispatch" },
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

      <DataTable columns={columns} rows={filteredTasks} rowKey={(task) => task.id} />
    </div>
  );
}
