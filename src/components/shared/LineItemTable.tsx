import type { Product, QuoteLineItem } from "../../types/domain";

interface LineItemTableProps {
  items: QuoteLineItem[];
  products: Product[];
  currency: "USD" | "INR" | "EUR";
  editable?: boolean;
  onChange?: (items: QuoteLineItem[]) => void;
  resolveUnitPrice?: (input: { productId: string; currency: "USD" | "INR" | "EUR" }) => number | undefined;
}

const makeId = () => `qli-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

export function LineItemTable({
  items,
  products,
  currency,
  editable = true,
  onChange,
  resolveUnitPrice,
}: LineItemTableProps) {
  const updateItems = (nextItems: QuoteLineItem[]) => {
    onChange?.(nextItems);
  };

  const updateRow = (rowId: string, patch: Partial<QuoteLineItem>) => {
    updateItems(
      items.map((row) =>
        row.id === rowId
          ? {
              ...row,
              ...patch,
              amount: (patch.quantity ?? row.quantity) * (patch.unitPrice ?? row.unitPrice),
            }
          : row,
      ),
    );
  };

  const addRow = () => {
    const firstProduct = products[0];
    if (!firstProduct) {
      return;
    }
    const resolvedPrice = resolveUnitPrice?.({ productId: firstProduct.id, currency }) ?? 0;
    updateItems([
      ...items,
      {
        id: makeId(),
        productId: firstProduct.id,
        productName: firstProduct.name,
        description: firstProduct.specSummary,
        quantity: 1,
        uom: firstProduct.uom,
        unitPrice: resolvedPrice,
        amount: resolvedPrice,
      },
    ]);
  };

  const removeRow = (rowId: string) => {
    updateItems(items.filter((row) => row.id !== rowId));
  };

  const onProductChange = (rowId: string, productId: string) => {
    const product = products.find((item) => item.id === productId);
    if (!product) {
      return;
    }
    const resolved = resolveUnitPrice?.({ productId, currency }) ?? 0;
    updateRow(rowId, {
      productId,
      productName: product.name,
      description: product.specSummary,
      uom: product.uom,
      unitPrice: resolved,
    });
  };

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-panel">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                Product
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                Description
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                Qty
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                UOM
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                Unit Price ({currency})
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                Amount ({currency})
              </th>
              {editable ? (
                <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Action
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((row) => (
              <tr key={row.id}>
                <td className="px-3 py-2 text-sm text-slate-800">
                  {editable ? (
                    <select
                      className="w-full rounded border border-slate-300 px-2 py-1 text-sm"
                      value={row.productId}
                      onChange={(event) => onProductChange(row.id, event.target.value)}
                    >
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.sku} - {product.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    row.productName
                  )}
                </td>
                <td className="px-3 py-2 text-sm text-slate-700">{row.description}</td>
                <td className="px-3 py-2 text-sm text-slate-800">
                  {editable ? (
                    <input
                      type="number"
                      min={0}
                      className="w-24 rounded border border-slate-300 px-2 py-1 text-sm"
                      value={row.quantity}
                      onChange={(event) => updateRow(row.id, { quantity: Number(event.target.value) || 0 })}
                    />
                  ) : (
                    row.quantity
                  )}
                </td>
                <td className="px-3 py-2 text-sm text-slate-800">{row.uom}</td>
                <td className="px-3 py-2 text-sm text-slate-800">
                  {editable ? (
                    <input
                      type="number"
                      min={0}
                      className="w-28 rounded border border-slate-300 px-2 py-1 text-sm"
                      value={row.unitPrice}
                      onChange={(event) => updateRow(row.id, { unitPrice: Number(event.target.value) || 0 })}
                    />
                  ) : (
                    row.unitPrice.toLocaleString()
                  )}
                </td>
                <td className="px-3 py-2 text-sm font-medium text-slate-900">{row.amount.toLocaleString()}</td>
                {editable ? (
                  <td className="px-3 py-2 text-sm">
                    <button
                      className="rounded border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      onClick={() => removeRow(row.id)}
                    >
                      Remove
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editable ? (
        <div className="border-t border-slate-200 p-3">
          <button
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onClick={addRow}
          >
            Add Line Item
          </button>
        </div>
      ) : null}
    </section>
  );
}
