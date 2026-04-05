import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Check,
  Columns2,
  Download,
  Funnel,
  Map,
  Pause,
  Play,
  Table2,
  UserPlus,
  X,
} from "lucide-react";

import { CustomerMap } from "../components/shared/CustomerMap";
import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { PageHeader } from "../components/shared/PageHeader";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
import { useDemoStore } from "../store/demo-store";
import { useCrmStore } from "../store/crm-store";
import type { Customer } from "../types/domain";

interface CustomerFormState {
  legalName: string;
  displayName: string;
  country: string;
  ownerId: string;
  paymentTerms: string;
  kycStatus: Customer["kycStatus"];
}

type CustomerViewMode = "table" | "map" | "split";

const VIEW_MODE_STORAGE_KEY = "erp-demo-customers-view-mode";
const SPLIT_RATIO_STORAGE_KEY = "erp-demo-customers-split-ratio";

const emptyForm = (ownerId: string): CustomerFormState => ({
  legalName: "",
  displayName: "",
  country: "",
  ownerId,
  paymentTerms: "Advance",
  kycStatus: "Pending",
});

const isCustomerViewMode = (value: string | null): value is CustomerViewMode =>
  value === "table" || value === "map" || value === "split";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function getInitialViewMode(): CustomerViewMode {
  if (typeof window === "undefined") {
    return "split";
  }

  const persisted = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
  return isCustomerViewMode(persisted) ? persisted : "split";
}

function getInitialSplitRatio(): number {
  if (typeof window === "undefined") {
    return 0.5;
  }

  const persisted = Number(window.localStorage.getItem(SPLIT_RATIO_STORAGE_KEY));
  if (!Number.isFinite(persisted)) {
    return 0.5;
  }

  return clamp(persisted, 0.32, 0.68);
}

function getIsDesktop() {
  if (typeof window === "undefined") {
    return true;
  }
  return window.matchMedia("(min-width: 1024px)").matches;
}

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonActiveClass = "border-slate-900 bg-slate-900 text-white hover:bg-slate-800";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";
const iconButtonTableClass =
  "inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 text-slate-700 transition hover:bg-slate-50";

const viewModeIcons = {
  table: Table2,
  map: Map,
  split: Columns2,
} as const;

