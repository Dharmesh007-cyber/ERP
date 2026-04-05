import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, Factory, LayoutGrid, MessageSquare, PackageCheck, Truck } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { EmptyState } from "../components/shared/EmptyState";
import { RightRail } from "../components/shared/RightRail";
import { StatusBadge } from "../components/shared/StatusBadge";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useFulfilmentStore } from "../store/fulfilment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import { useSalesOrderStore } from "../store/order-store";
import type { FulfilmentActivity, FulfilmentTask, TimelineEvent } from "../types/domain";

type WorkspaceTab = "overview" | "allocation" | "activity";

type WorkflowAction = {
  label: string;
  icon: typeof PackageCheck;
  run: () => void;
};

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "allocation", label: "Allocation", icon: PackageCheck },
  { id: "activity", label: "Activity", icon: MessageSquare },
] as const;

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";
const primaryButtonClass = "rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800";
const secondaryButtonClass =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-sales-01";
}

function fulfilmentActivityToTimeline(activity: FulfilmentActivity, users: { id: string; name: string }[]): TimelineEvent {
  return {
    id: activity.id,
    title: activity.title,
    description: activity.description,
    timestamp: activity.timestamp,
    actor: users.find((user) => user.id === activity.actorId)?.name ?? "System",
    visibleTo: ["operations_team", "admin", "finance_team", "sales_manager", "sales_head"],
  };
}

function workflowActionsForTask(
  task: FulfilmentTask,
  actorId: string,
  setMessage: (message: string) => void,
  handlers: {
    reserveStock: (orderId: string, actorId: string) => void;
    raiseProductionRequest: (orderId: string, actorId: string) => void;
    raisePackingRequest: (orderId: string, actorId: string) => void;
    openShipmentBuilder: () => void;
  },
): WorkflowAction[] {
  const hasShortage = task.lineAllocations.some((line) => line.availableQty < line.orderedQty || line.status === "Short");
  const actions: WorkflowAction[] = [];

  if (task.availabilityStatus === "Awaiting Allocation" || task.availabilityStatus === "Partially Reserved") {
    actions.push({
      label: "Reserve Max",
      icon: PackageCheck,
      run: () => {
        handlers.reserveStock(task.orderId, actorId);
        setMessage("Reservation applied up to available stock.");
      },
    });
  }

  if (hasShortage && !task.productionRequired) {
    actions.push({
      label: "Raise Production",
      icon: Factory,
      run: () => {
        handlers.raiseProductionRequest(task.orderId, actorId);
        setMessage("Production request raised.");
      },
    });
  }

  if (!task.packingRequired && (task.availabilityStatus === "Reserved" || task.availabilityStatus === "Production Requested")) {
    actions.push({
      label: "Raise Packing",
      icon: PackageCheck,
      run: () => {
        handlers.raisePackingRequest(task.orderId, actorId);
        setMessage("Packing request raised.");
      },
    });
  }

  if (task.availabilityStatus === "Ready to Dispatch") {
    actions.push({
      label: "Create Shipment",
      icon: Truck,
      run: handlers.openShipmentBuilder,
    });
  }

  return actions;
}

