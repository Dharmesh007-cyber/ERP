import { useMemo, useState } from "react";
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { LineItemTable } from "../components/shared/LineItemTable";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { roleMeta } from "../config/roles";
import { useAdminStore } from "../store/admin-store";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useProductPricingStore } from "../store/product-pricing-store";
import { quoteMath, useQuoteStore } from "../store/quote-store";
import type { Product, QuoteLineItem } from "../types/domain";

const today = new Date().toISOString().slice(0, 10);

const makeRowId = () => `qli-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-sales-01";
}

function createStarterLineItem(products: Product[]): QuoteLineItem[] {
  const first = products[0];
  if (!first) {
    return [];
  }
  return [
    {
      id: makeRowId(),
      productId: first.id,
      productName: first.name,
      description: first.specSummary,
      quantity: 1,
      uom: first.uom,
      unitPrice: 0,
      amount: 0,
    },
  ];
}

export function QuoteBuilderPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentRole = useDemoStore((state) => state.currentRole);

  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const { products, resolvePrice } = useProductPricingStore((state) => ({
    products: state.products.filter((product) => product.active),
    resolvePrice: state.resolvePrice,
  }));
  const { quotes, createQuote, submitQuoteForApproval, updateQuoteDraft } = useQuoteStore((state) => ({
    quotes: state.quotes,
    createQuote: state.createQuote,
    submitQuoteForApproval: state.submitQuoteForApproval,
    updateQuoteDraft: state.updateQuoteDraft,
  }));
  const quoteRule = useAdminStore((state) =>
    state.approvalRules.find((rule) => rule.appliesTo === "Quotations" && rule.status === "Active"),
  );

  const actorId = actorIdForRole(currentRole, users);
  const defaultCustomerId = customers[0]?.id ?? "";
  const editingQuoteId = searchParams.get("quoteId") ?? "";
  const editingQuote = quotes.find((quote) => quote.id === editingQuoteId);
  const isEditingDraft = Boolean(
    editingQuote &&
      (editingQuote.status === "Draft" || editingQuote.status === "Revised" || editingQuote.status === "Rejected"),
  );
  const editableQuote = isEditingDraft ? editingQuote : undefined;
  const editingVersion = editableQuote?.versions.find((version) => version.versionNo === editableQuote.versionNo);

  const [customerId, setCustomerId] = useState(() => editableQuote?.customerId ?? defaultCustomerId);
  const [businessUnit, setBusinessUnit] = useState<"RM" | "RB">(() => editableQuote?.businessUnit ?? "RM");
  const [currency, setCurrency] = useState<"USD" | "INR" | "EUR">(() => editableQuote?.currency ?? "USD");
  const [fxMode, setFxMode] = useState<"Spot" | "Fixed">(() => editableQuote?.fxMode ?? "Fixed");
  const [fxRate, setFxRate] = useState(() => editableQuote?.fxRate ?? 1);
  const [validityDate, setValidityDate] = useState(() => editableQuote?.validityDate ?? today);
  const [discountPercent, setDiscountPercent] = useState(() => editableQuote?.discountPercent ?? 0);
  const [taxPercent, setTaxPercent] = useState(() => editableQuote?.taxPercent ?? 18);
  const [notes, setNotes] = useState(() => editingVersion?.notes ?? "");
  const [lineItems, setLineItems] = useState<QuoteLineItem[]>(() => editableQuote?.lineItems ?? createStarterLineItem(products));
  const [message, setMessage] = useState("");

  const selectedCustomer = customers.find((customer) => customer.id === customerId);

  const isRm = businessUnit === "RM";
  const isRbFxMode = businessUnit === "RB" && currency !== "INR";

  const totals = useMemo(
    () => quoteMath.computeTotals(lineItems, discountPercent, taxPercent),
    [discountPercent, lineItems, taxPercent],
  );

  const resolveUnitPrice = (input: { productId: string; currency: "USD" | "INR" | "EUR" }) => {
    const resolved = resolvePrice({
      productId: input.productId,
      customerId: customerId || undefined,
      tier: "Tier-1",
      currency: input.currency,
      onDate: today,
    });
    return resolved.unitPrice;
  };

  const onBusinessUnitChange = (nextUnit: "RM" | "RB") => {
    setBusinessUnit(nextUnit);
    if (nextUnit === "RM") {
      setCurrency("USD");
      setFxMode("Fixed");
      setFxRate(1);
    } else {
      setCurrency("INR");
      setFxMode("Spot");
      setFxRate(1);
    }
  };

  const repriceItems = () => {
    setLineItems((prev) =>
      prev.map((row) => {
        const resolved = resolveUnitPrice({ productId: row.productId, currency }) ?? row.unitPrice;
        return { ...row, unitPrice: resolved, amount: resolved * row.quantity };
      }),
    );
    setMessage("Line items repriced from active rules.");
  };

  const createAndRoute = (submitNow: boolean) => {
    if (!customerId || !lineItems.length) {
      setMessage("Customer and at least one line item are required.");
      return;
    }

    const draftPayload = {
      customerId,
      businessUnit,
      currency,
      fxMode,
      fxRate,
      validityDate,
      lineItems,
      discountPercent,
      taxPercent,
      notes,
    };

    const quote = isEditingDraft && editingQuote
      ? updateQuoteDraft(editingQuote.id, draftPayload, actorId)
      : createQuote({
          ...draftPayload,
          createdBy: actorId,
        });

    if (!quote) {
      setMessage("Quote draft could not be saved.");
      return;
    }

    if (submitNow) {
      submitQuoteForApproval(quote.id, actorId);
    }

    navigate(`/quotes/${quote.id}`);
  };

  const headerButtonClass =
    "inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";
  const headerPrimaryButtonClass =
    "inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-800";

  return (
    <div className="space-y-4">
      <PageHeader
        title={isEditingDraft && editingQuote ? `Revise ${editingQuote.quoteNo}` : "New Quote"}
        subtitle={
          isEditingDraft && editingQuote
            ? `Editing version ${editingQuote.versionNo}. Update the draft, then submit when the revision is ready.`
            : "Build a commercial draft, review totals, and submit only when the quote is ready."
        }
        chips={
          <div className="flex gap-2">
            <StatusBadge status={businessUnit} />
            <StatusBadge status={currency} />
          </div>
        }
        secondaryActions={
          <>
            <button
              className={headerButtonClass}
              onClick={() => navigate(isEditingDraft && editingQuote ? `/quotes/${editingQuote.id}` : "/quotes")}
            >
              <ArrowLeft className="h-4 w-4" />
              {isEditingDraft && editingQuote ? "Back to Quote" : "Back"}
            </button>
            <button className={headerButtonClass} onClick={() => createAndRoute(false)}>
              <FileText className="h-4 w-4" />
              {isEditingDraft ? "Update Draft" : "Save Draft"}
            </button>
          </>
        }
        primaryAction={
          <button className={headerPrimaryButtonClass} onClick={() => createAndRoute(true)}>
            <ShieldCheck className="h-4 w-4" />
            {isEditingDraft ? "Submit Revision" : "Submit for Approval"}
          </button>
        }
      />

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-slate-900">Approval Path</p>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600">
                {quoteRule ? quoteRule.approvers.length : 2} steps
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {quoteRule?.helperText ?? "Default quote approval flow applies for this demo."}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Approvers: {quoteRule ? quoteRule.approvers.map((role) => roleMeta[role].label).join(", ") : "Sales Head, Finance Team"}
            </p>
          </div>
          <button
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            onClick={() => navigate("/admin")}
          >
            Open Admin Rules
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">1. Context</h2>
            <p className="mt-1 text-sm text-slate-600">Set the customer, business unit, commercial currency, and validity window.</p>
          </div>
          {selectedCustomer ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-right">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Selected Customer</p>
              <p className="mt-1 text-sm font-medium text-slate-900">{selectedCustomer.displayName}</p>
            </div>
          ) : null}
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Customer</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
            >
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.code} - {customer.displayName}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Business Unit</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={businessUnit}
              onChange={(event) => onBusinessUnitChange(event.target.value as "RM" | "RB")}
            >
              <option value="RM">RM</option>
              <option value="RB">RB</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Currency</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              disabled={isRm}
              value={currency}
              onChange={(event) => setCurrency(event.target.value as "USD" | "INR" | "EUR")}
            >
              <option value="USD">USD</option>
              <option value="INR">INR</option>
              <option value="EUR">EUR</option>
            </select>
            {isRm ? <p className="text-xs text-slate-500">RM locks commercial currency to USD.</p> : null}
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Validity Date</span>
            <input
              type="date"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={validityDate}
              onChange={(event) => setValidityDate(event.target.value)}
            />
          </label>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">2. Line Items</h2>
            <p className="mt-1 text-sm text-slate-600">Price from active rules, then adjust only where the quote needs commercial exceptions.</p>
          </div>
          <button
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onClick={repriceItems}
          >
            Reprice Items
          </button>
        </div>
        <LineItemTable
          items={lineItems}
          products={products}
          currency={currency}
          onChange={setLineItems}
          resolveUnitPrice={resolveUnitPrice}
        />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">3. Commercial Controls</h2>
          <p className="mt-1 text-sm text-slate-600">Finalize FX behavior, discounting, taxes, and any commercial notes before review.</p>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">FX Mode</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={fxMode}
              onChange={(event) => setFxMode(event.target.value as "Spot" | "Fixed")}
            >
              <option value="Fixed">Fixed</option>
              <option value="Spot">Spot</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">FX Rate</span>
            <input
              type="number"
              min={0}
              step="0.01"
              disabled={!isRbFxMode}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={fxRate}
              onChange={(event) => setFxRate(Number(event.target.value) || 1)}
            />
            {!isRbFxMode ? <p className="text-xs text-slate-500">FX block shown only for RB with non-INR currency.</p> : null}
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Discount %</span>
            <input
              type="number"
              min={0}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={discountPercent}
              onChange={(event) => setDiscountPercent(Number(event.target.value) || 0)}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Tax %</span>
            <input
              type="number"
              min={0}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={taxPercent}
              onChange={(event) => setTaxPercent(Number(event.target.value) || 0)}
            />
          </label>
        </div>
        <label className="mt-3 block space-y-1">
          <span className="text-sm font-medium text-slate-700">Notes</span>
          <textarea
            rows={3}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </label>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">4. Review & Submit</h2>
            <p className="mt-1 text-sm text-slate-600">Check the commercial totals and generate a draft or submit the quote into approvals.</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            {lineItems.length} items
          </span>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">Sub Total</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {currency} {totals.subTotal.toLocaleString()}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">Discount</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {currency} {totals.discountAmount.toLocaleString()} ({discountPercent}%)
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">Tax</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {currency} {totals.taxAmount.toLocaleString()} ({taxPercent}%)
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">Grand Total</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {currency} {totals.grandTotal.toLocaleString()}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap justify-between gap-2">
          <button
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
            onClick={() => setMessage("PDF preview is a placeholder in this frontend demo.")}
          >
            Preview PDF
          </button>
          <p className="text-sm text-slate-500">Primary create actions are available in the top-right header.</p>
        </div>
      </section>
    </div>
  );
}



