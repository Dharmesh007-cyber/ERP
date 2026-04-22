import { useMemo, useState } from "react";
import { Download, Funnel } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { useDemoStore } from "../store/demo-store";
import { useDocumentArchiveStore } from "../store/document-archive-store";
import { useSalesOrderStore } from "../store/order-store";
import type { ArchiveItem } from "../types/domain";

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";

type ArchiveAction = {
  label: string;
  run: () => void | Promise<void>;
};

export function ArchivePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const { salesOrders } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
  }));
  const { archiveItems } = useDocumentArchiveStore((state) => ({
    archiveItems: state.archiveItems,
  }));

  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [previewItemId, setPreviewItemId] = useState<string | null>(archiveItems[0]?.id ?? null);

  const customerOptions = useMemo(
    () => ["all", ...Array.from(new Set(archiveItems.map((item) => item.customer)))],
    [archiveItems],
  );
  const yearOptions = useMemo(
    () => ["all", ...Array.from(new Set(archiveItems.map((item) => item.year))).sort()],
    [archiveItems],
  );
  const entityOptions = useMemo(
    () => ["all", ...Array.from(new Set(archiveItems.map((item) => item.entityType)))],
    [archiveItems],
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
  const withOrderContext = (path: string) => {
    if (!workflowOrder || /[?&]orderId=/.test(path)) {
      return path;
    }
    return `${path}${path.includes("?") ? "&" : "?"}orderId=${workflowOrder.id}`;
  };

  const filteredItems = useMemo(
    () =>
      archiveItems.filter((item) => {
        if (
          workflowOrder &&
          item.orderNo !== workflowOrder.orderNo &&
          !item.searchableRefs.includes(workflowOrder.orderNo) &&
          !item.searchableRefs.includes(workflowOrder.id)
        ) {
          return false;
        }
        const term = search.toLowerCase();
        const matchesSearch =
          !term ||
          item.reference.toLowerCase().includes(term) ||
          item.customer.toLowerCase().includes(term) ||
          item.path.toLowerCase().includes(term) ||
          item.searchableRefs.some((ref) => ref.toLowerCase().includes(term));
        const matchesEntity = entityFilter === "all" || item.entityType === entityFilter;
        const matchesCustomer = customerFilter === "all" || item.customer === customerFilter;
        const matchesYear = yearFilter === "all" || item.year === yearFilter;
        return matchesSearch && matchesEntity && matchesCustomer && matchesYear;
      }),
    [archiveItems, customerFilter, entityFilter, search, workflowOrder, yearFilter],
  );

  const activeFilterCount = useMemo(
    () => Number(search.trim().length > 0) + Number(entityFilter !== "all") + Number(customerFilter !== "all") + Number(yearFilter !== "all"),
    [customerFilter, entityFilter, search, yearFilter],
  );

  const previewItem = filteredItems.find((item) => item.id === previewItemId) ?? filteredItems[0];

  const getPrimaryAction = (item: ArchiveItem): ArchiveAction => {
    if (item.sourceRoute) {
      return {
        label: "View Details",
        run: () => navigate(withOrderContext(item.sourceRoute!)),
      };
    }

    return {
      label: "Copy Refs",
      run: async () => {
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(item.searchableRefs.join(", "));
            setMessage(`Copied refs for ${item.reference}.`);
          } else {
            setMessage("Clipboard API unavailable in this environment.");
          }
        } catch {
          setMessage("Copy failed. Clipboard permissions unavailable.");
        }
      },
    };
  };

  const columns: DataColumn<ArchiveItem>[] = [
    { key: "entity", header: "Entity Type", render: (item) => item.entityType },
    {
      key: "reference",
      header: "Reference",
      render: (item) => (
        <button
          className="font-medium text-indigo-700 hover:underline"
          onClick={() => navigate(withOrderContext(`/archive/${item.id}`))}
        >
          {item.reference}
        </button>
      ),
    },
    { key: "customer", header: "Customer", render: (item) => item.customer },
    { key: "year", header: "Year", render: (item) => item.year },
    { key: "order", header: "Order", render: (item) => item.orderNo ?? "N/A" },
    { key: "shipment", header: "Shipment", render: (item) => item.shipmentNo ?? "N/A" },
    { key: "path", header: "Path", render: (item) => item.path },
    { key: "updatedAt", header: "Updated At", render: (item) => item.updatedAt },
    {
      key: "actions",
      header: "Action",
      className: "w-36",
      render: (item) => {
        const action = getPrimaryAction(item);
        return (
          <button
            className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            onClick={async (event) => {
              event.stopPropagation();
              await action.run();
            }}
            title={action.label}
            aria-label={action.label}
          >
            {action.label}
          </button>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Archive"
        subtitle="Search archived records by customer, reference, or hierarchy and jump into linked evidence fast."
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
              onClick={() => setMessage(`Exported ${filteredItems.length} archive rows (demo action).`)}
              title="Export archive register"
              aria-label="Export archive register"
            >
              <Download className="h-4 w-4" />
            </button>
          </>
        }
      />

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>
      ) : null}
      {workflowOrder ? (
        <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm text-cyan-900">
          Workflow context active for order {workflowOrder.orderNo}. Archive results are filtered to this order.
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Functional Audits</h3>
            <p className="mt-1 text-sm text-slate-600">Use module-specific audit panels for Sales, Finance, and Documentation trails.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              onClick={() => navigate(withOrderContext("/audit/sales"))}
            >
              Sales Audit
            </button>
            <button
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              onClick={() => navigate(withOrderContext("/audit/finance"))}
            >
              Finance Audit
            </button>
            <button
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              onClick={() => navigate(withOrderContext("/audit/documentation"))}
            >
              Documentation Audit
            </button>
          </div>
        </div>
      </section>

      {filtersOpen ? (
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by reference, customer, path, BL, order or shipment"
          filters={[
            {
              id: "entity",
              label: "Entity",
              value: entityFilter,
              onChange: setEntityFilter,
              options: entityOptions.map((option) => ({
                value: option,
                label: option === "all" ? "All Entities" : option,
              })),
            },
            {
              id: "customer",
              label: "Customer",
              value: customerFilter,
              onChange: setCustomerFilter,
              options: customerOptions.map((option) => ({
                value: option,
                label: option === "all" ? "All Customers" : option,
              })),
            },
            {
              id: "year",
              label: "Year",
              value: yearFilter,
              onChange: setYearFilter,
              options: yearOptions.map((option) => ({
                value: option,
                label: option === "all" ? "All Years" : option,
              })),
            },
          ]}
        />
      ) : null}

      {previewItem ? (
        <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Hierarchy Preview</h3>
              <p className="mt-2 text-sm text-slate-700">{previewItem.path}</p>
            </div>
            <div className="flex gap-2">
              <StatusBadge status={previewItem.entityType} />
              <StatusBadge status={previewItem.year} />
            </div>
          </div>
        </section>
      ) : null}

      <DataTable
        columns={columns}
        rows={filteredItems}
        rowKey={(item) => item.id}
        onRowClick={(item) => setPreviewItemId(item.id)}
        getRowClassName={(item) => (item.id === previewItem?.id ? "bg-slate-50/80" : "")}
      />
    </div>
  );
}
