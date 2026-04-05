import { useMemo, useState } from "react";
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { EmptyState } from "../components/shared/EmptyState";
import { LineItemTable } from "../components/shared/LineItemTable";
import { PageHeader } from "../components/shared/PageHeader";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useProductPricingStore } from "../store/product-pricing-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import { useQuoteStore } from "../store/quote-store";
import type { QuoteLineItem } from "../types/domain";

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-sales-01";
}

const makeId = () => `pi-li-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

function cloneLineItems(items: QuoteLineItem[]): QuoteLineItem[] {
  return items.map((item) => ({ ...item, id: makeId() }));
}

export function PIBuilderPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedQuoteId = searchParams.get("quoteId") ?? "";

  const currentRole = useDemoStore((state) => state.currentRole);
  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const products = useProductPricingStore((state) => state.products);
  const quotes = useQuoteStore((state) => state.quotes);
  const { createPIFromQuote, submitPIForApproval, sendPI } = useProformaInvoiceStore((state) => ({
    createPIFromQuote: state.createPIFromQuote,
    submitPIForApproval: state.submitPIForApproval,
    sendPI: state.sendPI,
  }));

  const actorId = actorIdForRole(currentRole, users);
  const approvedQuotes = useMemo(
    () => quotes.filter((quote) => quote.status === "Approved" || quote.status === "Sent"),
    [quotes],
  );

  const initialQuoteId =
    approvedQuotes.find((quote) => quote.id === preselectedQuoteId)?.id ?? approvedQuotes[0]?.id ?? "";
  const [quoteId, setQuoteId] = useState(initialQuoteId);
  const selectedQuote = approvedQuotes.find((quote) => quote.id === quoteId);

  const [lineItems, setLineItems] = useState<QuoteLineItem[]>(selectedQuote ? cloneLineItems(selectedQuote.lineItems) : []);
  const [charges, setCharges] = useState({
    freight: 0,
    insurance: 0,
    taxes: selectedQuote?.totals.taxAmount ?? 0,
    other: 0,
  });
  const [packingInstructions, setPackingInstructions] = useState("Export-grade packing with moisture controls.");
  const [specialInstructions, setSpecialInstructions] = useState("Issue PI copy to customer and finance team.");
  const [message, setMessage] = useState("");

  const customer = selectedQuote
    ? customers.find((item) => item.id === selectedQuote.customerId)
    : undefined;

  const totalItemsAmount = lineItems.reduce((sum, item) => sum + item.amount, 0);
  const totalCharges = charges.freight + charges.insurance + charges.taxes + charges.other;
  const grandTotal = totalItemsAmount + totalCharges;
  const headerButtonClass =
    "inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";
  const headerPrimaryButtonClass =
    "inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-800";

  if (!approvedQuotes.length) {
    return (
      <EmptyState
        title="No approved quotes available"
        description="Approve at least one quote before creating a Proforma Invoice."
        cta={
          <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white" onClick={() => navigate("/quotes")}>
            Open Quotes
          </button>
        }
      />
    );
  }

  const createPI = (mode: "draft" | "submit" | "send") => {
    if (!selectedQuote) {
      setMessage("Select an approved quote first.");
      return;
    }
    const pi = createPIFromQuote({
      quote: selectedQuote,
      createdBy: actorId,
      packingInstructions,
      specialInstructions,
      charges,
      lineItems,
    });
    if (mode === "submit") {
      submitPIForApproval(pi.id, actorId);
    }
    if (mode === "send") {
      sendPI(pi.id, actorId, customer?.contactInfo.email ?? "customer@example.com", "PI sent from builder.");
    }
    navigate(`/proforma-invoices/${pi.id}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="New Proforma Invoice"
        subtitle="Build the PI from an approved quote, review charges, and route it into approval or dispatch."
        secondaryActions={
          <>
            <button className={headerButtonClass} onClick={() => navigate("/proforma-invoices")}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button className={headerButtonClass} onClick={() => createPI("draft")}>
              <FileText className="h-4 w-4" />
              Save Draft
            </button>
          </>
        }
        primaryAction={
          <button className={headerPrimaryButtonClass} onClick={() => createPI("submit")}>
            <ShieldCheck className="h-4 w-4" />
            Submit for Approval
          </button>
        }
      />

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">1. Source Quote</h2>
            <p className="mt-1 text-sm text-slate-600">Pick the approved quote, then carry forward its commercial context into the PI.</p>
          </div>
          {selectedQuote ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-right">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Selected Quote</p>
              <p className="mt-1 text-sm font-medium text-slate-900">{selectedQuote.quoteNo}</p>
            </div>
          ) : null}
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Approved Quote</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={quoteId}
              onChange={(event) => {
                const nextQuoteId = event.target.value;
                const nextQuote = approvedQuotes.find((quote) => quote.id === nextQuoteId);
                setQuoteId(nextQuoteId);
                if (!nextQuote) {
                  setLineItems([]);
                  return;
                }
                setLineItems(cloneLineItems(nextQuote.lineItems));
                setCharges({
                  freight: 0,
                  insurance: 0,
                  taxes: nextQuote.totals.taxAmount,
                  other: 0,
                });
                setPackingInstructions("Export-grade packing with moisture controls.");
                setSpecialInstructions("Issue PI copy to customer and finance team.");
              }}
            >
              {approvedQuotes.map((quote) => (
                <option key={quote.id} value={quote.id}>
                  {quote.quoteNo} | {quote.currency} | {quote.status}
                </option>
              ))}
            </select>
          </label>
          <SummaryPanel
            title="Quote Context"
            items={[
              { label: "Customer", value: customer?.displayName ?? "-" },
              { label: "Business Unit", value: selectedQuote?.businessUnit ?? "-" },
              { label: "Currency", value: selectedQuote?.currency ?? "-" },
              { label: "Validity", value: selectedQuote?.validityDate ?? "-" },
            ]}
          />
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="mb-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">2. Line Items</h2>
          <p className="mt-1 text-sm text-slate-600">Use the quote line items as the commercial base for this PI.</p>
        </div>
        <LineItemTable
          items={lineItems}
          products={products}
          currency={selectedQuote?.currency ?? "USD"}
          onChange={setLineItems}
          resolveUnitPrice={() => undefined}
        />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">3. Charges</h2>
          <p className="mt-1 text-sm text-slate-600">Add freight, insurance, tax, and any other commercial adjustments.</p>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Freight</span>
            <input
              type="number"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={charges.freight}
              onChange={(event) => setCharges((prev) => ({ ...prev, freight: Number(event.target.value) || 0 }))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Insurance</span>
            <input
              type="number"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={charges.insurance}
              onChange={(event) => setCharges((prev) => ({ ...prev, insurance: Number(event.target.value) || 0 }))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Taxes</span>
            <input
              type="number"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={charges.taxes}
              onChange={(event) => setCharges((prev) => ({ ...prev, taxes: Number(event.target.value) || 0 }))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Other</span>
            <input
              type="number"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={charges.other}
              onChange={(event) => setCharges((prev) => ({ ...prev, other: Number(event.target.value) || 0 }))}
            />
          </label>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">4. Instructions</h2>
          <p className="mt-1 text-sm text-slate-600">Capture packing and dispatch notes that should follow the PI downstream.</p>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Packing Instructions</span>
            <textarea
              rows={4}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={packingInstructions}
              onChange={(event) => setPackingInstructions(event.target.value)}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Special Instructions</span>
            <textarea
              rows={4}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={specialInstructions}
              onChange={(event) => setSpecialInstructions(event.target.value)}
            />
          </label>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">5. Review & Dispatch</h2>
            <p className="mt-1 text-sm text-slate-600">Check the final PI totals, then send directly only when approval is not required.</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            {lineItems.length} items
          </span>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">Line Items Total</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {selectedQuote?.currency} {totalItemsAmount.toLocaleString()}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">Charges Total</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {selectedQuote?.currency} {totalCharges.toLocaleString()}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">PI Grand Total</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {selectedQuote?.currency} {grandTotal.toLocaleString()}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap justify-between gap-2">
          <button
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
            onClick={() => setMessage("PI preview is a visual placeholder in this frontend demo.")}
          >
            Preview PI
          </button>
          <div className="flex flex-wrap gap-2">
            <button
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
              onClick={() => createPI("send")}
            >
              Send Directly
            </button>
            <p className="self-center text-sm text-slate-500">Primary create actions are available in the top-right header.</p>
          </div>
        </div>
      </section>
    </div>
  );
}




