import { useMemo, useState } from "react";
import { Download, Funnel } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { NextStageLinkCard } from "../components/shared/NextStageLinkCard";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { requiredShipmentDocTypes, useDocumentArchiveStore } from "../store/document-archive-store";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useSalesOrderStore } from "../store/order-store";
import { useShipmentStore } from "../store/shipment-store";
import type { ShipmentDocument } from "../types/domain";

interface DocumentQueueRow {
  shipmentId: string;
  shipmentNo: string;
  orderId: string;
  orderNo: string;
  customerName: string;
  customerEmail: string;
  requiredCount: number;
  missingCount: number;
  latestVersionCount: number;
  approvalStatus: "Pending Docs" | "Pending Approval" | "Approved";
  distributionStatus: "Not Sent" | "Partially Sent" | "Sent";
}

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-sales-01";
}

function latestByTypeMap(documents: ShipmentDocument[], shipmentId: string) {
  const map = new Map<string, ShipmentDocument>();
  documents
    .filter((document) => document.shipmentId === shipmentId)
    .forEach((document) => {
      const current = map.get(document.docType);
      if (!current || document.version > current.version) {
        map.set(document.docType, document);
      }
    });
  return map;
}

function packApprovalStatus(map: Map<string, ShipmentDocument>): DocumentQueueRow["approvalStatus"] {
  const latestDocs = requiredShipmentDocTypes.map((type) => map.get(type)).filter(Boolean) as ShipmentDocument[];
  if (latestDocs.length < requiredShipmentDocTypes.length) {
    return "Pending Docs";
  }
  if (latestDocs.every((document) => document.approvalStatus === "Approved")) {
    return "Approved";
  }
  return "Pending Approval";
}

function packDistributionStatus(map: Map<string, ShipmentDocument>): DocumentQueueRow["distributionStatus"] {
  const latestDocs = requiredShipmentDocTypes.map((type) => map.get(type)).filter(Boolean) as ShipmentDocument[];
  if (!latestDocs.length) {
    return "Not Sent";
  }
  const sentCount = latestDocs.filter((document) => document.distributionStatus !== "Not Sent").length;
  if (!sentCount) {
    return "Not Sent";
  }
  if (sentCount === latestDocs.length) {
    return "Sent";
  }
  return "Partially Sent";
}

