import { shallow } from "zustand/shallow";
import { createWithEqualityFn } from "zustand/traditional";
import { persist } from "zustand/middleware";

import { seedPIActivities, seedProformaInvoices } from "../data/fixtures/proforma-invoices";
import type { PIActivity, PICommercialTerms, ProformaInvoice, Quote, QuoteLineItem } from "../types/domain";

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
const nowString = () => new Date().toISOString().slice(0, 16).replace("T", " ");

function nextPINo(invoices: ProformaInvoice[]) {
  const currentMax = invoices.reduce((max, invoice) => {
    const num = Number(invoice.piNo.split("-").pop() ?? "0");
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 0);
  return `PI-2026-${String(currentMax + 1).padStart(3, "0")}`;
}

interface CreatePIFromQuoteInput {
  quote: Quote;
  createdBy: string;
  lineItems: QuoteLineItem[];
  charges: ProformaInvoice["charges"];
  packingInstructions: string;
  specialInstructions: string;
  commercialTerms?: PICommercialTerms;
}

interface ProformaInvoiceStoreState {
  proformaInvoices: ProformaInvoice[];
  piActivities: PIActivity[];
  createPIFromQuote: (input: CreatePIFromQuoteInput) => ProformaInvoice;
  submitPIForApproval: (piId: string, actorId: string) => void;
  approvePI: (piId: string, actorId: string) => void;
  rejectPI: (piId: string, actorId: string, note?: string) => void;
  sendPI: (piId: string, actorId: string, recipient: string, note?: string) => void;
  resendPIEmail: (piId: string, actorId: string, recipient: string) => void;
  markPIAccepted: (piId: string, actorId: string) => void;
}

const defaultCharges: ProformaInvoice["charges"] = {
  freight: 0,
  insurance: 0,
  taxes: 0,
  other: 0,
};

function normalizeInvoice(invoice: ProformaInvoice): ProformaInvoice {
  return {
    ...invoice,
    lineItems: Array.isArray(invoice.lineItems) ? invoice.lineItems : [],
    charges: invoice.charges ?? defaultCharges,
    emailLog: Array.isArray(invoice.emailLog) ? invoice.emailLog : [],
    commercialTerms: invoice.commercialTerms ?? {},
  };
}

function buildEmailLog(recipient: string, subject: string): ProformaInvoice["emailLog"][number] {
  return {
    id: makeId("pi-email"),
    timestamp: nowString(),
    recipient,
    subject,
    status: "Sent",
  };
}

export const useProformaInvoiceStore = createWithEqualityFn<ProformaInvoiceStoreState>()(
  persist(
    (set, get) => ({
      proformaInvoices: seedProformaInvoices,
      piActivities: seedPIActivities,
      createPIFromQuote: (input) => {
        const pi: ProformaInvoice = {
          id: makeId("pi"),
          piNo: nextPINo(get().proformaInvoices),
          quoteId: input.quote.id,
          customerId: input.quote.customerId,
          currency: input.quote.currency,
          lineItems: input.lineItems.map((lineItem) => ({ ...lineItem })),
          charges: { ...defaultCharges, ...input.charges },
          packingInstructions: input.packingInstructions,
          specialInstructions: input.specialInstructions,
          status: "Draft",
          acceptanceState: "Pending",
          emailLog: [],
          commercialTerms: input.commercialTerms ?? {},
          createdBy: input.createdBy,
          updatedAt: nowString(),
        };

        set((state) => ({
          proformaInvoices: [pi, ...state.proformaInvoices],
          piActivities: [
            {
              id: makeId("pi-act"),
              piId: pi.id,
              title: "PI draft created",
              description: `${pi.piNo} created from quote ${input.quote.quoteNo}.`,
              timestamp: nowString(),
              actorId: input.createdBy,
            },
            ...state.piActivities,
          ],
        }));

        return pi;
      },
      submitPIForApproval: (piId, actorId) => {
        set((state) => ({
          proformaInvoices: state.proformaInvoices.map((pi) =>
            pi.id === piId
              ? {
                  ...pi,
                  status: "Pending Approval",
                  updatedAt: nowString(),
                }
              : pi,
          ),
          piActivities: [
            {
              id: makeId("pi-act"),
              piId,
              title: "Submitted for approval",
              description: "PI moved to Pending Approval.",
              timestamp: nowString(),
              actorId,
            },
            ...state.piActivities,
          ],
        }));
      },
      approvePI: (piId, actorId) => {
        set((state) => ({
          proformaInvoices: state.proformaInvoices.map((pi) =>
            pi.id === piId
              ? {
                  ...pi,
                  status: "Approved",
                  updatedAt: nowString(),
                }
              : pi,
          ),
          piActivities: [
            {
              id: makeId("pi-act"),
              piId,
              title: "PI approved",
              description: "PI approved by finance review flow.",
              timestamp: nowString(),
              actorId,
            },
            ...state.piActivities,
          ],
        }));
      },
      rejectPI: (piId, actorId, note) => {
        set((state) => ({
          proformaInvoices: state.proformaInvoices.map((pi) =>
            pi.id === piId
              ? {
                  ...pi,
                  status: "Rejected",
                  acceptanceState: "Rejected",
                  updatedAt: nowString(),
                }
              : pi,
          ),
          piActivities: [
            {
              id: makeId("pi-act"),
              piId,
              title: "PI rejected",
              description: note ?? "PI rejected during approval review.",
              timestamp: nowString(),
              actorId,
            },
            ...state.piActivities,
          ],
        }));
      },
      sendPI: (piId, actorId, recipient, note) => {
        set((state) => ({
          proformaInvoices: state.proformaInvoices.map((pi) => {
            if (pi.id !== piId) {
              return pi;
            }
            const now = nowString();
            return {
              ...pi,
              status: pi.status === "Accepted" ? "Accepted" : "Sent",
              acceptanceState: pi.acceptanceState === "Accepted" ? "Accepted" : "Pending",
              emailLog: [buildEmailLog(recipient, `Proforma Invoice ${pi.piNo}`), ...pi.emailLog],
              updatedAt: now,
            };
          }),
          piActivities: [
            {
              id: makeId("pi-act"),
              piId,
              title: "PI sent to customer",
              description: note ?? `PI emailed to ${recipient}.`,
              timestamp: nowString(),
              actorId,
            },
            ...state.piActivities,
          ],
        }));
      },
      resendPIEmail: (piId, actorId, recipient) => {
        set((state) => ({
          proformaInvoices: state.proformaInvoices.map((pi) => {
            if (pi.id !== piId) {
              return pi;
            }
            const now = nowString();
            return {
              ...pi,
              status: pi.status === "Accepted" ? "Accepted" : "Sent",
              acceptanceState: pi.acceptanceState === "Accepted" ? "Accepted" : "Pending",
              emailLog: [buildEmailLog(recipient, `Proforma Invoice ${pi.piNo} - Resend`), ...pi.emailLog],
              updatedAt: now,
            };
          }),
          piActivities: [
            {
              id: makeId("pi-act"),
              piId,
              title: "PI resend triggered",
              description: `PI email resent to ${recipient}.`,
              timestamp: nowString(),
              actorId,
            },
            ...state.piActivities,
          ],
        }));
      },
      markPIAccepted: (piId, actorId) => {
        set((state) => ({
          proformaInvoices: state.proformaInvoices.map((pi) =>
            pi.id === piId
              ? {
                  ...pi,
                  status: "Accepted",
                  acceptanceState: "Accepted",
                  updatedAt: nowString(),
                }
              : pi,
          ),
          piActivities: [
            {
              id: makeId("pi-act"),
              piId,
              title: "PI accepted by customer",
              description: "Acceptance recorded and downstream actions unlocked.",
              timestamp: nowString(),
              actorId,
            },
            ...state.piActivities,
          ],
        }));
      },
    }),
    {
      name: "erp-demo-proforma-invoice-store",
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<ProformaInvoiceStoreState> | undefined) ?? {};
        const persistedInvoices = Array.isArray(persisted.proformaInvoices)
          ? persisted.proformaInvoices.map((invoice) => normalizeInvoice(invoice as ProformaInvoice))
          : currentState.proformaInvoices;
        return {
          ...currentState,
          ...persisted,
          proformaInvoices: persistedInvoices,
          piActivities: Array.isArray(persisted.piActivities) ? persisted.piActivities : currentState.piActivities,
        };
      },
    },
  ),
  shallow,
);