export function CustomersPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedMapCustomerId, setSelectedMapCustomerId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [viewMode, setViewMode] = useState<CustomerViewMode>(getInitialViewMode);
  const [splitRatio, setSplitRatio] = useState<number>(getInitialSplitRatio);
  const [isDesktop, setIsDesktop] = useState(getIsDesktop);
  const [isResizing, setIsResizing] = useState(false);
  const [mapViewportFilterEnabled, setMapViewportFilterEnabled] = useState(false);
  const [visibleMapCustomerIds, setVisibleMapCustomerIds] = useState<string[] | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const currentRole = useDemoStore((state) => state.currentRole);

  const { users, customers, createCustomer, setCustomerStatus } = useCrmStore((state) => ({
    users: state.users,
    customers: state.customers,
    createCustomer: state.createCustomer,
    setCustomerStatus: state.setCustomerStatus,
  }));
  const defaultOwnerId = users[0]?.id ?? "";
  const [form, setForm] = useState<CustomerFormState>(emptyForm(defaultOwnerId));
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode);
  }, [viewMode]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(SPLIT_RATIO_STORAGE_KEY, String(splitRatio));
  }, [splitRatio]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const media = window.matchMedia("(min-width: 1024px)");
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);

    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!isResizing) {
      return;
    }

    const onPointerMove = (event: PointerEvent) => {
      const container = splitContainerRef.current;
      if (!container) {
        return;
      }

      const rect = container.getBoundingClientRect();
      if (!rect.width) {
        return;
      }

      const nextRatio = clamp((event.clientX - rect.left) / rect.width, 0.32, 0.68);
      setSplitRatio(nextRatio);
    };

    const onPointerUp = () => setIsResizing(false);

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp, { once: true });

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [isResizing]);

  const usersById = useMemo(
    () => users.reduce<Record<string, string>>((acc, user) => ({ ...acc, [user.id]: user.name }), {}),
    [users],
  );

  const filteredCustomers = useMemo(
    () =>
      customers.filter((customer) => {
        const term = search.toLowerCase();
        const matchesSearch =
          !term ||
          customer.displayName.toLowerCase().includes(term) ||
          customer.code.toLowerCase().includes(term) ||
          customer.legalName.toLowerCase().includes(term);
        const matchesStatus = statusFilter === "all" || customer.status === statusFilter;
        const matchesCountry = countryFilter === "all" || customer.country === countryFilter;
        return matchesSearch && matchesStatus && matchesCountry;
      }),
    [customers, search, statusFilter, countryFilter],
  );

  const effectiveViewMode = isDesktop ? viewMode : viewMode === "map" ? "map" : "table";

  const visibleMapCustomerSet = useMemo(() => {
    if (!visibleMapCustomerIds) {
      return null;
    }
    return new Set(visibleMapCustomerIds);
  }, [visibleMapCustomerIds]);

  const scopedCustomers = useMemo(() => {
    if (effectiveViewMode === "table") {
      return filteredCustomers;
    }

    if (!mapViewportFilterEnabled || !visibleMapCustomerSet) {
      return filteredCustomers;
    }

    return filteredCustomers.filter((customer) => visibleMapCustomerSet.has(customer.id));
  }, [effectiveViewMode, filteredCustomers, mapViewportFilterEnabled, visibleMapCustomerSet]);

  const kpis = useMemo(
    () => [
      {
        id: "c-kpi-1",
        label: "Total Customers",
        value: String(customers.length),
        delta: "+2 this week",
        trend: "up" as const,
      },
      {
        id: "c-kpi-2",
        label: "Active Accounts",
        value: String(customers.filter((customer) => customer.status === "Active").length),
        delta: "Stable",
        trend: "flat" as const,
      },
      {
        id: "c-kpi-3",
        label: "Compliance Review",
        value: String(customers.filter((customer) => customer.status === "Compliance Review").length),
        delta: "-1",
        trend: "down" as const,
      },
      {
        id: "c-kpi-4",
        label: "On Hold",
        value: String(customers.filter((customer) => customer.status === "On Hold").length),
        delta: "0",
        trend: "flat" as const,
      },
    ],
    [customers],
  );

  const indiaCustomersInView = useMemo(
    () => filteredCustomers.filter((customer) => customer.country.trim().toLowerCase() === "india").length,
    [filteredCustomers],
  );

  const activeFilterCount = useMemo(
    () =>
      Number(search.trim().length > 0) + Number(statusFilter !== "all") + Number(countryFilter !== "all"),
    [search, statusFilter, countryFilter],
  );

  const effectiveSelectedMapCustomerId = useMemo(() => {
    if (!filteredCustomers.length) {
      return null;
    }

    if (selectedMapCustomerId && filteredCustomers.some((customer) => customer.id === selectedMapCustomerId)) {
      return selectedMapCustomerId;
    }

    return filteredCustomers[0].id;
  }, [filteredCustomers, selectedMapCustomerId]);

  const handleVisibleCustomerIdsChange = useCallback((customerIds: string[]) => {
    setVisibleMapCustomerIds((previousIds) => {
      if (
        previousIds &&
        previousIds.length === customerIds.length &&
        previousIds.every((id, index) => id === customerIds[index])
      ) {
        return previousIds;
      }

      return customerIds;
    });
  }, []);

  const columns: DataColumn<Customer>[] = [
    { key: "code", header: "Code", render: (customer) => customer.code },
    {
      key: "displayName",
      header: "Customer",
      render: (customer) => (
        <div className="min-w-0">
          <Link
            className="font-medium text-slate-900 transition hover:text-slate-700 hover:underline"
            to={`/crm/customers/${customer.id}`}
            onClick={(event) => event.stopPropagation()}
            title={`Open ${customer.displayName}`}
          >
            {customer.displayName}
          </Link>
        </div>
      ),
    },
    { key: "country", header: "Country", render: (customer) => customer.country },
    { key: "owner", header: "Owner", render: (customer) => usersById[customer.ownerId] ?? "Unassigned" },
    { key: "kyc", header: "KYC", render: (customer) => <StatusBadge status={customer.kycStatus} /> },
    { key: "status", header: "Status", render: (customer) => <StatusBadge status={customer.status} /> },
    {
      key: "actions",
      header: "Account",
      render: (customer) => (
        <div className="flex gap-2">
          <button
            className={iconButtonTableClass}
            onClick={(event) => {
              event.stopPropagation();
              const nextStatus = customer.status === "On Hold" ? "Active" : "On Hold";
              setCustomerStatus(customer.id, nextStatus);
              setMessage(`${customer.displayName} marked as ${nextStatus}.`);
            }}
            title={customer.status === "On Hold" ? `Set ${customer.displayName} active` : `Set ${customer.displayName} on hold`}
            aria-label={customer.status === "On Hold" ? `Set ${customer.displayName} active` : `Set ${customer.displayName} on hold`}
          >
            {customer.status === "On Hold" ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
        </div>
      ),
    },
  ];

  const onCreateCustomer = () => {
    if (!form.displayName.trim() || !form.legalName.trim() || !form.country.trim() || !form.ownerId) {
      setMessage("Customer creation needs legal name, display name, country and owner.");
      return;
    }
    const created = createCustomer({
      legalName: form.legalName.trim(),
      displayName: form.displayName.trim(),
      country: form.country.trim(),
      ownerId: form.ownerId,
      paymentTerms: form.paymentTerms,
      kycStatus: form.kycStatus,
    });
    setPanelOpen(false);
    setForm(emptyForm(defaultOwnerId));
    setMessage(`${created.displayName} created.`);
  };

  const tablePanel = (
    <section className="space-y-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Customer List</h2>
          <p className="mt-1 text-sm text-slate-600">
            Select a row to sync the map, or open the account from the customer name.
          </p>
        </div>
        <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
          Rows {scopedCustomers.length}
          {mapViewportFilterEnabled && effectiveViewMode !== "table" ? ` of ${filteredCustomers.length}` : ""}
        </div>
      </div>
      <DataTable
        columns={columns}
        rows={scopedCustomers}
        rowKey={(customer) => customer.id}
        onRowClick={(customer) => setSelectedMapCustomerId(customer.id)}
        getRowClassName={(customer) =>
          effectiveSelectedMapCustomerId === customer.id ? "bg-indigo-50/80 ring-1 ring-inset ring-indigo-200" : ""
        }
        emptyDescription={
          mapViewportFilterEnabled && effectiveViewMode !== "table"
            ? "No customers are in the current map bounds. Pan or zoom the map to broaden the view."
            : "Adjust filters or try a broader search."
        }
      />
    </section>
  );

  const mapPanel = (
    <section className="space-y-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Map View</h2>
          <p className="mt-1 text-sm text-slate-600">
            Pins reflect the filtered list with an India-first viewport for day-to-day customer coverage.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={mapViewportFilterEnabled}
              onChange={(event) => setMapViewportFilterEnabled(event.target.checked)}
              className="h-3.5 w-3.5 accent-slate-900"
            />
            Show only visible map area
          </label>
          <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            Showing {filteredCustomers.length} customers | India: {indiaCustomersInView}
          </div>
        </div>
      </div>
      <CustomerMap
        customers={filteredCustomers}
        selectedCustomerId={effectiveSelectedMapCustomerId ?? undefined}
        onSelectCustomer={setSelectedMapCustomerId}
        onOpenCustomer={(customerId) => navigate(`/crm/customers/${customerId}`)}
        onVisibleCustomerIdsChange={handleVisibleCustomerIdsChange}
      />
    </section>
  );

  const mapModeList = (
    <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">Map Selection</h3>
        <span className="text-xs text-slate-500">{scopedCustomers.length} records</span>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {scopedCustomers.map((customer) => {
          const selected = effectiveSelectedMapCustomerId === customer.id;
          return (
            <article
              key={customer.id}
              className={`rounded-lg border p-3 transition ${
                selected ? "border-indigo-300 bg-indigo-50" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
              }`}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedMapCustomerId(customer.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setSelectedMapCustomerId(customer.id);
                }
              }}
            >
              <Link
                className="text-sm font-semibold text-slate-900 transition hover:text-slate-700 hover:underline"
                to={`/crm/customers/${customer.id}`}
                onClick={(event) => event.stopPropagation()}
                title={`Open ${customer.displayName}`}
              >
                {customer.displayName}
              </Link>
              <p className="mt-1 text-xs text-slate-600">{customer.code}</p>
              <p className="mt-1 text-xs text-slate-600">{customer.country}</p>
              <div className="mt-2 flex items-center justify-between">
                <StatusBadge status={customer.status} />
                <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  {selected ? "Selected" : "Tap card to select"}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customers"
        subtitle="Search, segment, and review active customer accounts."
        secondaryActions={
          <>
            <button
              type="button"
              className={`${iconButtonClass} ${
                filtersOpen ? iconButtonActiveClass : ""
              }`}
              onClick={() => setFiltersOpen((previous) => !previous)}
              title={`Toggle filters${activeFilterCount ? ` (${activeFilterCount} active)` : ""}`}
              aria-label={`Toggle filters${activeFilterCount ? ` (${activeFilterCount} active)` : ""}`}
            >
              <Funnel className="h-4 w-4" />
            </button>
            <div className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 lg:flex">
              {([
                { id: "table", label: "Table" },
                { id: "map", label: "Map" },
                { id: "split", label: "Split" },
              ] as const).map((mode) => {
                const ModeIcon = viewModeIcons[mode.id];
                return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setViewMode(mode.id)}
                  className={`${iconButtonClass} ${
                    viewMode === mode.id ? iconButtonActiveClass : ""
                  }`}
                  title={`${mode.label} view`}
                  aria-label={`${mode.label} view`}
                >
                  <ModeIcon className="h-4 w-4" />
                </button>
                );
              })}
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 lg:hidden">
              {([
                { id: "table", label: "Table" },
                { id: "map", label: "Map" },
              ] as const).map((mode) => {
                const ModeIcon = viewModeIcons[mode.id];
                return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setViewMode(mode.id)}
                  className={`${iconButtonClass} ${
                    effectiveViewMode === mode.id ? iconButtonActiveClass : ""
                  }`}
                  title={`${mode.label} view`}
                  aria-label={`${mode.label} view`}
                >
                  <ModeIcon className="h-4 w-4" />
                </button>
                );
              })}
            </div>
            <button
              className={iconButtonClass}
              onClick={() => setMessage(`Exported ${scopedCustomers.length} customer rows (demo action).`)}
              title="Export customer list"
              aria-label="Export customer list"
            >
              <Download className="h-4 w-4" />
            </button>
          </>
        }
        primaryAction={
          <button
            className={iconButtonPrimaryClass}
            onClick={() => setPanelOpen(true)}
            title="New customer"
            aria-label="New customer"
          >
            <UserPlus className="h-4 w-4" />
          </button>
        }
      />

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
          searchPlaceholder="Search by customer name, legal name or code"
          filters={[
            {
              id: "status",
              label: "Status",
              value: statusFilter,
              onChange: setStatusFilter,
              options: [
                { label: "All Statuses", value: "all" },
                { label: "Draft", value: "Draft" },
                { label: "Active", value: "Active" },
                { label: "On Hold", value: "On Hold" },
                { label: "Compliance Review", value: "Compliance Review" },
              ],
            },
            {
              id: "country",
              label: "Country",
              value: countryFilter,
              onChange: setCountryFilter,
              options: [
                { label: "All Countries", value: "all" },
                ...Array.from(new Set(customers.map((customer) => customer.country))).map((country) => ({
                  label: country,
                  value: country,
                })),
              ],
            },
          ]}
        />
      ) : null}

      {effectiveViewMode === "split" && isDesktop ? (
        <div
          ref={splitContainerRef}
          className="hidden items-stretch lg:grid"
          style={{
            gridTemplateColumns: `minmax(0, ${splitRatio * 100}%) 12px minmax(0, ${(1 - splitRatio) * 100}%)`,
          }}
        >
          <div className="min-w-0 pr-2">{tablePanel}</div>
          <div
            role="separator"
            aria-label="Resize split panes"
            aria-orientation="vertical"
            onPointerDown={(event) => {
              event.preventDefault();
              setIsResizing(true);
            }}
            className={`group relative flex cursor-col-resize items-center justify-center rounded-lg transition ${
              isResizing ? "bg-slate-300" : "bg-slate-200 hover:bg-slate-300"
            }`}
          >
            <span className="h-12 w-1 rounded-full bg-slate-500/60" />
          </div>
          <div className="min-w-0 pl-2">{mapPanel}</div>
        </div>
      ) : null}

      {effectiveViewMode === "table" ? tablePanel : null}

      {effectiveViewMode === "map" ? (
        <div className="space-y-4">
          {mapPanel}
          {mapModeList}
        </div>
      ) : null}

      <SlidePanel
        open={panelOpen}
        title="Create Customer"
        description="This is a frontend-only customer creation flow for demo walkthroughs."
        onClose={() => setPanelOpen(false)}
      >
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Display Name</span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.displayName}
              onChange={(event) => setForm((prev) => ({ ...prev, displayName: event.target.value }))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Legal Name</span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.legalName}
              onChange={(event) => setForm((prev) => ({ ...prev, legalName: event.target.value }))}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Country</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.country}
                onChange={(event) => setForm((prev) => ({ ...prev, country: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Owner</span>
              <select
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.ownerId}
                onChange={(event) => setForm((prev) => ({ ...prev, ownerId: event.target.value }))}
              >
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Payment Terms</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.paymentTerms}
                onChange={(event) => setForm((prev) => ({ ...prev, paymentTerms: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">KYC Status</span>
              <select
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.kycStatus}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, kycStatus: event.target.value as Customer["kycStatus"] }))
                }
              >
                <option value="Pending">Pending</option>
                <option value="Verified">Verified</option>
                <option value="Rejected">Rejected</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              className={iconButtonClass}
              onClick={() => setPanelOpen(false)}
              title="Cancel"
              aria-label="Cancel"
            >
              <X className="h-4 w-4" />
            </button>
            <button
              className={iconButtonPrimaryClass}
              onClick={onCreateCustomer}
              title="Create customer"
              aria-label="Create customer"
            >
              <Check className="h-4 w-4" />
            </button>
          </div>
        </div>
      </SlidePanel>

      {currentRole === "sales_head" ? (
        <p className="text-xs text-slate-500">Sales Head has oversight access. Create/edit is still enabled for demo flow.</p>
      ) : null}
    </div>
  );
}

