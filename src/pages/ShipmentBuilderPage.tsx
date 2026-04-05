import { useMemo, useState } from "react";
import { ArrowLeft, Truck } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { EmptyState } from "../components/shared/EmptyState";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useFulfilmentStore } from "../store/fulfilment-store";
import { useSalesOrderStore } from "../store/order-store";
import { useShipmentStore } from "../store/shipment-store";
import type { ShipmentMode, ShipmentType } from "../types/domain";

const logisticsPartners = [
  "BlueWave Logistics",
  "Northline Freight",
  "Global Horizon Cargo",
  "HarborLink Transport",
];

const shipmentModes: ShipmentMode[] = ["Road", "Sea", "Air", "Rail"];

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-sales-01";
}

function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function ShipmentBuilderPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedOrderId = searchParams.get("orderId") ?? "";

  const currentRole = useDemoStore((state) => state.currentRole);
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const { salesOrders } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
  }));
  const { fulfilmentTasks } = useFulfilmentStore((state) => ({
    fulfilmentTasks: state.fulfilmentTasks,
  }));
  const { shipments, createShipment } = useShipmentStore((state) => ({
    shipments: state.shipments,
    createShipment: state.createShipment,
  }));

  const actorId = actorIdForRole(currentRole, users);
  const taskByOrderId = useMemo(
    () =>
      fulfilmentTasks.reduce<Record<string, (typeof fulfilmentTasks)[number]>>(
        (acc, task) => ({ ...acc, [task.orderId]: task }),
        {},
      ),
    [fulfilmentTasks],
  );
  const shippedQtyByOrder = useMemo(
    () =>
      shipments.reduce<Record<string, number>>((acc, shipment) => {
        acc[shipment.orderId] = (acc[shipment.orderId] ?? 0) + shipment.shipmentQty;
        return acc;
      }, {}),
    [shipments],
  );
  const releasedOrders = useMemo(
    () =>
      salesOrders
        .filter((order) => order.status === "Released to Operations")
        .filter((order) => {
          const totalOrderQty = order.lineItems.reduce((sum, line) => sum + line.quantity, 0);
          return totalOrderQty - (shippedQtyByOrder[order.id] ?? 0) > 0;
        }),
    [salesOrders, shippedQtyByOrder],
  );
  const fulfilmentReadyOrders = useMemo(
    () =>
      releasedOrders.filter((order) => {
        const task = taskByOrderId[order.id];
        return Boolean(task && task.reservedQty > 0);
      }),
    [releasedOrders, taskByOrderId],
  );

  const candidateOrders = fulfilmentReadyOrders.length ? fulfilmentReadyOrders : releasedOrders;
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
  const scopedCandidateOrders = useMemo(
    () => {
      if (!workflowOrder) {
        return candidateOrders;
      }
      const scopedPrimary = candidateOrders.filter((order) => order.id === workflowOrder.id);
      if (scopedPrimary.length > 0) {
        return scopedPrimary;
      }
      return releasedOrders.filter((order) => order.id === workflowOrder.id);
    },
    [candidateOrders, releasedOrders, workflowOrder],
  );
  const fallbackMode = !fulfilmentReadyOrders.length;
  const initialOrder =
    scopedCandidateOrders.find((order) => order.id === preselectedOrderId) ??
    (preselectedOrderId ? releasedOrders.find((order) => order.id === preselectedOrderId) : undefined) ??
    scopedCandidateOrders[0];

  const [selectedOrderId, setSelectedOrderId] = useState(initialOrder?.id ?? "");
  const [partialOrFull, setPartialOrFull] = useState<ShipmentType>("Partial");
  const [shipmentQty, setShipmentQty] = useState(1);
  const [partner, setPartner] = useState(logisticsPartners[0]);
  const [mode, setMode] = useState<ShipmentMode>("Road");
  const [containerNo, setContainerNo] = useState("");
  const [awbNo, setAwbNo] = useState("");
  const [blNo, setBlNo] = useState("");
  const [etd, setEtd] = useState(dateOffset(1));
  const [eta, setEta] = useState(dateOffset(5));
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");

  const selectedOrder = salesOrders.find((order) => order.id === selectedOrderId);
  const selectedTask = selectedOrder ? taskByOrderId[selectedOrder.id] : undefined;
  const customer = selectedOrder ? customers.find((item) => item.id === selectedOrder.customerId) : undefined;

  const orderedQty = selectedOrder?.lineItems.reduce((sum, line) => sum + line.quantity, 0) ?? 0;
  const shippedQty = selectedOrder
    ? shipments.filter((shipment) => shipment.orderId === selectedOrder.id).reduce((sum, shipment) => sum + shipment.shipmentQty, 0)
    : 0;
  const reservedQty = selectedTask?.lineAllocations.reduce((sum, line) => sum + line.reserveQty, 0) ?? 0;
  const remainingQty = Math.max(orderedQty - shippedQty, 0);
  const maxShippableQty =
    remainingQty <= 0
      ? 0
      : partialOrFull === "Full"
        ? remainingQty
        : Math.max(1, Math.min(remainingQty, reservedQty || remainingQty));

  const headerButtonClass =
    "inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";
  const headerPrimaryButtonClass =
    "inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-800";

  const onOrderChange = (orderId: string) => {
    setSelectedOrderId(orderId);
    const order = salesOrders.find((item) => item.id === orderId);
    const totalQty = order?.lineItems.reduce((sum, line) => sum + line.quantity, 0) ?? 0;
    const alreadyShipped = shipments
      .filter((shipment) => shipment.orderId === orderId)
      .reduce((sum, shipment) => sum + shipment.shipmentQty, 0);
    const remaining = Math.max(totalQty - alreadyShipped, 0);
    setPartialOrFull("Partial");
    setShipmentQty(remaining > 0 ? 1 : 0);
  };

  const onTypeChange = (nextType: ShipmentType) => {
    setPartialOrFull(nextType);
    if (nextType === "Full") {
      setShipmentQty(Math.max(remainingQty, 0));
      return;
    }
    setShipmentQty(remainingQty > 0 ? Math.max(1, Math.min(remainingQty, reservedQty || remainingQty)) : 0);
  };

  const onCreateShipment = () => {
    if (!selectedOrder) {
      setMessage("Select a released order to create shipment.");
      return;
    }
    if (remainingQty <= 0) {
      setMessage("No remaining quantity is pending for this order.");
      return;
    }
    if (shipmentQty <= 0 || shipmentQty > remainingQty) {
      setMessage("Shipment quantity must be within remaining order quantity.");
      return;
    }
    if (partialOrFull === "Partial" && reservedQty > 0 && shipmentQty > reservedQty) {
      setMessage("Shipment quantity exceeds currently reserved quantity in dispatch planning.");
      return;
    }

    const shipment = createShipment({
      orderId: selectedOrder.id,
      partialOrFull,
      shipmentQty: partialOrFull === "Full" ? remainingQty : shipmentQty,
      partner,
      mode,
      containerNo,
      awbNo,
      blNo,
      etd,
      eta,
      notes,
      createdBy: actorId,
    });

    navigate(
      workflowOrder
        ? `/shipments/${shipment.id}?orderId=${encodeURIComponent(workflowOrder.id)}`
        : `/shipments/${shipment.id}`,
    );
  };

  if (!releasedOrders.length) {
    return (
      <EmptyState
        title="No released orders available"
        description="Release an order to operations before creating shipments."
        cta={
          <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white" onClick={() => navigate("/orders")}>
            Open Orders
          </button>
        }
      />
    );
  }

  if (!selectedOrder) {
    return (
      <EmptyState
        title="No shipment context selected"
        description="Select a released order from shipment creation context."
        cta={
          <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white" onClick={() => navigate("/shipments")}>
            Open Shipments
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="New Shipment"
        subtitle="Build the shipment from dispatch planning context, confirm movement details, and hand it into logistics execution."
        chips={
          <div className="flex gap-2">
            <StatusBadge status={partialOrFull} />
            {selectedTask ? <StatusBadge status={selectedTask.availabilityStatus} /> : null}
            <StatusBadge status={selectedOrder.status} />
          </div>
        }
        secondaryActions={
          <button className={headerButtonClass} onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        }
        primaryAction={
          <button className={headerPrimaryButtonClass} onClick={onCreateShipment}>
            <Truck className="h-4 w-4" />
            Create Shipment
          </button>
        }
      />

      {fallbackMode ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
          No dispatch-planning-ready order with reserved stock was found. The builder is using released-order fallback for demo continuity.
        </div>
      ) : null}
      {workflowOrder ? (
        <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm text-cyan-900">
          Workflow context active for order {workflowOrder.orderNo}. Shipment builder is scoped to this order.
        </div>
      ) : null}

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-slate-900">Dispatch Planning Readiness</p>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600">
                {selectedTask?.availabilityStatus ?? "Released order fallback"}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Use reserved quantity as the guardrail for partial shipments and keep partner details accurate before creation.
            </p>
          </div>
          <button
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            onClick={() => navigate(`/fulfilment/${selectedOrder.id}`)}
          >
            Open Dispatch Planning
          </button>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">1. Source Order</h2>
                <p className="mt-1 text-sm text-slate-600">Select the released order and confirm the customer context before assigning movement details.</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-right">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Selected Customer</p>
                <p className="mt-1 text-sm font-medium text-slate-900">{customer?.displayName ?? "N/A"}</p>
              </div>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Released Order</span>
                <select
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={selectedOrderId}
                  onChange={(event) => onOrderChange(event.target.value)}
                >
                  {scopedCandidateOrders.map((order) => (
                    <option key={order.id} value={order.id}>
                      {order.orderNo} | {customers.find((customerItem) => customerItem.id === order.customerId)?.displayName ?? "Unknown"}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Customer</span>
                <input
                  readOnly
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                  value={customer?.displayName ?? "N/A"}
                />
              </label>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">2. Shipment Setup</h2>
              <p className="mt-1 text-sm text-slate-600">Set the shipment type, quantity, logistics partner, and delivery dates.</p>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Type</span>
                <select
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={partialOrFull}
                  onChange={(event) => onTypeChange(event.target.value as ShipmentType)}
                >
                  <option value="Partial">Partial</option>
                  <option value="Full">Full</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Shipment Qty</span>
                <input
                  type="number"
                  min={0}
                  max={maxShippableQty}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={partialOrFull === "Full" ? remainingQty : shipmentQty}
                  onChange={(event) => setShipmentQty(Number(event.target.value) || 0)}
                  readOnly={partialOrFull === "Full"}
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Logistics Partner</span>
                <select
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={partner}
                  onChange={(event) => setPartner(event.target.value)}
                >
                  {logisticsPartners.map((partnerOption) => (
                    <option key={partnerOption} value={partnerOption}>
                      {partnerOption}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Mode</span>
                <select className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={mode} onChange={(event) => setMode(event.target.value as ShipmentMode)}>
                  {shipmentModes.map((modeOption) => (
                    <option key={modeOption} value={modeOption}>
                      {modeOption}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">ETD</span>
                <input
                  type="date"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={etd}
                  onChange={(event) => setEtd(event.target.value)}
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">ETA</span>
                <input
                  type="date"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={eta}
                  onChange={(event) => setEta(event.target.value)}
                />
              </label>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">3. Tracking & Notes</h2>
              <p className="mt-1 text-sm text-slate-600">Pre-fill identifiers if available and capture special handling or dispatch notes.</p>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Container No</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="CONT-XXXX"
                  value={containerNo}
                  onChange={(event) => setContainerNo(event.target.value)}
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">AWB No</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="AWB-XXXX"
                  value={awbNo}
                  onChange={(event) => setAwbNo(event.target.value)}
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">BL No</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="BL-XXXX"
                  value={blNo}
                  onChange={(event) => setBlNo(event.target.value)}
                />
              </label>
            </div>
            <label className="mt-3 block space-y-1">
              <span className="text-sm font-medium text-slate-700">Notes</span>
              <textarea
                rows={3}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Dispatch constraints, handling notes, and stakeholder instructions."
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </label>
          </section>
        </div>

        <div className="space-y-4">
          <SummaryPanel
            title="4. Dispatch Planning Context"
            items={[
              { label: "Order Number", value: selectedOrder.orderNo },
              { label: "Dispatch Status", value: selectedTask?.availabilityStatus ?? "Not Synced" },
              { label: "Ordered Qty", value: String(orderedQty) },
              { label: "Reserved Qty", value: String(reservedQty) },
              { label: "Already Shipped Qty", value: String(shippedQty) },
              { label: "Remaining Qty", value: String(remainingQty) },
            ]}
          />

          <SummaryPanel
            title="Shipment Draft"
            items={[
              { label: "Type", value: partialOrFull },
              { label: "Planned Qty", value: String(partialOrFull === "Full" ? remainingQty : shipmentQty) },
              { label: "Partner", value: partner },
              { label: "Mode", value: mode },
              { label: "ETD / ETA", value: `${etd} | ${eta}` },
            ]}
          />

          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <div className="flex flex-wrap justify-between gap-2">
              <p className="text-sm text-slate-500">Primary creation action is available in the top-right header.</p>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                {selectedOrder.lineItems.length} order lines
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
