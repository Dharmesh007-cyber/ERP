import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { useAcknowledgementStore } from "../store/ack-store";
import { useCrmStore } from "../store/crm-store";
import { useDocumentArchiveStore } from "../store/document-archive-store";
import { useLCStore } from "../store/lc-store";
import { usePaymentStore } from "../store/payment-store";
import { useQuoteStore } from "../store/quote-store";
import { useSalesOrderStore } from "../store/order-store";

interface AuditRow {
  id: string;
  module: string;
  entityRef: string;
  action: string;
  description: string;
  timestamp: string;
  actorName: string;
  severity: "Info" | "Warning" | "Critical";
}

const quickLinkClass =
  "inline-flex items-center rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50";

function normalizeSeverity(action: string): AuditRow["severity"] {
  const normalized = action.toLowerCase();
  if (normalized.includes("rejected") || normalized.includes("blocked") || normalized.includes("exception")) {
    return "Critical";
  }
  if (normalized.includes("pending") || normalized.includes("approval") || normalized.includes("warning")) {
    return "Warning";
  }
  return "Info";
}

function byLatestTimestamp(a: AuditRow, b: AuditRow) {
  if (a.timestamp === b.timestamp) {
    return 0;
  }
  return a.timestamp < b.timestamp ? 1 : -1;
}

function useActorMap() {
  const users = useCrmStore((state) => state.users);
  return useMemo(
    () => users.reduce<Record<string, string>>((acc, user) => ({ ...acc, [user.id]: user.name }), {}),
    [users],
  );
}

function AuditTable({
  rows,
  title,
  subtitle,
}: {
  rows: AuditRow[];
  title: string;
  subtitle: string;
}) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");

  const moduleOptions = useMemo(
    () => ["all", ...Array.from(new Set(rows.map((row) => row.module)))],
    [rows],
  );
  const filteredRows = useMemo(
    () =>
      rows.filter((row) => {
        const term = search.toLowerCase();
        const matchesSearch =
          !term ||
          row.entityRef.toLowerCase().includes(term) ||
          row.action.toLowerCase().includes(term) ||
          row.actorName.toLowerCase().includes(term) ||
          row.description.toLowerCase().includes(term);
        const matchesModule = moduleFilter === "all" || row.module === moduleFilter;
        const matchesSeverity = severityFilter === "all" || row.severity === severityFilter;
        return matchesSearch && matchesModule && matchesSeverity;
      }),
    [moduleFilter, rows, search, severityFilter],
  );

  const columns: DataColumn<AuditRow>[] = [
    { key: "timestamp", header: "Timestamp", render: (row) => row.timestamp },
    { key: "module", header: "Module", render: (row) => row.module },
    { key: "entity", header: "Entity Ref", render: (row) => row.entityRef },
    { key: "action", header: "Action", render: (row) => row.action },
    { key: "severity", header: "Severity", render: (row) => <StatusBadge status={row.severity} /> },
    { key: "actor", header: "Actor", render: (row) => row.actorName },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        subtitle={subtitle}
        secondaryActions={
          <button className={quickLinkClass} onClick={() => navigate("/archive")}>
            Back to Archive
          </button>
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by entity, action, actor, description"
        filters={[
          {
            id: "module",
            label: "Module",
            value: moduleFilter,
            onChange: setModuleFilter,
            options: moduleOptions.map((option) => ({
              value: option,
              label: option === "all" ? "All Modules" : option,
            })),
          },
          {
            id: "severity",
            label: "Severity",
            value: severityFilter,
            onChange: setSeverityFilter,
            options: [
              { value: "all", label: "All Levels" },
              { value: "Info", label: "Info" },
              { value: "Warning", label: "Warning" },
              { value: "Critical", label: "Critical" },
            ],
          },
        ]}
      />

      <DataTable columns={columns} rows={filteredRows} rowKey={(row) => row.id} />
    </div>
  );
}