export function FulfilmentWorkspacePage() {
  const navigate = useNavigate();
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");
  const [message, setMessage] = useState("");
  const [etaInput, setEtaInput] = useState("");
  const [reserveDraft, setReserveDraft] = useState<Record<string, number>>({});

  const currentRole = useDemoStore((state) => state.currentRole);
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({
    proformaInvoices: state.proformaInvoices,
  }));
  const { salesOrders } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
  }));
  const {
    fulfilmentTasks,
    fulfilmentActivities,
    syncReleasedOrders,
    reserveStock,
    reserveLineQty,
    raiseProductionRequest,
    raisePackingRequest,
    updateDispatchEta,
  } = useFulfilmentStore((state) => ({
    fulfilmentTasks: state.fulfilmentTasks,
    fulfilmentActivities: state.fulfilmentActivities,
    syncReleasedOrders: state.syncReleasedOrders,
    reserveStock: state.reserveStock,
    reserveLineQty: state.reserveLineQty,
    raiseProductionRequest: state.raiseProductionRequest,
    raisePackingRequest: state.raisePackingRequest,
    updateDispatchEta: state.updateDispatchEta,
  }));

  const actorId = actorIdForRole(currentRole, users);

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
  const order = salesOrders.find((item) => item.id === orderId);
  const task = fulfilmentTasks.find((item) => item.orderId === orderId);
  const pi = order ? proformaInvoices.find((item) => item.id === order.piId) : undefined;
  const customer = order ? customers.find((item) => item.id === order.customerId) : undefined;
  const fulfilmentMatchesWorkflowOrder = Boolean(!workflowOrder || !order || workflowOrder.id === order.id);

  const timelineEvents = useMemo(
    () =>
      fulfilmentActivities
        .filter((activity) => activity.orderId === orderId)
        .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
        .map((activity) => fulfilmentActivityToTimeline(activity, users)),
    [fulfilmentActivities, orderId, users],
  );

  if (!order || !task) {
    return (
      <EmptyState
        title="Dispatch planning workspace unavailable"
        description="This order may not be released yet, or no dispatch planning task exists."
        cta={
          <button className={iconButtonPrimaryClass} onClick={() => navigate("/fulfilment")} title="Back to dispatch planning" aria-label="Back to dispatch planning">
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />
    );
  }
  const withOrderContext = (path: string) => {
    if (/[?&]orderId=/.test(path)) {
      return path;
    }
    return `${path}${path.includes("?") ? "&" : "?"}orderId=${order.id}`;
  };

  const hasShortage = task.lineAllocations.some((line) => line.availableQty < line.orderedQty || line.status === "Short");
  const workflowActions = workflowActionsForTask(task, actorId, setMessage, {
    reserveStock,
    raiseProductionRequest,
    raisePackingRequest,
    openShipmentBuilder: () => navigate(`/shipments/new?orderId=${order.id}`),
  });
  const onReserveSelected = () => {
    task.lineAllocations.forEach((line) => {
      reserveLineQty(task.orderId, line.id, reserveDraft[line.id] ?? line.reserveQty, actorId);
    });
    setMessage("Selected reserve quantities applied.");
  };

  const onUpdateEta = () => {
    const nextEta = etaInput || task.dispatchEta;
    if (!nextEta) {
      setMessage("Enter dispatch ETA.");
      return;
    }
    updateDispatchEta(task.orderId, nextEta, actorId);
    setMessage("Dispatch ETA updated.");
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
              <Link className="hover:text-slate-700" to="/fulfilment">
                Dispatch Planning
              </Link>
              <span>/</span>
            </nav>
            <h1 className="text-lg font-semibold leading-tight text-slate-900 sm:text-xl">{order.orderNo}</h1>
            <StatusBadge status={task.availabilityStatus} />
            <StatusBadge status={task.priority} />
            <StatusBadge status={`${task.reservedQty}% Reserved`} />
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            {customer?.displayName ?? "Unknown Customer"} | Dispatch ETA {task.dispatchEta}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button className={iconButtonClass} onClick={() => navigate(-1)} title="Back" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            className={iconButtonClass}
            onClick={() => navigate(withOrderContext(`/orders/${order.id}`))}
            title="Open linked order"
            aria-label="Open linked order"
          >
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {hasShortage ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          Stock shortage detected. Dispatch readiness stays blocked until reservation gaps are resolved.
        </div>
      ) : null}

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}
      {!fulfilmentMatchesWorkflowOrder && workflowOrder ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Workflow sanity check: this dispatch planning workspace is not linked to order {workflowOrder.orderNo}.{" "}
          <button
            className="font-medium text-amber-900 underline"
            onClick={() => navigate(`/fulfilment/${workflowOrder.id}?orderId=${workflowOrder.id}`)}
          >
            Open linked workspace
          </button>
          .
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <section className="space-y-4">
          <section className="rounded-xl border border-slate-200 bg-white p-2 shadow-panel">
            <div className="flex flex-wrap gap-2">
              {tabs.map((tab) => {
                const TabIcon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      activeTab === tab.id
                        ? "bg-slate-900 text-white"
                        : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                    }`}
                    onClick={() => setActiveTab(tab.id)}
                    title={tab.label}
                    aria-label={tab.label}
                  >
                    <TabIcon className="h-4 w-4" />
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {activeTab === "overview" ? (
            <div className="space-y-4">
              <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">Workflow Actions</h2>
                    <p className="mt-1 text-sm text-slate-600">Handle allocation recovery, packing, and shipment handoff from here instead of the header.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {workflowActions.length ? (
                      workflowActions.map((action) => (
                        <button key={action.label} className={primaryButtonClass} onClick={action.run}>
                          {action.label}
                        </button>
                      ))
                    ) : (
                      <span className="rounded-full bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">No immediate workflow action</span>
                    )}
                  </div>
                </div>
              </section>

              <SummaryPanel
                title="Dispatch Planning Overview"
                items={[
                  { label: "Order Number", value: order.orderNo },
                  { label: "Linked PI", value: pi?.piNo ?? "N/A" },
                  { label: "Order Value", value: `${order.currency} ${order.amount.toLocaleString()}` },
                  { label: "Availability", value: task.availabilityStatus },
                  { label: "Reserved", value: `${task.reservedQty}%` },
                  { label: "Dispatch ETA", value: task.dispatchEta },
                ]}
              />

              <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">Dispatch Planning</h2>
                    <p className="mt-1 text-sm text-slate-600">Keep the dispatch commitment current before creating the shipment.</p>
                  </div>
                  <button className={secondaryButtonClass} onClick={onUpdateEta}>
                    Update ETA
                  </button>
                </div>
                <div className="mt-3 max-w-sm">
                  <label className="space-y-1">
                    <span className="text-sm font-medium text-slate-700">Dispatch ETA</span>
                    <input
                      type="date"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      value={etaInput || task.dispatchEta}
                      onChange={(event) => setEtaInput(event.target.value)}
                    />
                  </label>
                </div>
              </section>
            </div>
          ) : null}

          {activeTab === "allocation" ? (
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-panel">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-4 py-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Allocation Grid</h2>
                  <p className="mt-1 text-sm text-slate-600">Adjust reserve quantities line by line where manual allocation is needed.</p>
                </div>
                <button className={primaryButtonClass} onClick={onReserveSelected}>
                  Reserve Selected
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Product</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Ordered Qty</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Available Qty</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Reserve Qty</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {task.lineAllocations.map((line) => (
                      <tr key={line.id}>
                        <td className="px-3 py-2 text-sm text-slate-800">{line.productName}</td>
                        <td className="px-3 py-2 text-sm text-slate-800">{line.orderedQty}</td>
                        <td className="px-3 py-2 text-sm text-slate-800">{line.availableQty}</td>
                        <td className="px-3 py-2 text-sm text-slate-800">
                          <input
                            type="number"
                            min={0}
                            max={line.availableQty}
                            className="w-24 rounded border border-slate-300 px-2 py-1 text-sm"
                            value={reserveDraft[line.id] ?? line.reserveQty}
                            onChange={(event) =>
                              setReserveDraft((prev) => ({
                                ...prev,
                                [line.id]: Number(event.target.value) || 0,
                              }))
                            }
                          />
                        </td>
                        <td className="px-3 py-2 text-sm">
                          <StatusBadge status={line.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {activeTab === "activity" ? <ActivityTimeline events={timelineEvents} /> : null}
        </section>

        <RightRail title="Execution Context">
          <div className="space-y-2 text-sm">
            <p className="font-medium text-slate-900">Priority: {task.priority}</p>
            <p className="text-slate-700">Production Required: {task.productionRequired ? "Yes" : "No"}</p>
            <p className="text-slate-700">Packing Required: {task.packingRequired ? "Yes" : "No"}</p>
            <p className="text-slate-700">Shortage: {hasShortage ? "Detected" : "Clear"}</p>
            <p className="text-slate-700">Last Update: {task.updatedAt}</p>
          </div>
          <div className="space-y-2 border-t border-slate-200 pt-3 text-sm">
            <Link
              className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              to={withOrderContext(`/orders/${order.id}`)}
            >
              Open Linked Order
            </Link>
            {pi ? (
              <Link
                className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                to={withOrderContext(`/proforma-invoices/${pi.id}`)}
              >
                Open Linked PI
              </Link>
            ) : null}
            <Link
              className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              to={withOrderContext(`/shipments/new?orderId=${order.id}`)}
            >
              Open Shipment Builder
            </Link>
          </div>
        </RightRail>
      </div>
    </div>
  );
}
