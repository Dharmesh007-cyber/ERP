import { useMemo, useState } from "react";
import { ArrowUpRight, Download, Funnel, Plus, RefreshCw, ScanSearch } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { NextStageLinkCard } from "../components/shared/NextStageLinkCard";
import { PageHeader } from "../components/shared/PageHeader";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useDocumentArchiveStore } from "../store/document-archive-store";
import { useSalesOrderStore } from "../store/order-store";
import { useShipmentStore } from "../store/shipment-store";
import type { Shipment, TimelineEvent } from "../types/domain";

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";
const primaryButtonClass = "rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800";
const secondaryButtonClass =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";

type ShipmentAction = {
  label: string;
  icon: typeof RefreshCw;
  run: () => void;
};

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-sales-01";
}

function shipmentTimeline(shipment: Shipment, users: { id: string; name: string }[]): TimelineEvent[] {
  return [...shipment.milestoneLog]
    .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
    .map((entry) => ({
      id: entry.id,
      title: entry.title,
      description: entry.description,
      timestamp: entry.timestamp,
      actor: users.find((user) => user.id === entry.actorId)?.name ?? "System",
      visibleTo: ["operations_team", "logistics_team", "admin", "sales_manager", "sales_head", "finance_team"],
    }));
}

export function ShipmentsPage() {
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
  const { shipmentDocuments } = useDocumentArchiveStore((state) => ({
    shipmentDocuments: state.shipmentDocuments,
  }));
  const { shipments, advanceShipmentStatus, addTrackingIds } = useShipmentStore((state) => ({
    shipments: state.shipments,
    advanceShipmentStatus: state.advanceShipmentStatus,
    addTrackingIds: state.addTrackingIds,
  }));

  const actorId = actorIdForRole(currentRole, users);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [partnerFilter, setPartnerFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [previewShipmentId, setPreviewShipmentId] = useState<string | null>(null);

  const orderById = useMemo(
    () => salesOrders.reduce<Record<string, (typeof salesOrders)[number]>>((acc, order) => ({ ...acc, [order.id]: order }), {}),
    [salesOrders],
  );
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
  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, customer) => ({ ...acc, [customer.id]: customer.displayName }), {}),
    [customers],
  );
  const customerOptions = useMemo(
    () => ["all", ...Array.from(new Set(salesOrders.map((order) => order.customerId)))],
    [salesOrders],
  );
  const partnerOptions = useMemo(
    () => ["all", ...Array.from(new Set(shipments.map((shipment) => shipment.partner)))],
    [shipments],
  );
  const hasDocumentsForShipment = useMemo(
    () =>
      shipmentDocuments.reduce<Record<string, boolean>>(
        (acc, document) => ({ ...acc, [document.shipmentId]: true }),
        {},
      ),
    [shipmentDocuments],
  );

  const filteredShipments = useMemo(
    () =>
      shipments.filter((shipment) => {
        if (workflowOrder && shipment.orderId !== workflowOrder.id) {
          return false;
        }
        const order = orderById[shipment.orderId];
        const customerName = order ? customerById[order.customerId] ?? "" : "";
        const term = search.toLowerCase();
        const matchesSearch =
          !term ||
          shipment.shipmentNo.toLowerCase().includes(term) ||
          (order?.orderNo ?? "").toLowerCase().includes(term) ||
          shipment.partner.toLowerCase().includes(term) ||
          customerName.toLowerCase().includes(term);
        const matchesStatus = statusFilter === "all" || shipment.status === statusFilter;
        const matchesPartner = partnerFilter === "all" || shipment.partner === partnerFilter;
        const matchesCustomer =
          workflowOrder ? true : customerFilter === "all" || (order?.customerId ?? "") === customerFilter;
        return matchesSearch && matchesStatus && matchesPartner && matchesCustomer;
      }),
    [customerById, customerFilter, orderById, partnerFilter, search, shipments, statusFilter, workflowOrder],
  );

  const kpis = useMemo(
    () => [
      {
        id: "shp-kpi-1",
        label: "Total Shipments",
        value: String(shipments.length),
        delta: "Execution register",
        trend: "flat" as const,
      },
      {
        id: "shp-kpi-2",
        label: "In Transit",
        value: String(shipments.filter((shipment) => shipment.status === "In Transit").length),
        delta: "Active movements",
        trend: "up" as const,
      },
      {
        id: "shp-kpi-3",
        label: "Delivered",
        value: String(shipments.filter((shipment) => shipment.status === "Delivered").length),
        delta: "Completed drops",
        trend: "up" as const,
      },
      {
        id: "shp-kpi-4",
        label: "Live Tracking On",
        value: String(shipments.filter((shipment) => shipment.liveTrackingEnabled).length),
        delta: "Partner sync",
        trend: "up" as const,
      },
    ],
    [shipments],
  );

  const activeFilterCount = useMemo(
    () =>
      Number(search.trim().length > 0) +
      Number(statusFilter !== "all") +
      Number(partnerFilter !== "all") +
      Number(!workflowOrder && customerFilter !== "all"),
    [customerFilter, partnerFilter, search, statusFilter, workflowOrder],
  );

  const getPrimaryAction = (shipment: Shipment): ShipmentAction => {
    const hasTrackingIds = Boolean(shipment.containerNo || shipment.awbNo || shipment.blNo);

    if (!hasTrackingIds) {
      return {
        label: "Add tracking IDs",
        icon: ScanSearch,
        run: () => {
          const stamp = Date.now().toString().slice(-6);
          addTrackingIds(
            shipment.id,
            {
              containerNo: shipment.containerNo ?? `CONT-${stamp}`,
              awbNo: shipment.awbNo ?? `AWB-${stamp}`,
              blNo: shipment.blNo ?? `BL-${stamp}`,
            },
            actorId,
          );
          setMessage(`Tracking identifiers saved for ${shipment.shipmentNo}.`);
        },
      };
    }

    if (shipment.status !== "Closed") {
      return {
        label: "Advance shipment",
        icon: RefreshCw,
        run: () => {
          const previousStatus = shipment.status;
          advanceShipmentStatus(shipment.id, actorId);
          setMessage(`${shipment.shipmentNo} advanced from ${previousStatus}.`);
        },
      };
    }

    return {
      label: "Open shipment",
      icon: ArrowUpRight,
      run: () => navigate(withOrderContext(`/shipments/${shipment.id}`)),
    };
  };

  const columns: DataColumn<Shipment>[] = [
    {
      key: "shipmentNo",
      header: "Shipment No",
      render: (shipment) => (
        <button
          className="font-medium text-indigo-700 hover:underline"
          onClick={() => navigate(withOrderContext(`/shipments/${shipment.id}`))}
        >
          {shipment.shipmentNo}
        </button>
      ),
    },
    {
      key: "orderNo",
      header: "Order",
      render: (shipment) => orderById[shipment.orderId]?.orderNo ?? shipment.orderId,
    },
    {
      key: "customer",
      header: "Customer",
      render: (shipment) => {
        const order = orderById[shipment.orderId];
        return order ? customerById[order.customerId] ?? "N/A" : "N/A";
      },
    },
    { key: "partner", header: "Partner", render: (shipment) => shipment.partner },
    { key: "type", header: "Type", render: (shipment) => <StatusBadge status={shipment.partialOrFull} /> },
    { key: "mode", header: "Mode", render: (shipment) => shipment.mode },
    {
      key: "tracking",
      header: "Tracking IDs",
      render: (shipment) =>
        shipment.containerNo || shipment.awbNo || shipment.blNo
          ? [shipment.containerNo, shipment.awbNo, shipment.blNo].filter(Boolean).join(" / ")
          : "Pending",
    },
    { key: "status", header: "Status", render: (shipment) => <StatusBadge status={shipment.status} /> },
    { key: "etd", header: "ETD", render: (shipment) => shipment.etd },
    { key: "eta", header: "ETA", render: (shipment) => shipment.eta },
    {
      key: "actions",
      header: "Action",
      className: "w-44",
      render: (shipment) => {
        const converted = Boolean(hasDocumentsForShipment[shipment.id]);
        const canConvert = !converted && shipment.status !== "Packed";
        return (
          canConvert ? (
            <button
              className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              onClick={(event) => {
                event.stopPropagation();
                navigate(withOrderContext(`/documents/${shipment.id}`));
              }}
            >
              Open Documents
            </button>
          ) : converted ? (
            <NextStageLinkCard
              label="Documents"
              itemId={shipment.shipmentNo}
              onClick={() => navigate(withOrderContext(`/documents/${shipment.id}`))}
            />
          ) : (
            <span className="text-xs font-medium text-slate-500">Locked</span>
          )
        );
      },
    },
  ];

  const previewShipment = previewShipmentId ? shipments.find((shipment) => shipment.id === previewShipmentId) : undefined;
  const previewOrder = previewShipment ? orderById[previewShipment.orderId] : undefined;
  const previewCustomer = previewOrder ? customerById[previewOrder.customerId] ?? "N/A" : "N/A";
  const previewAction = previewShipment ? getPrimaryAction(previewShipment) : null;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Shipments"
        subtitle="Track shipment status and move completed shipments to documents."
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
              onClick={() => setMessage(`Exported ${filteredShipments.length} shipment rows (demo action).`)}
              title="Export shipment list"
              aria-label="Export shipment list"
            >
              <Download className="h-4 w-4" />
            </button>
          </>
        }
        primaryAction={
          <button
            className={iconButtonPrimaryClass}
            onClick={() =>
              navigate(
                workflowOrder
                  ? `/shipments/new?orderId=${encodeURIComponent(workflowOrder.id)}`
                  : "/shipments/new",
              )
            }
            title="Create shipment"
            aria-label="Create shipment"
          >
            <Plus className="h-4 w-4" />
          </button>
        }
      />

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>
      ) : null}
      {workflowOrder ? (
        <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm text-cyan-900">
          Workflow context: {workflowOrder.orderNo}. Showing linked shipments.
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
          searchPlaceholder="Search by shipment, order, customer or partner"
          filters={[
            {
              id: "status",
              label: "Status",
              value: statusFilter,
              onChange: setStatusFilter,
              options: [
                { label: "All Statuses", value: "all" },
                { label: "Packed", value: "Packed" },
                { label: "Dispatched", value: "Dispatched" },
                { label: "In Transit", value: "In Transit" },
                { label: "Delivered", value: "Delivered" },
                { label: "Closed", value: "Closed" },
              ],
            },
            {
              id: "partner",
              label: "Partner",
              value: partnerFilter,
              onChange: setPartnerFilter,
              options: partnerOptions.map((partner) => ({
                label: partner === "all" ? "All Partners" : partner,
                value: partner,
              })),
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

      <DataTable
        columns={columns}
        rows={filteredShipments}
        rowKey={(shipment) => shipment.id}
        onRowClick={(shipment) => setPreviewShipmentId(shipment.id)}
        getRowClassName={(shipment) => (shipment.id === previewShipmentId ? "bg-slate-50/80" : "")}
      />

      <SlidePanel
        open={Boolean(previewShipment)}
        title={previewShipment ? `Shipment Preview - ${previewShipment.shipmentNo}` : "Shipment Preview"}
        description={previewOrder ? `${previewOrder.orderNo} | ${previewCustomer}` : undefined}
        onClose={() => setPreviewShipmentId(null)}
      >
        {previewShipment ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                <p className="text-slate-500">Partner</p>
                <p className="font-medium text-slate-900">{previewShipment.partner}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                <p className="text-slate-500">Last Synced</p>
                <p className="font-medium text-slate-900">{previewShipment.lastSyncedAt}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                <p className="text-slate-500">Status</p>
                <div className="mt-1">
                  <StatusBadge status={previewShipment.status} />
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                <p className="text-slate-500">Tracking</p>
                <p className="font-medium text-slate-900">
                  {[previewShipment.containerNo, previewShipment.awbNo, previewShipment.blNo].filter(Boolean).join(" / ") || "Pending"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {previewAction ? <button className={primaryButtonClass} onClick={previewAction.run}>{previewAction.label}</button> : null}
              <button
                className={secondaryButtonClass}
                onClick={() => navigate(withOrderContext(`/shipments/${previewShipment.id}`))}
              >
                Open Shipment
              </button>
            </div>

            <ActivityTimeline events={shipmentTimeline(previewShipment, users)} />
          </div>
        ) : null}
      </SlidePanel>
    </div>
  );
}
