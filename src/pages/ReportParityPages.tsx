import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { useCrmStore } from "../store/crm-store";
import { useSalesOrderStore } from "../store/order-store";
import { useShipmentStore } from "../store/shipment-store";
import type { Lead, Shipment } from "../types/domain";

interface EnquiryReportRow {
  leadId: string;
  companyName: string;
  ownerName: string;
  stage: Lead["stage"];
  source: string;
  country: string;
  nextFollowUp: string;
  queueState: "Overdue" | "Due Today" | "On Track";
}

interface VesselReportRow {
  shipmentId: string;
  shipmentNo: string;
  orderNo: string;
  customerName: string;
  mode: Shipment["mode"];
  partner: string;
  etd: string;
  eta: string;
  status: Shipment["status"];
}

const quickLinkClass =
  "inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50";

function dayDiff(date: string) {
  const target = new Date(`${date}T00:00:00`).getTime();
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.ceil((target - startOfToday) / (1000 * 60 * 60 * 24));
}

function formatMonthKey(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(monthKey: string) {
  const [year, month] = monthKey.split("-");
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  return date.toLocaleString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

export function EnquiryReportPage() {
  const navigate = useNavigate();
  const leads = useCrmStore((state) => state.leads);
  const users = useCrmStore((state) => state.users);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");

  const userById = useMemo(
    () => users.reduce<Record<string, string>>((acc, user) => ({ ...acc, [user.id]: user.name }), {}),
    [users],
  );

  const rows = useMemo<EnquiryReportRow[]>(
    () =>
      leads.map((lead) => {
        const diff = dayDiff(lead.nextFollowUp);
        const queueState = diff < 0 ? "Overdue" : diff === 0 ? "Due Today" : "On Track";
        return {
          leadId: lead.id,
          companyName: lead.companyName,
          ownerName: userById[lead.ownerId] ?? "Unassigned",
          stage: lead.stage,
          source: lead.source,
          country: lead.country,
          nextFollowUp: lead.nextFollowUp,
          queueState,
        };
      }),
    [leads, userById],
  );

  const filteredRows = useMemo(
    () =>
      rows.filter((row) => {
        const term = search.toLowerCase();
        const matchesSearch =
          !term ||
          row.companyName.toLowerCase().includes(term) ||
          row.ownerName.toLowerCase().includes(term) ||
          row.source.toLowerCase().includes(term) ||
          row.country.toLowerCase().includes(term);
        const matchesStage = stageFilter === "all" || row.stage === stageFilter;
        const matchesOwner = ownerFilter === "all" || row.ownerName === ownerFilter;
        return matchesSearch && matchesStage && matchesOwner;
      }),
    [ownerFilter, rows, search, stageFilter],
  );

  const ownerOptions = useMemo(
    () => ["all", ...Array.from(new Set(rows.map((row) => row.ownerName)))],
    [rows],
  );
  const kpis = useMemo(
    () => [
      { id: "enq-kpi-1", label: "Total Enquiries", value: String(rows.length), delta: "Current pipeline", trend: "flat" as const },
      {
        id: "enq-kpi-2",
        label: "Qualified",
        value: String(rows.filter((row) => row.stage === "Qualified").length),
        delta: "Ready for conversion",
        trend: "up" as const,
      },
      {
        id: "enq-kpi-3",
        label: "Overdue Follow-ups",
        value: String(rows.filter((row) => row.queueState === "Overdue").length),
        delta: "Needs immediate action",
        trend: "down" as const,
      },
      {
        id: "enq-kpi-4",
        label: "Converted",
        value: String(rows.filter((row) => row.stage === "Converted").length),
        delta: "Moved to customer/order",
        trend: "up" as const,
      },
    ],
    [rows],
  );

  const columns: DataColumn<EnquiryReportRow>[] = [
    { key: "company", header: "Company", render: (row) => row.companyName },
    { key: "owner", header: "Owner", render: (row) => row.ownerName },
    { key: "stage", header: "Stage", render: (row) => <StatusBadge status={row.stage} /> },
    { key: "queue", header: "Queue", render: (row) => <StatusBadge status={row.queueState} /> },
    { key: "source", header: "Source", render: (row) => row.source },
    { key: "country", header: "Country", render: (row) => row.country },
    { key: "followUp", header: "Next Follow-up", render: (row) => row.nextFollowUp },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales Enquiry Report"
        subtitle="Detailed enquiry register with follow-up and conversion readiness visibility."
        secondaryActions={
          <button className={quickLinkClass} onClick={() => navigate("/reports")}>
            Back to Reports
          </button>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.id} metric={kpi} />
        ))}
      </section>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search company, owner, source, country"
        filters={[
          {
            id: "stage",
            label: "Stage",
            value: stageFilter,
            onChange: setStageFilter,
            options: [
              { value: "all", label: "All Stages" },
              { value: "New", label: "New" },
              { value: "Assigned", label: "Assigned" },
              { value: "Contacted", label: "Contacted" },
              { value: "Follow-up Due", label: "Follow-up Due" },
              { value: "Qualified", label: "Qualified" },
              { value: "Converted", label: "Converted" },
              { value: "Dormant", label: "Dormant" },
            ],
          },
          {
            id: "owner",
            label: "Owner",
            value: ownerFilter,
            onChange: setOwnerFilter,
            options: ownerOptions.map((option) => ({
              value: option,
              label: option === "all" ? "All Owners" : option,
            })),
          },
        ]}
      />

      <DataTable columns={columns} rows={filteredRows} rowKey={(row) => row.leadId} />
    </div>
  );
}

