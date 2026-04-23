import { useMemo, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { PageHeader } from "../components/shared/PageHeader";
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

export function PricingRuleBuilderPage() {
  const navigate = useNavigate();
  const customers = useCrmStore((state) => state.customers);
  const { products, createPriceRule } = useProductPricingStore((state) => ({
    products: state.products,
    createPriceRule: state.createPriceRule,
  }));

  const [form, setForm] = useState<RuleFormState>({
    productId: products[0]?.id ?? "",
    scopeType: "customer",
    scopeValue: customers[0]?.id ?? "",
    currency: "USD",
    unitPrice: "",
    effectiveFrom: today,
    effectiveTo: today,
    fxMode: "Fixed",
  });
  const [message, setMessage] = useState("");

  const customerById = useMemo(
    () => customers.reduce<Record<string, string>>((acc, c) => ({ ...acc, [c.id]: c.displayName }), {}),
    [customers],
  );

  const onSave = () => {
    const price = Number(form.unitPrice);
    if (!form.productId || !form.scopeValue || !price || Number.isNaN(price)) {
      setMessage("Rule requires product, target and a valid unit price.");
      return;
    }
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
    navigate("/products/pricing");
  };

  const targetOptions =
    form.scopeType === "customer"
      ? customers.map((c) => ({ value: c.id, label: customerById[c.id] ?? c.id }))
      : form.scopeType === "tier"
        ? [
            { value: "Tier A", label: "Tier A" },
            { value: "Tier B", label: "Tier B" },
            { value: "Tier C", label: "Tier C" },
          ]
        : [
            { value: "USD", label: "USD" },
            { value: "INR", label: "INR" },
            { value: "EUR", label: "EUR" },
          ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="New Pricing Rule"
        subtitle="Create customer/tier/currency pricing used by quote and PI builders."
        primaryAction={
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-3 text-sm font-medium text-white transition hover:bg-slate-800"
            onClick={onSave}
            title="Save rule"
            aria-label="Save rule"
          >
            <Check className="h-4 w-4" />
            Save
          </button>
        }
        secondaryActions={
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onClick={() => navigate(-1)}
            title="Back"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        }
      />

      {message ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{message}</div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-panel">
        <div className="grid gap-4 lg:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Product *</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.productId}
              onChange={(e) => setForm((prev) => ({ ...prev, productId: e.target.value }))}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Rule type *</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.scopeType}
              onChange={(e) => {
                const nextType = e.target.value as PriceRule["scopeType"];
                const nextTarget =
                  nextType === "customer" ? customers[0]?.id ?? "" : nextType === "tier" ? "Tier A" : "USD";
                setForm((prev) => ({ ...prev, scopeType: nextType, scopeValue: nextTarget }));
              }}
            >
              <option value="customer">Customer specific</option>
              <option value="tier">Tier based</option>
              <option value="currency">Currency specific</option>
            </select>
          </label>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Target *</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.scopeValue}
              onChange={(e) => setForm((prev) => ({ ...prev, scopeValue: e.target.value }))}
            >
              {targetOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Currency</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.currency}
              onChange={(e) => setForm((prev) => ({ ...prev, currency: e.target.value as PriceRule["currency"] }))}
            >
              <option value="USD">USD</option>
              <option value="INR">INR</option>
              <option value="EUR">EUR</option>
            </select>
          </label>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Unit price *</span>
            <input
              type="number"
              min={0}
              step="0.01"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.unitPrice}
              onChange={(e) => setForm((prev) => ({ ...prev, unitPrice: e.target.value }))}
              placeholder="e.g. 950"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">FX mode</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.fxMode}
              onChange={(e) => setForm((prev) => ({ ...prev, fxMode: e.target.value as PriceRule["fxMode"] }))}
            >
              <option value="Fixed">Fixed</option>
              <option value="Spot">Spot</option>
            </select>
          </label>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Effective from</span>
            <input
              type="date"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.effectiveFrom}
              onChange={(e) => setForm((prev) => ({ ...prev, effectiveFrom: e.target.value }))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Effective to</span>
            <input
              type="date"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.effectiveTo}
              onChange={(e) => setForm((prev) => ({ ...prev, effectiveTo: e.target.value }))}
            />
          </label>
        </div>
      </section>
    </div>
  );
}

