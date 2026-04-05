import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  FileText,
  LayoutGrid,
  MessageSquare,
  PackageCheck,
  RefreshCw,
  Truck,
} from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { EmptyState } from "../components/shared/EmptyState";
import { RightRail } from "../components/shared/RightRail";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useFulfilmentStore } from "../store/fulfilment-store";
import { useSalesOrderStore } from "../store/order-store";
import { useShipmentStore } from "../store/shipment-store";
import type { Shipment, ShipmentMode, TimelineEvent } from "../types/domain";

type DetailTab = "overview" | "tracking" | "activity" | "documents";

type ShipmentWorkflowAction = {
  label: string;
  icon: typeof RefreshCw;
  run: () => void;
};

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "tracking", label: "Tracking", icon: PackageCheck },
  { id: "activity", label: "Activity", icon: MessageSquare },
  { id: "documents", label: "Documents", icon: FileText },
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

function workflowActionForShipment(
  shipment: Shipment,
  actorId: string,
  setMessage: (message: string) => void,
  handlers: {
    advanceShipmentStatus: (shipmentId: string, actorId: string) => void;
    updateShipmentStatus: (shipmentId: string, status: Shipment["status"], actorId: string, note?: string) => void;
  },
): ShipmentWorkflowAction | null {
  if (shipment.status === "Closed") {
    return null;
  }

  if (shipment.status === "Delivered") {
    return {
      label: "Close Shipment",
      icon: Truck,
      run: () => {
        handlers.updateShipmentStatus(shipment.id, "Closed", actorId, "Shipment manually closed by operations.");
        setMessage("Shipment closed.");
      },
    };
  }

  return {
    label: "Advance Milestone",
    icon: RefreshCw,
    run: () => {
      handlers.advanceShipmentStatus(shipment.id, actorId);
      setMessage("Shipment milestone advanced.");
    },
  };
}

