import { shallow } from "zustand/shallow";
import { createWithEqualityFn } from "zustand/traditional";
import { persist } from "zustand/middleware";

import { seedQuoteActivities, seedQuotes } from "../data/fixtures/quotes";
import type { Quote, QuoteActivity, QuoteLineItem, QuoteStatus, QuoteTotals } from "../types/domain";

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
const nowString = () => new Date().toISOString().slice(0, 16).replace("T", " ");

const quoteStatusForVersion = (status: QuoteStatus): QuoteStatus => status;

function computeTotals(lineItems: QuoteLineItem[], discountPercent: number, taxPercent: number): QuoteTotals {
  const subTotal = lineItems.reduce((sum, item) => sum + item.amount, 0);
  const discountAmount = (subTotal * discountPercent) / 100;
  const taxable = subTotal - discountAmount;
  const taxAmount = (taxable * taxPercent) / 100;
  return {
    subTotal,
    discountPercent,
    discountAmount,
    taxPercent,
    taxAmount,
    grandTotal: taxable + taxAmount,
  };
}

function patchCurrentVersion(quote: Quote, patch: Partial<Quote["versions"][number]>): Quote["versions"] {
  return quote.versions.map((version) =>
    version.versionNo === quote.versionNo ? { ...version, ...patch } : version,
  );
}

