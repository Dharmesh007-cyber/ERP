import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { PageHeader } from "../components/shared/PageHeader";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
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

export function ProductCatalogPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(emptyForm);
  const [message, setMessage] = useState("");

  const { products, createProduct, updateProduct, toggleProductActive, duplicateProduct } = useProductPricingStore(
    (state) => ({
      products: state.products,
      createProduct: state.createProduct,
      updateProduct: state.updateProduct,
      toggleProductActive: state.toggleProductActive,
      duplicateProduct: state.duplicateProduct,
    }),
  );

  const filteredProducts = useMemo(
    () =>
      products.filter((product) => {
        const term = search.toLowerCase();
        const matchesSearch =
          !term ||
          product.name.toLowerCase().includes(term) ||
          product.sku.toLowerCase().includes(term) ||
          product.specSummary.toLowerCase().includes(term);
        const matchesActive =
          activeFilter === "all" || (activeFilter === "active" ? product.active : !product.active);
        const matchesCategory = categoryFilter === "all" || product.category === categoryFilter;
        return matchesSearch && matchesActive && matchesCategory;
      }),
    [activeFilter, categoryFilter, products, search],
  );

  const kpis = useMemo(
    () => [
      {
        id: "p-kpi-1",
        label: "Total Products",
        value: String(products.length),
        delta: "+1 this month",
        trend: "up" as const,
      },
      {
        id: "p-kpi-2",
        label: "Active Products",
        value: String(products.filter((product) => product.active).length),
        delta: "Stable",
        trend: "flat" as const,
      },
      {
        id: "p-kpi-3",
        label: "Categories",
        value: String(new Set(products.map((product) => product.category)).size),
        delta: "+0",
        trend: "flat" as const,
      },
      {
        id: "p-kpi-4",
        label: "Inactive Products",
        value: String(products.filter((product) => !product.active).length),
        delta: "-1",
        trend: "down" as const,
      },
    ],
    [products],
  );

  const columns: DataColumn<Product>[] = [
    { key: "sku", header: "SKU", render: (product) => product.sku },
    { key: "name", header: "Product", render: (product) => product.name },
    { key: "category", header: "Category", render: (product) => product.category },
    { key: "uom", header: "UOM", render: (product) => product.uom },
    { key: "currency", header: "Base Currency", render: (product) => product.baseCurrency },
    { key: "status", header: "Status", render: (product) => <StatusBadge status={product.active ? "Active" : "Inactive"} /> },
    {
      key: "actions",
      header: "Actions",
      render: (product) => (
        <div className="flex gap-2">
          <button
            className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            onClick={() => {
              setEditingProductId(product.id);
              setForm({
                sku: product.sku,
                name: product.name,
                category: product.category,
                specSummary: product.specSummary,
                uom: product.uom,
                baseCurrency: product.baseCurrency,
              });
              setPanelOpen(true);
            }}
          >
            Edit
          </button>
          <button
            className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            onClick={() => {
              toggleProductActive(product.id);
              setMessage(`${product.name} is now ${product.active ? "Inactive" : "Active"}.`);
            }}
          >
            {product.active ? "Deactivate" : "Activate"}
          </button>
          <button
            className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            onClick={() => {
              const duplicated = duplicateProduct(product.id);
              if (duplicated) {
                setMessage(`Duplicated ${product.name} as ${duplicated.sku}.`);
              }
            }}
          >
            Duplicate
          </button>
        </div>
      ),
    },
  ];

  const openCreatePanel = () => {
    navigate("/products/catalog/new");
  };

  const onSave = () => {
    if (!form.sku.trim() || !form.name.trim() || !form.category.trim()) {
      setMessage("SKU, product name and category are required.");
      return;
    }

    if (editingProductId) {
      updateProduct(editingProductId, {
        sku: form.sku.trim(),
        name: form.name.trim(),
        category: form.category.trim(),
        specSummary: form.specSummary.trim(),
        uom: form.uom.trim(),
        baseCurrency: form.baseCurrency,
      });
      setMessage("Product updated.");
    } else {
      createProduct({
        sku: form.sku.trim(),
        name: form.name.trim(),
        category: form.category.trim(),
        specSummary: form.specSummary.trim(),
        uom: form.uom.trim(),
        baseCurrency: form.baseCurrency,
      });
      setMessage("Product created.");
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
        title="Product Catalog"
        subtitle="Maintain SKU master records used across quote and PI workflows."
        primaryAction={
          <button
            className={iconButtonActiveClass}
            title="Add Product"
            aria-label="Add Product"
            onClick={openCreatePanel}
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

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {kpis.map((metric) => (
          <KpiCard key={metric.id} metric={metric} />
        ))}
      </section>

      {showSearch ? (
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by SKU, name or spec summary"
          filters={[
            {
              id: "active",
              label: "Status",
              value: activeFilter,
              onChange: setActiveFilter,
              options: [
                { label: "All", value: "all" },
                { label: "Active", value: "active" },
                { label: "Inactive", value: "inactive" },
              ],
            },
            {
              id: "category",
              label: "Category",
              value: categoryFilter,
              onChange: setCategoryFilter,
              options: [
                { label: "All Categories", value: "all" },
                ...Array.from(new Set(products.map((product) => product.category))).map((category) => ({
                  label: category,
                  value: category,
                })),
              ],
            },
          ]}
        />
      ) : null}

      <DataTable columns={columns} rows={filteredProducts} rowKey={(product) => product.id} />

      <SlidePanel
        open={panelOpen}
        title={editingProductId ? "Edit Product" : "Create Product"}
        description="Catalog changes persist locally and will be reused by upcoming quote/PI stages."
        mode="fullscreen"
        onClose={() => setPanelOpen(false)}
      >
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">SKU</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.sku}
                onChange={(event) => setForm((prev) => ({ ...prev, sku: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Category</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.category}
                onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Product Name</span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Spec Summary</span>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.specSummary}
              onChange={(event) => setForm((prev) => ({ ...prev, specSummary: event.target.value }))}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">UOM</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.uom}
                onChange={(event) => setForm((prev) => ({ ...prev, uom: event.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Base Currency</span>
              <select
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.baseCurrency}
                onChange={(event) => setForm((prev) => ({ ...prev, baseCurrency: event.target.value as Product["baseCurrency"] }))}
              >
                <option value="USD">USD</option>
                <option value="INR">INR</option>
                <option value="EUR">EUR</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              onClick={() => setPanelOpen(false)}
            >
              Cancel
            </button>
            <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white" onClick={onSave}>
              Save Product
            </button>
          </div>
        </div>
      </SlidePanel>
    </div>
  );
}