export function ShipmentDetailPage() {
  const navigate = useNavigate();
  const { shipmentId } = useParams();
  const [searchParams] = useSearchParams();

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
  const {
    shipments,
    updateShipment,
    addTrackingIds,
    advanceShipmentStatus,
    updateShipmentStatus,
    setLiveTracking,
    recordTrackingSync,
  } = useShipmentStore((state) => ({
    shipments: state.shipments,
    updateShipment: state.updateShipment,
    addTrackingIds: state.addTrackingIds,
    advanceShipmentStatus: state.advanceShipmentStatus,
    updateShipmentStatus: state.updateShipmentStatus,
    setLiveTracking: state.setLiveTracking,
    recordTrackingSync: state.recordTrackingSync,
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
  const shipment = shipments.find((item) => item.id === shipmentId);
  const order = shipment ? salesOrders.find((item) => item.id === shipment.orderId) : undefined;
  const customer = order ? customers.find((item) => item.id === order.customerId) : undefined;
  const fulfilmentTask = order ? fulfilmentTasks.find((item) => item.orderId === order.id) : undefined;
  const shipmentMatchesWorkflowOrder = Boolean(!workflowOrder || !shipment || shipment.orderId === workflowOrder.id);

  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const [message, setMessage] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [partnerInput, setPartnerInput] = useState("");
  const [modeInput, setModeInput] = useState<ShipmentMode>("Road");
  const [etdInput, setEtdInput] = useState("");
  const [etaInput, setEtaInput] = useState("");
  const [notesInput, setNotesInput] = useState("");
  const [containerInput, setContainerInput] = useState("");
  const [awbInput, setAwbInput] = useState("");
  const [blInput, setBlInput] = useState("");

  const timelineEvents = useMemo<TimelineEvent[]>(
    () =>
      shipment
        ? [...shipment.milestoneLog]
            .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
            .map((entry) => ({
              id: entry.id,
              title: entry.title,
              description: entry.description,
              timestamp: entry.timestamp,
              actor: users.find((user) => user.id === entry.actorId)?.name ?? "System",
              visibleTo: ["operations_team", "logistics_team", "admin", "sales_manager", "sales_head", "finance_team"],
            }))
        : [],
    [shipment, users],
  );

  if (!shipment || !order) {
    return (
      <EmptyState
        title="Shipment not found"
        description="This shipment may not exist in the local demo store."
        cta={
          <button className={iconButtonPrimaryClass} onClick={() => navigate("/shipments")} title="Back to shipments" aria-label="Back to shipments">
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

  const orderQty = order.lineItems.reduce((sum, line) => sum + line.quantity, 0);
  const totalShippedQty = shipments.filter((item) => item.orderId === order.id).reduce((sum, item) => sum + item.shipmentQty, 0);
  const remainingQty = Math.max(orderQty - totalShippedQty, 0);
  const primaryWorkflowAction = workflowActionForShipment(shipment, actorId, setMessage, {
    advanceShipmentStatus,
    updateShipmentStatus,
  });

  const openEdit = () => {
    setPartnerInput(shipment.partner);
    setModeInput(shipment.mode);
    setEtdInput(shipment.etd);
    setEtaInput(shipment.eta);
    setNotesInput(shipment.notes ?? "");
    setEditOpen(true);
  };

  const onSaveEdit = () => {
    updateShipment(
      shipment.id,
      {
        partner: partnerInput,
        mode: modeInput,
        etd: etdInput,
        eta: etaInput,
        notes: notesInput,
      },
      actorId,
    );
    setEditOpen(false);
    setMessage("Shipment details updated.");
  };

  const onSaveTracking = () => {
    addTrackingIds(
      shipment.id,
      {
        containerNo: containerInput || shipment.containerNo,
        awbNo: awbInput || shipment.awbNo,
        blNo: blInput || shipment.blNo,
      },
      actorId,
    );
    setMessage("Tracking identifiers updated.");
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
              <Link className="hover:text-slate-700" to={withOrderContext("/shipments")}>
                Shipments
              </Link>
              <span>/</span>
            </nav>
            <h1 className="text-lg font-semibold leading-tight text-slate-900 sm:text-xl">{shipment.shipmentNo}</h1>
            <StatusBadge status={shipment.status} />
            <StatusBadge status={shipment.partialOrFull} />
            <StatusBadge status={shipment.mode} />
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            {customer?.displayName ?? "Unknown Customer"} | Last synced {shipment.lastSyncedAt}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button className={iconButtonClass} onClick={() => navigate(-1)} title="Back" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            className={iconButtonClass}
            onClick={() => navigate(withOrderContext(`/fulfilment/${order.id}`))}
            title="Open dispatch planning"
            aria-label="Open dispatch planning"
          >
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>
      ) : null}
      {!shipmentMatchesWorkflowOrder && workflowOrder ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Workflow sanity check: this shipment is not linked to order {workflowOrder.orderNo}.{" "}
          <button
            className="font-medium text-amber-900 underline"
            onClick={() => navigate(`/shipments?orderId=${workflowOrder.id}`)}
          >
            Open linked shipment context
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
                    <p className="mt-1 text-sm text-slate-600">Keep milestone movement and shipment edits here instead of crowding the header.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button className={secondaryButtonClass} onClick={openEdit}>
                      Edit Shipment
                    </button>
                    {primaryWorkflowAction ? <button className={primaryButtonClass} onClick={primaryWorkflowAction.run}>{primaryWorkflowAction.label}</button> : null}
                  </div>
                </div>
              </section>

              <SummaryPanel
                title="Shipment Overview"
                items={[
                  { label: "Shipment Number", value: shipment.shipmentNo },
                  { label: "Order Number", value: order.orderNo },
                  { label: "Customer", value: customer?.displayName ?? "N/A" },
                  { label: "Partner", value: shipment.partner },
                  { label: "Type", value: shipment.partialOrFull },
                  { label: "Shipment Qty", value: String(shipment.shipmentQty) },
                  { label: "ETD / ETA", value: `${shipment.etd} | ${shipment.eta}` },
                  { label: "Status", value: shipment.status },
                ]}
              />

              <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                <h2 className="text-base font-semibold text-slate-900">Latest Milestones</h2>
                <ol className="mt-3 space-y-2 text-sm text-slate-700">
                  {timelineEvents.slice(0, 4).map((event) => (
                    <li key={event.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                      <p className="font-medium text-slate-900">{event.title}</p>
                      <p>{event.description}</p>
                      <p className="text-xs text-slate-500">
                        {event.timestamp} | {event.actor}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          ) : null}

          {activeTab === "tracking" ? (
            <section className="space-y-4 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Tracking Workspace</h2>
                  <p className="mt-1 text-sm text-slate-600">Keep identifiers, partner sync, and live-tracking state together here.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    className={secondaryButtonClass}
                    onClick={() => {
                      setLiveTracking(shipment.id, !shipment.liveTrackingEnabled, actorId);
                      setMessage(shipment.liveTrackingEnabled ? "Live tracking disabled." : "Live tracking enabled.");
                    }}
                  >
                    {shipment.liveTrackingEnabled ? "Disable Live Tracking" : "Enable Live Tracking"}
                  </button>
                  <button
                    className={secondaryButtonClass}
                    onClick={() => {
                      recordTrackingSync(shipment.id, actorId);
                      setMessage("Tracking sync refreshed.");
                    }}
                  >
                    Sync Now
                  </button>
                  <button className={primaryButtonClass} onClick={onSaveTracking}>
                    Save Tracking
                  </button>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">Container No</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={containerInput || shipment.containerNo || ""}
                    onChange={(event) => setContainerInput(event.target.value)}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">AWB No</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={awbInput || shipment.awbNo || ""}
                    onChange={(event) => setAwbInput(event.target.value)}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">BL No</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={blInput || shipment.blNo || ""}
                    onChange={(event) => setBlInput(event.target.value)}
                  />
                </label>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                Live tracking: {shipment.liveTrackingEnabled ? "Enabled" : "Disabled"} | Last synced: {shipment.lastSyncedAt}
              </div>
            </section>
          ) : null}

          {activeTab === "activity" ? <ActivityTimeline events={timelineEvents} /> : null}

          {activeTab === "documents" ? (
            <section className="space-y-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Document Links</h2>
                <p className="mt-1 text-sm text-slate-600">Open the shipment pack, documentation queue, or archive without duplicating document actions in the header.</p>
              </div>
              <div className="space-y-2">
                <Link
                  className="block rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  to={withOrderContext(`/documents/${shipment.id}`)}
                >
                  Open Shipment Document Pack
                </Link>
                <Link
                  className="block rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  to={withOrderContext("/documents")}
                >
                  Open Documents Queue
                </Link>
                <Link
                  className="block rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  to={withOrderContext("/archive")}
                >
                  Open Archive Search
                </Link>
              </div>
            </section>
          ) : null}
        </section>

        <RightRail title="Order Context">
          <div className="space-y-2 text-sm">
            <p className="font-medium text-slate-900">Order: {order.orderNo}</p>
            <p className="text-slate-700">Customer: {customer?.displayName ?? "N/A"}</p>
            <p className="text-slate-700">Order Qty: {orderQty}</p>
            <p className="text-slate-700">This Shipment Qty: {shipment.shipmentQty}</p>
            <p className="text-slate-700">Total Shipped Qty: {totalShippedQty}</p>
            <p className="text-slate-700">Remaining Qty: {remainingQty}</p>
            <p className="text-slate-700">Dispatch Status: {fulfilmentTask?.availabilityStatus ?? "N/A"}</p>
          </div>
          <div className="space-y-2 border-t border-slate-200 pt-3">
            <Link
              className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              to={withOrderContext(`/orders/${order.id}`)}
            >
              Open Linked Order
            </Link>
            <Link
              className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              to={withOrderContext(`/fulfilment/${order.id}`)}
            >
              Open Dispatch Planning
            </Link>
            <Link
              className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              to={withOrderContext(`/documents/${shipment.id}`)}
            >
              Open Shipment Documents
            </Link>
          </div>
        </RightRail>
      </div>

      <SlidePanel
        open={editOpen}
        title={`Edit Shipment - ${shipment.shipmentNo}`}
        description="Update partner assignment, mode, and shipment commitments."
        onClose={() => setEditOpen(false)}
      >
        <div className="space-y-3">
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Partner</span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={partnerInput}
              onChange={(event) => setPartnerInput(event.target.value)}
            />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Mode</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={modeInput}
              onChange={(event) => setModeInput(event.target.value as ShipmentMode)}
            >
              <option value="Road">Road</option>
              <option value="Sea">Sea</option>
              <option value="Air">Air</option>
              <option value="Rail">Rail</option>
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-sm font-medium text-slate-700">ETD</span>
              <input
                type="date"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={etdInput}
                onChange={(event) => setEtdInput(event.target.value)}
              />
            </label>
            <label className="space-y-1">
              <span className="text-sm font-medium text-slate-700">ETA</span>
              <input
                type="date"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={etaInput}
                onChange={(event) => setEtaInput(event.target.value)}
              />
            </label>
          </div>
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Notes</span>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={notesInput}
              onChange={(event) => setNotesInput(event.target.value)}
            />
          </label>
          <div className="flex justify-end">
            <button className={primaryButtonClass} onClick={onSaveEdit}>
              Save Changes
            </button>
          </div>
        </div>
      </SlidePanel>
    </div>
  );
}
