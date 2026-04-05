import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { PageHeader } from "../components/shared/PageHeader";
import { PricePreviewWidget } from "../components/shared/PricePreviewWidget";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
import { useCrmStore } from "../store/crm-store";
import { useProductPricingStore } from "../store/product-pricing-store";
import type { PriceRule } from "../types/domain";

interface RuleFormState {
  productId: string;
  scopeType: PriceRule["scopeType"];
  scopeValue: string;
  currency: PriceRule["currency"];
  unitPrice: string;
  effectiveFrom: string;
  effectiveTo: string;
  fxMode: PriceRule["fxMode"];
}

const today = new Date().toISOString().slice(0, 10);

export function PricingRulesPage() {
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState("all");
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const customers = useCrmStore((state) => state.customers);
  const { products, priceRules, createPriceRule, updatePriceRule, togglePriceRuleStatus, resolvePrice } =
    useProductPricingStore((state) => ({
      products: state.products,
      priceRules: state.priceRules,
      createPriceRule: state.createPriceRule,
      updatePriceRule: state.updatePriceRule,
      togglePriceRuleStatus: state.togglePriceRuleStatus,
      resolvePrice: state.resolvePrice,
    }));

  const initialProductId = products[0]?.id ?? "";
  const [form, setForm] = useState<RuleFormState>({
    productId: initialProductId,
    scopeType: "customer",
    scopeValue: customers[0]?.id ?? "",
    currency: "USD",
    unitPrice: "",
    effectiveFrom: today,
    effectiveTo: today,
    fxMode: "Fixed",
  });

  const productById = useMemo(
    () => products.reduce<Record<string, string>>((acc, product) => ({ ...acc, [product.id]: product.name }), {}),
    [products],
  );

  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, customer) => ({ ...acc, [customer.id]: customer.displayName }), {}),
    [customers],
  );

  const filteredRules = useMemo(
    () =>
      priceRules.filter((rule) => {
        const term = search.toLowerCase();
        const productName = productById[rule.productId]?.toLowerCase() ?? "";
        const matchesSearch =
          !term ||
          productName.includes(term) ||
          rule.scopeValue.toLowerCase().includes(term) ||
          rule.currency.toLowerCase().includes(term);
        const matchesStatus = statusFilter === "all" || rule.status === statusFilter;
        const matchesScope = scopeFilter === "all" || rule.scopeType === scopeFilter;
        return matchesSearch && matchesStatus && matchesScope;
      }),
    [priceRules, productById, scopeFilter, search, statusFilter],
  );

  const scopeLabel = (rule: PriceRule) => {
    if (rule.scopeType === "customer") {
      return customerById[rule.scopeValue] ?? rule.scopeValue;
    }
    return rule.scopeValue;
  };

  const scopeBadge = (scopeType: PriceRule["scopeType"]) => {
    const label =
      scopeType === "customer"
        ? "Customer Specific"
        : scopeType === "tier"
          ? "Tier Based"
          : "Currency Specific";
    const style =
      scopeType === "customer"
        ? "bg-indigo-50 text-indigo-700 border-indigo-200"
        : scopeType === "tier"
          ? "bg-amber-50 text-amber-700 border-amber-200"
          : "bg-cyan-50 text-cyan-700 border-cyan-200";
    return <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${style}`}>{label}</span>;
  };

  const columns: DataColumn<PriceRule>[] = [
    { key: "product", header: "Product", render: (rule) => productById[rule.productId] ?? "Unknown Product" },
    { key: "scope", header: "Rule Type", render: (rule) => scopeBadge(rule.scopeType) },
    { key: "scopeValue", header: "Target", render: (rule) => scopeLabel(rule) },
    { key: "currency", header: "Currency", render: (rule) => rule.currency },
    { key: "price", header: "Unit Price", render: (rule) => rule.unitPrice.toLocaleString() },
    { key: "effective", header: "Effective Range", render: (rule) => `${rule.effectiveFrom} to ${rule.effectiveTo}` },
    { key: "status", header: "Status", render: (rule) => <StatusBadge status={rule.status} /> },
    {
      key: "actions",
      header: "Actions",
      render: (rule) => (
        <div className="flex gap-2">
          <button
            className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            onClick={() => {
              setEditingRuleId(rule.id);
              setForm({
                productId: rule.productId,
                scopeType: rule.scopeType,
                scopeValue: rule.scopeValue,
                currency: rule.currency,
                unitPrice: String(rule.unitPrice),
                effectiveFrom: rule.effectiveFrom,
                effectiveTo: rule.effectiveTo,
                fxMode: rule.fxMode,
              });
              setPanelOpen(true);
            }}
          >
            Edit
          </button>
          <button
            className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            onClick={() => {
              togglePriceRuleStatus(rule.id);
              setMessage(`Rule ${rule.id} set to ${rule.status === "Active" ? "Inactive" : "Active"}.`);
            }}
          >
            {rule.status === "Active" ? "Disable" : "Enable"}
          </button>
        </div>
      ),
    },
  ];

  const openCreate = () => {
    setEditingRuleId(null);
    setForm({
      productId: products[0]?.id ?? "",
      scopeType: "customer",
      scopeValue: customers[0]?.id ?? "",
      currency: "USD",
      unitPrice: "",
      effectiveFrom: today,
      effectiveTo: today,
      fxMode: "Fixed",
    });
    setPanelOpen(true);
  };

  const onSave = () => {
    const price = Number(form.unitPrice);
    if (!form.productId || !form.scopeValue || !price || Number.isNaN(price)) {
      setMessage("Rule requires product, scope value and valid unit price.");
      return;
    }

    if (editingRuleId) {
      updatePriceRule(editingRuleId, {
        productId: form.productId,
        scopeType: form.scopeType,
        scopeValue: form.scopeValue,
        currency: form.currency,
        unitPrice: price,
        effectiveFrom: form.effectiveFrom,
        effectiveTo: form.effectiveTo,
        fxMode: form.fxMode,
      });
      setMessage("Pricing rule updated.");
    } else {
      createPriceRule({
        productId: form.productId,
        scopeType: form.scopeType,
        scopeValue: form.scopeValue,
        currency: form.currency,
        unitPrice: price,
        effectiveFrom: form.effectiveFrom,
        effectiveTo: form.effectiveTo,
        fxMode: form.fxMode,
      });
      setMessage("Pricing rule created.");
    }
    setPanelOpen(false);
  };

  const iconButtonClass =
    "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50";
  const iconButtonActiveClass =
    "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white hover:bg-slate-800";

  return (
    <div className="space-y-4">
      <PageHeader
        title="Pricing Rules"
        subtitle="Manage customer, tier and currency pricing contracts used by quote and PI builders."
        primaryAction={
          <button
            className={iconButtonActiveClass}
            title="New Rule"
            aria-label="New Rule"
            onClick={openCreate}
          >
            <Plus className="h-4 w-4" />
          </button>
        }
        secondaryActions={
          <button
            className={showSearch ? iconButtonActiveClass : iconButtonClass}
            title={showSearch ? "Hide Search" : "Show Search"}
            aria-label={showSearch ? "Hide Search" : "Show Search"}
            onClick={() => setShowSearch((current) => !current)}
          >
            <Search className="h-4 w-4" />
          </button>
        }
      />

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}

      {showSearch ? (
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by product, scope target or currency"
          filters={[
            {
              id: "status",
              label: "Status",
              value: statusFilter,
              onChange: setStatusFilter,
              options: [
                { label: "All", value: "all" },
                { label: "Active", value: "Active" },
                { label: "Inactive", value: "Inactive" },
              ],
            },
            {
              id: "scope",
              label: "Rule Type",
              value: scopeFilter,
              onChange: setScopeFilter,
              options: [
                { label: "All", value: "all" },
                { label: "Customer Specific", value: "customer" },
                { label: "Tier Based", value: "tier" },
                { label: "Currency Specific", value: "currency" },
              ],
            },
          ]}
        />
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <DataTable columns={columns} rows={filteredRules} rowKey={(rule) => rule.id} />
        <PricePreviewWidget products={products} customers={customers} onResolve={resolvePrice} />
      </div>

      <SlidePanel
        open={panelOpen}
        title={editingRuleId ? "Edit Pricing Rule" : "Create Pricing Rule"}
        description="Rules are persisted locally and resolved with deterministic priority."
        onClose={() => setPanelOpen(false)}
      >
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Product</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.productId}
              onChange={(event) => setForm((prev) => ({ ...prev, productId: event.target.value }))}
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.sku} - {product.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Rule Type</span>
              <select
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.scopeType}
                onChange={(event) => {
                  const nextScope = event.target.value as PriceRule["scopeType"];
                  setForm((prev) => ({
                    ...prev,
                    scopeType: nextScope,
                    scopeValue:
                      nextScope === "customer"
                        ? customers[0]?.id ?? ""
                        : nextScope === "tier"
                          ? "Tier-1"
                          : prev.currency,
                  }));
                }}
              >
                <option value="customer">Customer Specific</option>
                <option value="tier">Tier Based</option>
                <option value="currency">Currency Specific</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Target</span>
              {form.scopeType === "customer" ? (
                <select
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={form.scopeValue}
                  onChange={(event) => setForm((prev) => ({ ...prev, scopeValue: event.target.value }))}
                >
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.code} - {customer.displayName}
                    </option>
                  ))}
                </select>
              ) : form.scopeType === "tier" ? (
                <select
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={form.scopeValue}
                  onChange={(event) => setForm((prev) => ({ ...prev, scopeValue: event.target.value }))}
                >
                  <option value="Tier-1">Tier-1</option>
                  <option value="Tier-2">Tier-2</option>
                  <option value="Tier-3">Tier-3</option>
                </select>
              ) : (
                <select
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={form.scopeValue}
                  onChange={(event) => setForm((prev) => ({ ...prev, scopeValue: event.target.value }))}
                >
                  <option value="USD">USD</option>
                  <option value="INR">INR</option>
                  <option value="EUR">EUR</option>
                </select>
              )}
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Currency</span>
              <select
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.currency}
                onChange={(event) => setForm((prev) => ({ ...prev, currency: event.target.value as PriceRule["currency"] }))}
              >
                <option value="USD">USD</option>
                <option value="INR">INR</option>
                <option value="EUR">EUR</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Unit Price</span>
              <input
                type="number"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.unitPrice}
                onChange={(event) => setForm((prev) => ({ ...prev, unitPrice: event.target.value }))}
              />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Effective From</span>
              <input
                type="date"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.effectiveFrom}
                onChange={(event) => setForm((prev) => ({ ...prev, effectiveFrom: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Effective To</span>
              <input
                type="date"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.effectiveTo}
                onChange={(event) => setForm((prev) => ({ ...prev, effectiveTo: event.target.value }))}
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">FX Mode</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.fxMode}
              onChange={(event) => setForm((prev) => ({ ...prev, fxMode: event.target.value as PriceRule["fxMode"] }))}
            >
              <option value="Fixed">Fixed</option>
              <option value="Spot">Spot</option>
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              onClick={() => setPanelOpen(false)}
            >
              Cancel
            </button>
            <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white" onClick={onSave}>
              Save Rule
            </button>
          </div>
        </div>
      </SlidePanel>
    </div>
  );
}

