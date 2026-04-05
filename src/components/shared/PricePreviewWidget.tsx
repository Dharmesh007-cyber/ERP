import { useState } from "react";

import type { Customer, PriceRule, Product } from "../../types/domain";

interface ResolveResult {
  unitPrice?: number;
  rule?: PriceRule;
  reason: string;
}

interface PricePreviewWidgetProps {
  products: Product[];
  customers: Customer[];
  onResolve: (input: {
    productId: string;
    customerId?: string;
    tier?: string;
    currency: PriceRule["currency"];
    onDate: string;
  }) => ResolveResult;
}

export function PricePreviewWidget({ products, customers, onResolve }: PricePreviewWidgetProps) {
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [customerId, setCustomerId] = useState("");
  const [tier, setTier] = useState("Tier-1");
  const [currency, setCurrency] = useState<PriceRule["currency"]>("USD");
  const [onDate, setOnDate] = useState(new Date().toISOString().slice(0, 10));
  const [result, setResult] = useState<ResolveResult | null>(null);

  return (
    <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Price Resolver Preview</h3>
      <div className="mt-3 space-y-3">
        <label className="block space-y-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Product</span>
          <select
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
          >
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.sku} - {product.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Customer (optional)</span>
          <select
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={customerId}
            onChange={(event) => setCustomerId(event.target.value)}
          >
            <option value="">None</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.code} - {customer.displayName}
              </option>
            ))}
          </select>
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tier</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={tier}
              onChange={(event) => setTier(event.target.value)}
            >
              <option value="Tier-1">Tier-1</option>
              <option value="Tier-2">Tier-2</option>
              <option value="Tier-3">Tier-3</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Currency</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={currency}
              onChange={(event) => setCurrency(event.target.value as PriceRule["currency"])}
            >
              <option value="USD">USD</option>
              <option value="INR">INR</option>
              <option value="EUR">EUR</option>
            </select>
          </label>
        </div>
        <label className="block space-y-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Effective Date</span>
          <input
            type="date"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={onDate}
            onChange={(event) => setOnDate(event.target.value)}
          />
        </label>
        <button
          className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white"
          onClick={() => setResult(onResolve({ productId, customerId: customerId || undefined, tier, currency, onDate }))}
        >
          Preview Resolved Price
        </button>
      </div>
      {result ? (
        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
          {result.unitPrice ? (
            <>
              <p className="font-semibold text-slate-900">
                Resolved Price: {currency} {result.unitPrice.toLocaleString()}
              </p>
              <p className="mt-1 text-slate-700">{result.reason}</p>
            </>
          ) : (
            <p className="text-rose-700">{result.reason}</p>
          )}
        </div>
      ) : null}
    </section>
  );
}


