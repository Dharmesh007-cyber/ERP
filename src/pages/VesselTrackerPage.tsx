import { useMemo, useState } from "react";
import { Anchor, LocateFixed } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { useCrmStore } from "../store/crm-store";
import { useSalesOrderStore } from "../store/order-store";
import { useShipmentStore } from "../store/shipment-store";
import type { Shipment, ShipmentMilestoneEntry } from "../types/domain";

interface VesselTrackerRow {
  shipmentId: string;
  shipmentNo: string;
  orderNo: string;
  customerName: string;
  voyageNo: string;
  vesselName: string;
  route: string;
  etd: string;
  eta: string;
  status: Shipment["status"];
  mode: Shipment["mode"];
  lastSyncedAt: string;
}

function latestMilestone(shipment: Shipment): ShipmentMilestoneEntry | undefined {
  return [...shipment.milestoneLog].sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))[0];
}

export function VesselTrackerPage() {
  const navigate = useNavigate();
  const salesOrders = useSalesOrderStore((state) => state.salesOrders);
  const customers = useCrmStore((state) => state.customers);
  const shipments = useShipmentStore((state) => state.shipments);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modeFilter, setModeFilter] = useState("all");
  const [selectedShipmentId, setSelectedShipmentId] = useState<string | null>(shipments[0]?.id ?? null);

  const orderById = useMemo(
    () => salesOrders.reduce<Record<string, (typeof salesOrders)[number]>>((acc, order) => ({ ...acc, [order.id]: order }), {}),
    [salesOrders],
  );
  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, customer) => ({ ...acc, [customer.id]: customer.displayName }), {}),
    [customers],
  );

  const rows = useMemo<VesselTrackerRow[]>(
    () =>
      shipments.map((shipment, index) => {
        const order = orderById[shipment.orderId];
        const customerName = order ? customerById[order.customerId] ?? "Unknown Customer" : "Unknown Customer";
        const segment = String(index + 101);
        const vesselName = shipment.mode === "Sea" ? `MV Atlas ${segment}` : `${shipment.mode} Carrier ${segment}`;
        const voyageNo = `${shipment.mode.slice(0, 1)}-${segment}`;
        return {
          shipmentId: shipment.id,
          shipmentNo: shipment.shipmentNo,
          orderNo: order?.orderNo ?? "N/A",
          customerName,
          voyageNo,
          vesselName,
          route: `${shipment.mode === "Sea" ? "Mundra" : "Plant"} -> ${customerName}`,
          etd: shipment.etd,
          eta: shipment.eta,
          status: shipment.status,
          mode: shipment.mode,
          lastSyncedAt: shipment.lastSyncedAt,
        };
      }),
    [customerById, orderById, shipments],
  );

  const filteredRows = useMemo(
    () =>
      rows.filter((row) => {
        const term = search.toLowerCase();
        const matchesSearch =
          !term ||
          row.shipmentNo.toLowerCase().includes(term) ||
          row.orderNo.toLowerCase().includes(term) ||
          row.customerName.toLowerCase().includes(term) ||
          row.vesselName.toLowerCase().includes(term) ||
          row.voyageNo.toLowerCase().includes(term);
        const matchesStatus = statusFilter === "all" || row.status === statusFilter;
        const matchesMode = modeFilter === "all" || row.mode === modeFilter;
        return matchesSearch && matchesStatus && matchesMode;
      }),
    [modeFilter, rows, search, statusFilter],
  );

  const selectedShipment =
    shipments.find((shipment) => shipment.id === selectedShipmentId) ??
    shipments.find((shipment) => shipment.id === filteredRows[0]?.shipmentId);
  const selectedMilestones = useMemo(
    () => (selectedShipment ? [...selectedShipment.milestoneLog].sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)) : []),
    [selectedShipment],
  );

  const kpis = useMemo(
    () => [
      {
        id: "ves-kpi-1",
        label: "Tracked Voyages",
        value: String(rows.length),
        delta: "Across active shipments",
        trend: "flat" as const,
      },
      {
        id: "ves-kpi-2",
        label: "In Transit",
        value: String(rows.filter((row) => row.status === "In Transit").length),
        delta: "Movement underway",
        trend: "up" as const,
      },
      {
        id: "ves-kpi-3",
        label: "Arriving in 7d",
        value: String(
          rows.filter((row) => {
            const days = Math.ceil((new Date(`${row.eta}T00:00:00`).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
            return days >= 0 && days <= 7;
          }).length,
        ),
        delta: "Upcoming arrivals",
        trend: "flat" as const,
      },
      {
        id: "ves-kpi-4",
        label: "Last Sync",
        value: latestMilestone(selectedShipment ?? shipments[0])?.timestamp?.slice(0, 10) ?? "N/A",
        delta: "Most recent tracked event",
        trend: "flat" as const,
      },
    ],
    [rows, selectedShipment, shipments],
  );

  const columns: DataColumn<VesselTrackerRow>[] = [
    {
      key: "shipmentNo",
      header: "Shipment",
      render: (row) => (
        <button className="font-medium text-indigo-700 hover:underline" onClick={() => setSelectedShipmentId(row.shipmentId)}>
          {row.shipmentNo}
        </button>
      ),
    },
    { key: "orderNo", header: "Order", render: (row) => row.orderNo },
    { key: "customer", header: "Customer", render: (row) => row.customerName },
    { key: "vessel", header: "Vessel", render: (row) => row.vesselName },
    { key: "voyage", header: "Voyage", render: (row) => row.voyageNo },
    { key: "route", header: "Route", render: (row) => row.route },
    { key: "eta", header: "ETA", render: (row) => row.eta },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vessel Tracker"
        subtitle="Dedicated shipment movement view for voyage references, route checkpoints, and latest logistics events."
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.id} metric={kpi} />
        ))}
      </section>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by shipment, order, vessel, voyage"
        filters={[
          {
            id: "status",
            label: "Status",
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: "all", label: "All Statuses" },
              { value: "Packed", label: "Packed" },
              { value: "Dispatched", label: "Dispatched" },
              { value: "In Transit", label: "In Transit" },
              { value: "Delivered", label: "Delivered" },
              { value: "Closed", label: "Closed" },
            ],
          },
          {
            id: "mode",
            label: "Mode",
            value: modeFilter,
            onChange: setModeFilter,
            options: [
              { value: "all", label: "All Modes" },
              { value: "Road", label: "Road" },
              { value: "Sea", label: "Sea" },
              { value: "Air", label: "Air" },
              { value: "Rail", label: "Rail" },
            ],
          },
        ]}
      />

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <DataTable columns={columns} rows={filteredRows} rowKey={(row) => row.shipmentId} onRowClick={(row) => setSelectedShipmentId(row.shipmentId)} />

        <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Live Movement Feed</h2>
              <p className="mt-1 text-sm text-slate-600">
                {selectedShipment ? `${selectedShipment.shipmentNo} | ${selectedShipment.status}` : "Select a shipment to inspect milestones."}
              </p>
            </div>
            {selectedShipment ? <StatusBadge status={selectedShipment.status} /> : null}
          </div>

          <div className="mt-3 space-y-2">
            {selectedMilestones.length ? (
              selectedMilestones.map((entry) => (
                <article key={entry.id} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900">{entry.title}</p>
                    <StatusBadge status={entry.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{entry.description}</p>
                  <p className="mt-1 text-xs text-slate-500">{entry.timestamp}</p>
                </article>
              ))
            ) : (
              <p className="text-sm text-slate-600">No milestone events available.</p>
            )}
          </div>

          {selectedShipment ? (
            <button
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              onClick={() => navigate(`/shipments/${selectedShipment.id}`)}
            >
              <LocateFixed className="h-4 w-4" />
              Open Shipment Detail
            </button>
          ) : null}
        </section>
      </div>

      <section className="rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2">
        <p className="flex items-center gap-2 text-sm text-cyan-900">
          <Anchor className="h-4 w-4" />
          Vessel tracker UI is now separated from shipment list operations and focuses on movement visibility.
        </p>
      </section>
    </div>
  );
}