export function SalesAuditPage() {
  const actorById = useActorMap();
  const quoteActivities = useQuoteStore((state) => state.quoteActivities);
  const salesOrderActivities = useSalesOrderStore((state) => state.salesOrderActivities);
  const interactions = useCrmStore((state) => state.interactions);

  const rows = useMemo<AuditRow[]>(() => {
    const quoteRows = quoteActivities.map((activity) => ({
      id: `audit-sales-quote-${activity.id}`,
      module: "Quotations",
      entityRef: activity.quoteId,
      action: activity.title,
      description: activity.description,
      timestamp: activity.timestamp,
      actorName: actorById[activity.actorId] ?? "System",
      severity: normalizeSeverity(activity.title),
    }));

    const orderRows = salesOrderActivities.map((activity) => ({
      id: `audit-sales-order-${activity.id}`,
      module: "Sales Orders",
      entityRef: activity.orderId,
      action: activity.title,
      description: activity.description,
      timestamp: activity.timestamp,
      actorName: actorById[activity.actorId] ?? "System",
      severity: normalizeSeverity(activity.title),
    }));

    const interactionRows = interactions.map((interaction) => ({
      id: `audit-sales-int-${interaction.id}`,
      module: interaction.entityType === "lead" ? "Lead Follow-up" : "Customer Interactions",
      entityRef: interaction.entityId,
      action: interaction.interactionType,
      description: interaction.summary,
      timestamp: interaction.timestamp,
      actorName: actorById[interaction.actorId] ?? "System",
      severity: normalizeSeverity(interaction.interactionType),
    }));

    return [...quoteRows, ...orderRows, ...interactionRows].sort(byLatestTimestamp);
  }, [actorById, interactions, quoteActivities, salesOrderActivities]);

  return (
    <AuditTable
      rows={rows}
      title="Sales Audit"
      subtitle="Module-scoped event trail for lead interactions, quotations, and sales-order transitions."
    />
  );
}

export function FinanceAuditPage() {
  const actorById = useActorMap();
  const paymentActivities = usePaymentStore((state) => state.paymentActivities);
  const lcActivities = useLCStore((state) => state.lcActivities);
  const acknowledgementActivities = useAcknowledgementStore((state) => state.acknowledgementActivities);

  const rows = useMemo<AuditRow[]>(() => {
    const paymentRows = paymentActivities.map((activity) => ({
      id: `audit-fin-pay-${activity.id}`,
      module: "Payments",
      entityRef: activity.paymentId,
      action: activity.title,
      description: activity.description,
      timestamp: activity.timestamp,
      actorName: actorById[activity.actorId] ?? "System",
      severity: normalizeSeverity(activity.title),
    }));

    const lcRows = lcActivities.map((activity) => ({
      id: `audit-fin-lc-${activity.id}`,
      module: "Letter of Credit",
      entityRef: activity.lcId,
      action: activity.title,
      description: activity.description,
      timestamp: activity.timestamp,
      actorName: actorById[activity.actorId] ?? "System",
      severity: normalizeSeverity(activity.title),
    }));

    const ackRows = acknowledgementActivities.map((activity) => ({
      id: `audit-fin-ack-${activity.id}`,
      module: "Acknowledgements",
      entityRef: activity.acknowledgementId,
      action: activity.title,
      description: activity.description,
      timestamp: activity.timestamp,
      actorName: actorById[activity.actorId] ?? "System",
      severity: normalizeSeverity(activity.title),
    }));

    return [...paymentRows, ...lcRows, ...ackRows].sort(byLatestTimestamp);
  }, [acknowledgementActivities, actorById, lcActivities, paymentActivities]);

  return (
    <AuditTable
      rows={rows}
      title="Finance Audit"
      subtitle="Finance event log for payment controls, LC lifecycle events, and acknowledgement actions."
    />
  );
}

export function DocumentationAuditPage() {
  const actorById = useActorMap();
  const shipmentDocumentActivities = useDocumentArchiveStore((state) => state.shipmentDocumentActivities);
  const archiveAuditEvents = useDocumentArchiveStore((state) => state.archiveAuditEvents);

  const rows = useMemo<AuditRow[]>(() => {
    const documentRows = shipmentDocumentActivities.map((activity) => ({
      id: `audit-doc-pack-${activity.id}`,
      module: "Document Packs",
      entityRef: activity.shipmentId,
      action: activity.title,
      description: activity.description,
      timestamp: activity.timestamp,
      actorName: actorById[activity.actorId] ?? "System",
      severity: normalizeSeverity(activity.title),
    }));

    const archiveRows = archiveAuditEvents.map((event) => ({
      id: `audit-doc-archive-${event.id}`,
      module: "Archive",
      entityRef: event.archiveItemId,
      action: event.title,
      description: event.description,
      timestamp: event.timestamp,
      actorName: actorById[event.actorId] ?? "System",
      severity: normalizeSeverity(event.title),
    }));

    return [...documentRows, ...archiveRows].sort(byLatestTimestamp);
  }, [actorById, archiveAuditEvents, shipmentDocumentActivities]);

  return (
    <AuditTable
      rows={rows}
      title="Documentation Audit"
      subtitle="Version, approval, distribution, and archive evidence trail for shipment documentation."
    />
  );
}