export function DocumentsPage() {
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
  const { shipments } = useShipmentStore((state) => ({
    shipments: state.shipments,
  }));
  const {
    shipmentDocuments,
    archiveItems,
    ensureArchiveItemForShipment,
  } = useDocumentArchiveStore((state) => ({
    shipmentDocuments: state.shipmentDocuments,
    archiveItems: state.archiveItems,
    ensureArchiveItemForShipment: state.ensureArchiveItemForShipment,
  }));

  const actorId = actorIdForRole(currentRole, users);
  const [search, setSearch] = useState("");
  const [approvalFilter, setApprovalFilter] = useState("all");
  const [distributionFilter, setDistributionFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [message, setMessage] = useState("");

  const orderById = useMemo(
    () => salesOrders.reduce<Record<string, (typeof salesOrders)[number]>>((acc, order) => ({ ...acc, [order.id]: order }), {}),
    [salesOrders],
  );
  const customerById = useMemo(
    () => customers.reduce<Record<string, (typeof customers)[number]>>((acc, customer) => ({ ...acc, [customer.id]: customer }), {}),
    [customers],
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

  const queueRows = useMemo<DocumentQueueRow[]>(
    () =>
      shipments.map((shipment) => {
        const order = orderById[shipment.orderId];
        const customer = order ? customerById[order.customerId] : undefined;
        const latestMap = latestByTypeMap(shipmentDocuments, shipment.id);
        const missingCount = requiredShipmentDocTypes.filter((type) => !latestMap.has(type)).length;

        return {
          shipmentId: shipment.id,
          shipmentNo: shipment.shipmentNo,
          orderId: shipment.orderId,
          orderNo: order?.orderNo ?? "N/A",
          customerName: customer?.displayName ?? "Unknown Customer",
          customerEmail: customer?.contactInfo.email ?? "",
          requiredCount: requiredShipmentDocTypes.length,
          missingCount,
          latestVersionCount: latestMap.size,
          approvalStatus: packApprovalStatus(latestMap),
          distributionStatus: packDistributionStatus(latestMap),
        };
      }),
    [customerById, orderById, shipmentDocuments, shipments],
  );

  const filteredRows = useMemo(
    () =>
      queueRows.filter((row) => {
        if (workflowOrder && row.orderId !== workflowOrder.id) {
          return false;
        }
        const term = search.toLowerCase();
        const matchesSearch =
          !term ||
          row.shipmentNo.toLowerCase().includes(term) ||
          row.orderNo.toLowerCase().includes(term) ||
          row.customerName.toLowerCase().includes(term);
        const matchesApproval = approvalFilter === "all" || row.approvalStatus === approvalFilter;
        const matchesDistribution = distributionFilter === "all" || row.distributionStatus === distributionFilter;
        const matchesCustomer =
          workflowOrder ? true : customerFilter === "all" || row.customerName === customerFilter;
        return matchesSearch && matchesApproval && matchesDistribution && matchesCustomer;
      }),
    [approvalFilter, customerFilter, distributionFilter, queueRows, search, workflowOrder],
  );
  const customerOptions = useMemo(
    () => ["all", ...Array.from(new Set(queueRows.map((row) => row.customerName).filter(Boolean)))],
    [queueRows],
  );

  const kpis = useMemo(
    () => [
      {
        id: "doc-kpi-1",
        label: "Shipment Packs",
        value: String(queueRows.length),
        delta: "In documentation queue",
        trend: "flat" as const,
      },
      {
        id: "doc-kpi-2",
        label: "Missing Docs",
        value: String(queueRows.reduce((sum, row) => sum + row.missingCount, 0)),
        delta: "Checklist gaps",
        trend: "down" as const,
      },
      {
        id: "doc-kpi-3",
        label: "Pending Approval Packs",
        value: String(queueRows.filter((row) => row.approvalStatus === "Pending Approval").length),
        delta: "Awaiting sign-off",
        trend: "flat" as const,
      },
      {
        id: "doc-kpi-4",
        label: "Archived Packs",
        value: String(archiveItems.length),
        delta: "Audit branch created",
        trend: "up" as const,
      },
    ],
    [archiveItems.length, queueRows],
  );

  const activeFilterCount = useMemo(
    () =>
      Number(search.trim().length > 0) +
      Number(approvalFilter !== "all") +
      Number(distributionFilter !== "all") +
      Number(!workflowOrder && customerFilter !== "all"),
    [approvalFilter, customerFilter, distributionFilter, search, workflowOrder],
  );
  const archiveByShipmentId = useMemo(
    () =>
      archiveItems.reduce<Record<string, (typeof archiveItems)[number]>>((acc, item) => {
        if (item.entityType === "Shipment Document") {
          const existing = acc[item.entityId];
          if (!existing || item.updatedAt > existing.updatedAt) {
            acc[item.entityId] = item;
          }
        }
        return acc;
      }, {}),
    [archiveItems],
  );

  const columns: DataColumn<DocumentQueueRow>[] = [
    {
      key: "shipmentNo",
      header: "Shipment",
      render: (row) => (
        <button
          className="font-medium text-indigo-700 hover:underline"
          onClick={() => navigate(withOrderContext(`/documents/${row.shipmentId}`))}
        >
          {row.shipmentNo}
        </button>
      ),
    },
    { key: "orderNo", header: "Order", render: (row) => row.orderNo },
    { key: "customer", header: "Customer", render: (row) => row.customerName },
    { key: "required", header: "Required Docs", render: (row) => String(row.requiredCount) },
    {
      key: "missing",
      header: "Missing Docs",
      render: (row) => (
        <span className={row.missingCount ? "font-medium text-rose-700" : "text-emerald-700"}>
          {row.missingCount}
        </span>
      ),
    },
    { key: "versions", header: "Latest Version Count", render: (row) => String(row.latestVersionCount) },
    { key: "approval", header: "Approval", render: (row) => <StatusBadge status={row.approvalStatus} /> },
    {
      key: "distribution",
      header: "Distribution",
      render: (row) => <StatusBadge status={row.distributionStatus} />,
    },
    {
      key: "actions",
      header: "Action",
      className: "w-44",
      render: (row) => {
        const nextArchiveItem = archiveByShipmentId[row.shipmentId];
        const converted = Boolean(nextArchiveItem);
        const canConvert = !nextArchiveItem && row.approvalStatus === "Approved" && row.distributionStatus === "Sent";
        return (
          canConvert ? (
            <button
              className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              onClick={(event) => {
                event.stopPropagation();
                const archiveItem = ensureArchiveItemForShipment({
                  shipmentId: row.shipmentId,
                  shipmentNo: row.shipmentNo,
                  orderNo: row.orderNo,
                  customer: row.customerName,
                  sourceRoute: `/shipments/${row.shipmentId}`,
                  references: [row.shipmentNo, row.orderNo],
                  actorId,
                });
                setMessage(`Archived ${row.shipmentNo}.`);
                navigate(withOrderContext(`/archive/${archiveItem.id}`));
              }}
            >
              Archive Pack
            </button>
          ) : converted && nextArchiveItem ? (
            <NextStageLinkCard
              label="Archive"
              itemId={nextArchiveItem.reference}
              onClick={() => navigate(withOrderContext(`/archive/${nextArchiveItem.id}`))}
            />
          ) : (
            <span className="text-xs font-medium text-slate-500">Locked</span>
          )
        );
      },
    },
  ];

  const pendingDocs = queueRows.filter((row) => row.approvalStatus === "Pending Docs").length;
  const pendingApproval = queueRows.filter((row) => row.approvalStatus === "Pending Approval").length;
  const distributionPending = queueRows.filter((row) => row.distributionStatus !== "Sent").length;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Shipment Documents"
        subtitle="Track shipment document packs and move completed packs to archive."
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
              onClick={() => setMessage(`Exported ${filteredRows.length} document rows (demo action).`)}
              title="Export document queue"
              aria-label="Export document queue"
            >
              <Download className="h-4 w-4" />
            </button>
          </>
        }
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {kpis.map((metric) => (
          <KpiCard key={metric.id} metric={metric} />
        ))}
      </section>

      <section className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700">
          Pending Docs: {pendingDocs}
        </span>
        <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
          Pending Approval: {pendingApproval}
        </span>
        <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
          Pending Distribution: {distributionPending}
        </span>
      </section>

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>
      ) : null}
      {workflowOrder ? (
        <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm text-cyan-900">
          Workflow context: {workflowOrder.orderNo}. Showing linked document packs.
        </div>
      ) : null}

      {filtersOpen ? (
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by shipment, order or customer"
          filters={[
            {
              id: "approval",
              label: "Approval",
              value: approvalFilter,
              onChange: setApprovalFilter,
              options: [
                { label: "All States", value: "all" },
                { label: "Pending Docs", value: "Pending Docs" },
                { label: "Pending Approval", value: "Pending Approval" },
                { label: "Approved", value: "Approved" },
              ],
            },
            {
              id: "distribution",
              label: "Distribution",
              value: distributionFilter,
              onChange: setDistributionFilter,
              options: [
                { label: "All States", value: "all" },
                { label: "Not Sent", value: "Not Sent" },
                { label: "Partially Sent", value: "Partially Sent" },
                { label: "Sent", value: "Sent" },
              ],
            },
            ...(!workflowOrder
              ? [
                  {
                    id: "customer",
                    label: "Customer",
                    value: customerFilter,
                    onChange: setCustomerFilter,
                    options: customerOptions.map((customer) => ({
                      label: customer === "all" ? "All Customers" : customer,
                      value: customer,
                    })),
                  },
                ]
              : []),
          ]}
        />
      ) : null}

      <DataTable
        columns={columns}
        rows={filteredRows}
        rowKey={(row) => row.shipmentId}
        onRowClick={(row) => navigate(withOrderContext(`/documents/${row.shipmentId}`))}
      />
    </div>
  );
}