export function VesselReportPage() {
  const navigate = useNavigate();
  const shipments = useShipmentStore((state) => state.shipments);
  const salesOrders = useSalesOrderStore((state) => state.salesOrders);
  const customers = useCrmStore((state) => state.customers);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modeFilter, setModeFilter] = useState("all");

  const orderById = useMemo(
    () => salesOrders.reduce<Record<string, (typeof salesOrders)[number]>>((acc, order) => ({ ...acc, [order.id]: order }), {}),
    [salesOrders],
  );
  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, customer) => ({ ...acc, [customer.id]: customer.displayName }), {}),
    [customers],
  );

  const rows = useMemo<VesselReportRow[]>(
    () =>
      shipments.map((shipment) => {
        const order = orderById[shipment.orderId];
        return {
          shipmentId: shipment.id,
          shipmentNo: shipment.shipmentNo,
          orderNo: order?.orderNo ?? "N/A",
          customerName: order ? customerById[order.customerId] ?? "Unknown Customer" : "Unknown Customer",
          mode: shipment.mode,
          partner: shipment.partner,
          etd: shipment.etd,
          eta: shipment.eta,
          status: shipment.status,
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
          row.partner.toLowerCase().includes(term);
        const matchesStatus = statusFilter === "all" || row.status === statusFilter;
        const matchesMode = modeFilter === "all" || row.mode === modeFilter;
        return matchesSearch && matchesStatus && matchesMode;
      }),
    [modeFilter, rows, search, statusFilter],
  );

  const columns: DataColumn<VesselReportRow>[] = [
    { key: "shipmentNo", header: "Shipment", render: (row) => row.shipmentNo },
    { key: "orderNo", header: "Order", render: (row) => row.orderNo },
    { key: "customer", header: "Customer", render: (row) => row.customerName },
    { key: "mode", header: "Mode", render: (row) => <StatusBadge status={row.mode} /> },
    { key: "partner", header: "Partner", render: (row) => row.partner },
    { key: "etd", header: "ETD", render: (row) => row.etd },
    { key: "eta", header: "ETA", render: (row) => row.eta },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vessel Information Report"
        subtitle="Report parity page for voyage movement and ETA/ETD monitoring."
        secondaryActions={
          <button className={quickLinkClass} onClick={() => navigate("/reports")}>
            Back to Reports
          </button>
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search shipment, order, customer, partner"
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

      <DataTable columns={columns} rows={filteredRows} rowKey={(row) => row.shipmentId} />
    </div>
  );
}

interface RejectionReportRow {
  leadId: string;
  companyName: string;
  ownerName: string;
  rejectionReason: string;
  source: string;
  lastTouch: string;
}

export function EnquiryRejectionsReportPage() {
  const navigate = useNavigate();
  const leads = useCrmStore((state) => state.leads);
  const users = useCrmStore((state) => state.users);
  const [search, setSearch] = useState("");

  const userById = useMemo(
    () => users.reduce<Record<string, string>>((acc, user) => ({ ...acc, [user.id]: user.name }), {}),
    [users],
  );
  const rows = useMemo<RejectionReportRow[]>(
    () =>
      leads
        .filter((lead) => lead.stage === "Dormant")
        .map((lead) => ({
          leadId: lead.id,
          companyName: lead.companyName,
          ownerName: userById[lead.ownerId] ?? "Unassigned",
          rejectionReason: lead.notes || "No active follow-up response",
          source: lead.source,
          lastTouch: lead.lastInteractionAt.slice(0, 10),
        })),
    [leads, userById],
  );

  const filteredRows = useMemo(
    () =>
      rows.filter((row) => {
        const term = search.toLowerCase();
        return (
          !term ||
          row.companyName.toLowerCase().includes(term) ||
          row.ownerName.toLowerCase().includes(term) ||
          row.source.toLowerCase().includes(term) ||
          row.rejectionReason.toLowerCase().includes(term)
        );
      }),
    [rows, search],
  );

  const columns: DataColumn<RejectionReportRow>[] = [
    { key: "company", header: "Company", render: (row) => row.companyName },
    { key: "owner", header: "Owner", render: (row) => row.ownerName },
    { key: "reason", header: "Rejection/Drop Reason", render: (row) => row.rejectionReason },
    { key: "source", header: "Source", render: (row) => row.source },
    { key: "lastTouch", header: "Last Touch", render: (row) => row.lastTouch },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Enquiry Rejection Report"
        subtitle="Report parity view focused on dropped and dormant enquiries."
        secondaryActions={
          <button className={quickLinkClass} onClick={() => navigate("/reports")}>
            Back to Reports
          </button>
        }
      />
      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search company, owner, source, rejection reason"
      />
      <DataTable columns={columns} rows={filteredRows} rowKey={(row) => row.leadId} />
    </div>
  );
}

interface TrendRow {
  monthKey: string;
  total: number;
  qualified: number;
  converted: number;
  dormant: number;
}

export function EnquiryTrendReportPage() {
  const navigate = useNavigate();
  const leads = useCrmStore((state) => state.leads);

  const trendRows = useMemo<TrendRow[]>(() => {
    const grouped = leads.reduce<Record<string, TrendRow>>((acc, lead) => {
      const monthKey = formatMonthKey(lead.lastInteractionAt);
      const current = acc[monthKey] ?? {
        monthKey,
        total: 0,
        qualified: 0,
        converted: 0,
        dormant: 0,
      };
      current.total += 1;
      if (lead.stage === "Qualified") {
        current.qualified += 1;
      }
      if (lead.stage === "Converted") {
        current.converted += 1;
      }
      if (lead.stage === "Dormant") {
        current.dormant += 1;
      }
      acc[monthKey] = current;
      return acc;
    }, {});
    return Object.values(grouped).sort((a, b) => (a.monthKey < b.monthKey ? -1 : 1));
  }, [leads]);

  const maxTotal = Math.max(1, ...trendRows.map((row) => row.total));

  const columns: DataColumn<TrendRow>[] = [
    { key: "month", header: "Month", render: (row) => monthLabel(row.monthKey) },
    { key: "total", header: "Total Enquiries", render: (row) => String(row.total) },
    { key: "qualified", header: "Qualified", render: (row) => String(row.qualified) },
    { key: "converted", header: "Converted", render: (row) => String(row.converted) },
    { key: "dormant", header: "Dormant", render: (row) => String(row.dormant) },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Monthly Enquiry Trend"
        subtitle="Trend view for total enquiries, qualification rate, and dormant conversion leakage."
        secondaryActions={
          <button className={quickLinkClass} onClick={() => navigate("/reports")}>
            Back to Reports
          </button>
        }
      />

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Trend Visualization</h2>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          {trendRows.map((row) => (
            <article key={row.monthKey} className="min-w-[72px] flex-1">
              <div className="flex h-28 items-end rounded bg-slate-100 p-1">
                <div
                  className="w-full rounded bg-slate-900"
                  style={{ height: `${Math.max(8, Math.round((row.total / maxTotal) * 100))}%` }}
                />
              </div>
              <p className="mt-1 text-center text-xs text-slate-600">{monthLabel(row.monthKey)}</p>
            </article>
          ))}
        </div>
      </section>

      <DataTable columns={columns} rows={trendRows} rowKey={(row) => row.monthKey} />

      <section className="rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2">
        <button className={quickLinkClass} onClick={() => navigate("/reports/enquiries")}>
          <ArrowUpRight className="h-3.5 w-3.5" />
          Drill into Sales Enquiry Report
        </button>
      </section>
    </div>
  );
}