function nextQuoteNo(quotes: Quote[]) {
  const currentMax = quotes.reduce((max, quote) => {
    const num = Number(quote.quoteNo.split("-").pop() ?? "0");
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 0);
  return `QT-2026-${String(currentMax + 1).padStart(3, "0")}`;
}

interface CreateQuoteInput {
  customerId: string;
  businessUnit: "RM" | "RB";
  currency: "USD" | "INR" | "EUR";
  fxMode: "Spot" | "Fixed";
  fxRate: number;
  validityDate: string;
  lineItems: QuoteLineItem[];
  discountPercent: number;
  taxPercent: number;
  createdBy: string;
  notes?: string;
}

interface UpdateQuoteDraftInput {
  customerId: string;
  businessUnit: "RM" | "RB";
  currency: "USD" | "INR" | "EUR";
  fxMode: "Spot" | "Fixed";
  fxRate: number;
  validityDate: string;
  lineItems: QuoteLineItem[];
  discountPercent: number;
  taxPercent: number;
  notes?: string;
}

interface QuoteStoreState {
  quotes: Quote[];
  quoteActivities: QuoteActivity[];
  createQuote: (input: CreateQuoteInput) => Quote;
  updateQuoteDraft: (quoteId: string, input: UpdateQuoteDraftInput, actorId: string) => Quote | undefined;
  submitQuoteForApproval: (quoteId: string, actorId: string) => void;
  approveQuote: (quoteId: string, actorId: string, role: "sales_head" | "finance_team") => void;
  rejectQuote: (quoteId: string, actorId: string, role: "sales_head" | "finance_team", note?: string) => void;
  sendQuoteToClient: (quoteId: string, actorId: string, note?: string) => void;
  reviseQuote: (quoteId: string, actorId: string) => Quote | undefined;
  duplicateQuote: (quoteId: string, actorId: string) => Quote | undefined;
}

export const useQuoteStore = createWithEqualityFn<QuoteStoreState>()(
  persist(
    (set, get) => ({
      quotes: seedQuotes,
      quoteActivities: seedQuoteActivities,
      createQuote: (input) => {
        const totals = computeTotals(input.lineItems, input.discountPercent, input.taxPercent);
        const quoteNo = nextQuoteNo(get().quotes);
        const createdAt = nowString();
        const quote: Quote = {
          id: makeId("quote"),
          quoteNo,
          customerId: input.customerId,
          businessUnit: input.businessUnit,
          currency: input.currency,
          fxMode: input.fxMode,
          fxRate: input.fxRate,
          validityDate: input.validityDate,
          status: "Draft",
          versionNo: 1,
          lineItems: input.lineItems,
          discountPercent: input.discountPercent,
          taxPercent: input.taxPercent,
          totals,
          approvalTrail: [
            {
              id: makeId("qa"),
              step: "Sales Head Approval",
              role: "sales_head",
              status: "Not Started",
            },
            {
              id: makeId("qa"),
              step: "Finance Approval",
              role: "finance_team",
              status: "Not Started",
            },
          ],
          versions: [
            {
              id: makeId("qv"),
              versionNo: 1,
              status: "Draft",
              createdAt,
              createdBy: input.createdBy,
              currency: input.currency,
              fxMode: input.fxMode,
              fxRate: input.fxRate,
              validityDate: input.validityDate,
              lineItems: input.lineItems,
              totals,
              notes: input.notes,
            },
          ],
          createdBy: input.createdBy,
          updatedAt: createdAt,
        };

        set((state) => ({
          quotes: [quote, ...state.quotes],
          quoteActivities: [
            {
              id: makeId("qact"),
              quoteId: quote.id,
              title: "Quote draft created",
              description: `${quote.quoteNo} created as Draft.`,
              timestamp: createdAt,
              actorId: input.createdBy,
            },
            ...state.quoteActivities,
          ],
        }));
        return quote;
      },
      updateQuoteDraft: (quoteId, input, actorId) => {
        const totals = computeTotals(input.lineItems, input.discountPercent, input.taxPercent);
        const updatedAt = nowString();
        let updatedQuote: Quote | undefined;

        set((state) => ({
          quotes: state.quotes.map((quote) => {
            if (quote.id !== quoteId) {
              return quote;
            }

            const currentVersion = quote.versions.find((version) => version.versionNo === quote.versionNo);
            const next: Quote = {
              ...quote,
              customerId: input.customerId,
              businessUnit: input.businessUnit,
              currency: input.currency,
              fxMode: input.fxMode,
              fxRate: input.fxRate,
              validityDate: input.validityDate,
              lineItems: input.lineItems,
              discountPercent: input.discountPercent,
              taxPercent: input.taxPercent,
              totals,
              updatedAt,
              versions: quote.versions.map((version) =>
                version.versionNo === quote.versionNo
                  ? {
                      ...version,
                      currency: input.currency,
                      fxMode: input.fxMode,
                      fxRate: input.fxRate,
                      validityDate: input.validityDate,
                      lineItems: input.lineItems,
                      totals,
                      notes: input.notes,
                      createdBy: actorId,
                      status: currentVersion?.status ?? version.status,
                    }
                  : version,
              ),
            };

            updatedQuote = next;
            return next;
          }),
          quoteActivities: updatedQuote
            ? [
                {
                  id: makeId("qact"),
                  quoteId,
                  title: "Quote draft updated",
                  description: "Current draft version updated from quote builder.",
                  timestamp: updatedAt,
                  actorId,
                },
                ...state.quoteActivities,
              ]
            : state.quoteActivities,
        }));

        return updatedQuote;
      },
      submitQuoteForApproval: (quoteId, actorId) => {
        set((state) => ({
          quotes: state.quotes.map((quote) => {
            if (quote.id !== quoteId) {
              return quote;
            }
            return {
              ...quote,
              status: "Pending Sales Head",
              approvalTrail: quote.approvalTrail.map((step) =>
                step.role === "sales_head"
                  ? { ...step, status: "Pending" }
                  : { ...step, status: "Not Started", actorId: undefined, actedAt: undefined, note: undefined },
              ),
              versions: patchCurrentVersion(quote, { status: "Pending Sales Head" }),
              updatedAt: nowString(),
            };
          }),
          quoteActivities: [
            {
              id: makeId("qact"),
              quoteId,
              title: "Submitted for approval",
              description: "Quote moved to Pending Sales Head.",
              timestamp: nowString(),
              actorId,
            },
            ...state.quoteActivities,
          ],
        }));
      },
      approveQuote: (quoteId, actorId, role) => {
        set((state) => ({
          quotes: state.quotes.map((quote) => {
            if (quote.id !== quoteId) {
              return quote;
            }

            if (role === "sales_head" && quote.status === "Pending Sales Head") {
              return {
                ...quote,
                status: "Pending Finance",
                approvalTrail: quote.approvalTrail.map((step) => {
                  if (step.role === "sales_head") {
                    return { ...step, status: "Approved", actorId, actedAt: nowString() };
                  }
                  if (step.role === "finance_team") {
                    return { ...step, status: "Pending" };
                  }
                  return step;
                }),
                versions: patchCurrentVersion(quote, { status: "Pending Finance" }),
                updatedAt: nowString(),
              };
            }

            if (role === "finance_team" && quote.status === "Pending Finance") {
              return {
                ...quote,
                status: "Approved",
                approvalTrail: quote.approvalTrail.map((step) =>
                  step.role === "finance_team"
                    ? { ...step, status: "Approved", actorId, actedAt: nowString() }
                    : step,
                ),
                versions: patchCurrentVersion(quote, { status: "Approved" }),
                updatedAt: nowString(),
              };
            }

            return quote;
          }),
          quoteActivities: [
            {
              id: makeId("qact"),
              quoteId,
              title: "Approval recorded",
              description:
                role === "sales_head"
                  ? "Sales Head approved quote. Sent to Finance."
                  : "Finance approved quote. Status set to Approved.",
              timestamp: nowString(),
              actorId,
            },
            ...state.quoteActivities,
          ],
        }));
      },
      rejectQuote: (quoteId, actorId, role, note) => {
        set((state) => ({
          quotes: state.quotes.map((quote) => {
            if (quote.id !== quoteId) {
              return quote;
            }
            return {
              ...quote,
              status: "Rejected",
              approvalTrail: quote.approvalTrail.map((step) =>
                step.role === role
                  ? { ...step, status: "Rejected", actorId, actedAt: nowString(), note }
                  : step,
              ),
              versions: patchCurrentVersion(quote, { status: "Rejected" }),
              updatedAt: nowString(),
            };
          }),
          quoteActivities: [
            {
              id: makeId("qact"),
              quoteId,
              title: "Quote rejected",
              description: note ? `Rejected with note: ${note}` : "Quote rejected during approval.",
              timestamp: nowString(),
              actorId,
            },
            ...state.quoteActivities,
          ],
        }));
      },
      sendQuoteToClient: (quoteId, actorId, note) => {
        set((state) => ({
          quotes: state.quotes.map((quote) => {
            if (quote.id !== quoteId) {
              return quote;
            }
            return {
              ...quote,
              status: "Sent",
              sentAt: nowString(),
              versions: patchCurrentVersion(quote, { status: "Sent" }),
              updatedAt: nowString(),
            };
          }),
          quoteActivities: [
            {
              id: makeId("qact"),
              quoteId,
              title: "Quote sent to client",
              description: note ?? "Quote shared with customer via mock email flow.",
              timestamp: nowString(),
              actorId,
            },
            ...state.quoteActivities,
          ],
        }));
      },
      reviseQuote: (quoteId, actorId) => {
        let revised: Quote | undefined;
        set((state) => ({
          quotes: state.quotes.map((quote) => {
            if (quote.id !== quoteId) {
              return quote;
            }
            const newVersionNo = quote.versionNo + 1;
            const version = {
              id: makeId("qv"),
              versionNo: newVersionNo,
              status: quoteStatusForVersion("Draft"),
              createdAt: nowString(),
              createdBy: actorId,
              currency: quote.currency,
              fxMode: quote.fxMode,
              fxRate: quote.fxRate,
              validityDate: quote.validityDate,
              lineItems: quote.lineItems,
              totals: quote.totals,
              notes: "Revision created from previous version.",
            };
            const next: Quote = {
              ...quote,
              status: "Revised",
              versionNo: newVersionNo,
              approvalTrail: quote.approvalTrail.map((step) => ({
                ...step,
                status: "Not Started",
                actorId: undefined,
                actedAt: undefined,
                note: undefined,
              })),
              versions: [...quote.versions, version],
              updatedAt: nowString(),
            };
            revised = next;
            return next;
          }),
          quoteActivities: [
            {
              id: makeId("qact"),
              quoteId,
              title: "New revision created",
              description: "Quote marked as Revised and new draft version generated.",
              timestamp: nowString(),
              actorId,
            },
            ...state.quoteActivities,
          ],
        }));
        return revised;
      },
      duplicateQuote: (quoteId, actorId) => {
        const source = get().quotes.find((quote) => quote.id === quoteId);
        if (!source) {
          return undefined;
        }

        const quoteNo = nextQuoteNo(get().quotes);
        const createdAt = nowString();
        const duplicated: Quote = {
          ...source,
          id: makeId("quote"),
          quoteNo,
          status: "Draft",
          versionNo: 1,
          approvalTrail: [
            {
              id: makeId("qa"),
              step: "Sales Head Approval",
              role: "sales_head",
              status: "Not Started",
            },
            {
              id: makeId("qa"),
              step: "Finance Approval",
              role: "finance_team",
              status: "Not Started",
            },
          ],
          versions: [
            {
              id: makeId("qv"),
              versionNo: 1,
              status: "Draft",
              createdAt,
              createdBy: actorId,
              currency: source.currency,
              fxMode: source.fxMode,
              fxRate: source.fxRate,
              validityDate: source.validityDate,
              lineItems: source.lineItems,
              totals: source.totals,
              notes: `Duplicated from ${source.quoteNo}.`,
            },
          ],
          sentAt: undefined,
          createdBy: actorId,
          updatedAt: createdAt,
        };

        set((state) => ({
          quotes: [duplicated, ...state.quotes],
          quoteActivities: [
            {
              id: makeId("qact"),
              quoteId: duplicated.id,
              title: "Quote duplicated",
              description: `Created from ${source.quoteNo}.`,
              timestamp: createdAt,
              actorId,
            },
            ...state.quoteActivities,
          ],
        }));

        return duplicated;
      },
    }),
    {
      name: "erp-demo-quote-store",
    },
  ),
  shallow,
);

export const quoteMath = {
  computeTotals,
};


