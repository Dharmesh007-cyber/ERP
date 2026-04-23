import { useMemo, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { DemoAttachments, DemoAuditStamp, DemoCompletionMeter, DemoFormHint, DemoFormSection } from "../components/shared/DemoFormKit";
import { PageHeader } from "../components/shared/PageHeader";
import { useProductPricingStore } from "../store/product-pricing-store";
import type { Product } from "../types/domain";

interface ProductFormState {
  sku: string;
  name: string;
  category: string;
  specSummary: string;
  uom: string;
  baseCurrency: Product["baseCurrency"];
}

const emptyForm: ProductFormState = {
  sku: "",
  name: "",
  category: "",
  specSummary: "",
  uom: "MT",
  baseCurrency: "USD",
};

export function ProductBuilderPage() {
  const navigate = useNavigate();
  const { createProduct, products } = useProductPricingStore((state) => ({
    products: state.products,
    createProduct: state.createProduct,
  }));

  const [form, setForm] = useState<ProductFormState>(emptyForm);
  const [message, setMessage] = useState("");

  const categorySuggestions = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))).filter(Boolean).slice(0, 12),
    [products],
  );

  const onSave = () => {
    if (!form.sku.trim() || !form.name.trim() || !form.category.trim()) {
      setMessage("SKU, product name and category are required.");
      return;
    }

    createProduct({
      sku: form.sku.trim(),
      name: form.name.trim(),
      category: form.category.trim(),
      specSummary: form.specSummary.trim(),
      uom: form.uom.trim(),
      baseCurrency: form.baseCurrency,
    });

    navigate("/products/catalog");
  };

  const completion = useMemo(() => {
    const checks = [form.sku.trim(), form.name.trim(), form.category.trim(), form.specSummary.trim(), form.uom.trim()].filter(
      (v) => v.length > 0,
    ).length;
    return { completed: checks, total: 5 };
  }, [form.category, form.name, form.specSummary, form.sku, form.uom]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="New Product"
        subtitle="Create a SKU master record used across quotes, proforma invoices, and pricing rules."
        primaryAction={
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-3 text-sm font-medium text-white transition hover:bg-slate-800"
            onClick={onSave}
            title="Save product"
            aria-label="Save product"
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

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <DemoFormSection title="Core details" description="These fields drive SKU search, line items, and pricing rules.">
            <DemoFormHint>Required fields are marked with * (no backend; saved locally).</DemoFormHint>
            <div className="mt-3 grid gap-4 lg:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">SKU *</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={form.sku}
                  onChange={(e) => setForm((prev) => ({ ...prev, sku: e.target.value }))}
                  placeholder="e.g. SODA-FELD-325"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">Category *</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  placeholder="e.g. Minerals"
                  list="product-category-suggestions"
                />
                <datalist id="product-category-suggestions">
                  {categorySuggestions.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </label>
              <label className="block space-y-1 lg:col-span-2">
                <span className="text-sm font-medium text-slate-700">Product Name *</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Soda Feldspar 325 Mesh"
                />
              </label>
            </div>
          </DemoFormSection>

          <DemoFormSection title="Specification & defaults" description="Improves quotation clarity and reduces manual edits." tone="recommended">
            <div className="grid gap-4 lg:grid-cols-2">
              <label className="block space-y-1 lg:col-span-2">
                <span className="text-sm font-medium text-slate-700">Specification summary</span>
                <textarea
                  rows={4}
                  className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={form.specSummary}
                  onChange={(e) => setForm((prev) => ({ ...prev, specSummary: e.target.value }))}
                  placeholder="Chemical composition, mesh, moisture %, packing, key notes…"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">UOM</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={form.uom}
                  onChange={(e) => setForm((prev) => ({ ...prev, uom: e.target.value }))}
                  placeholder="MT"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">Base currency</span>
                <select
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={form.baseCurrency}
                  onChange={(e) => setForm((prev) => ({ ...prev, baseCurrency: e.target.value as Product["baseCurrency"] }))}
                >
                  <option value="USD">USD</option>
                  <option value="INR">INR</option>
                  <option value="EUR">EUR</option>
                </select>
              </label>
            </div>
          </DemoFormSection>
        </div>

        <div className="space-y-4">
          <DemoCompletionMeter completed={completion.completed} total={completion.total} helper="Demo completeness indicator" />
          <DemoAttachments items={[]} />
          <DemoAuditStamp createdBy="Demo user" createdAt="—" updatedAt="—" status="Draft" />
        </div>
      </div>
    </div>
  );
}

