import { shallow } from "zustand/shallow";
import { createWithEqualityFn } from "zustand/traditional";
import { persist } from "zustand/middleware";

import { seedPaymentActivities, seedPayments } from "../data/fixtures/payments";
import type { Payment, PaymentActivity, PaymentInstrumentType } from "../types/domain";

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
const nowString = () => new Date().toISOString().slice(0, 16).replace("T", " ");

function nextPaymentRef(payments: Payment[]) {
  const currentMax = payments.reduce((max, payment) => {
    const num = Number(payment.paymentRef.split("-").pop() ?? "0");
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 0);
  return `PAY-2026-${String(currentMax + 1).padStart(3, "0")}`;
}

interface CreatePaymentInput {
  piId: string;
  instrumentType: PaymentInstrumentType;
  amount: number;
  currency: "USD" | "INR" | "EUR";
  fxRate: number;
  settlementDetails?: Payment["settlementDetails"];
  createdBy: string;
  outstandingAmount: number;
}

interface PaymentStoreState {
  payments: Payment[];
  paymentActivities: PaymentActivity[];
  createPayment: (input: CreatePaymentInput) => Payment;
  updatePayment: (paymentId: string, patch: Partial<Payment>) => void;
  addProof: (paymentId: string, actorId: string, fileName: string, note?: string) => void;
  requestPartialApproval: (paymentId: string, actorId: string, note?: string) => void;
  approvePartialPayment: (paymentId: string, actorId: string) => void;
  reconcilePayment: (paymentId: string, actorId: string) => void;
  generateAcknowledgementRequest: (paymentId: string, actorId: string) => void;
}

export const usePaymentStore = createWithEqualityFn<PaymentStoreState>()(
  persist(
    (set, get) => ({
      payments: seedPayments,
      paymentActivities: seedPaymentActivities,
      createPayment: (input) => {
        const partial = input.amount < input.outstandingAmount;
        const payment: Payment = {
          id: makeId("pay"),
          paymentRef: nextPaymentRef(get().payments),
          piId: input.piId,
          instrumentType: input.instrumentType,
          amount: input.amount,
          currency: input.currency,
          fxRate: input.fxRate,
          partialPayment: partial,
          approvalRequired: partial,
          proofFiles: [],
          settlementDetails: input.settlementDetails ?? {},
          reconciliationStatus: partial ? "Partial" : "Posted",
          postedAt: nowString(),
          createdBy: input.createdBy,
          updatedAt: nowString(),
        };

        set((state) => ({
          payments: [payment, ...state.payments],
          paymentActivities: [
            {
              id: makeId("pay-act"),
              paymentId: payment.id,
              title: "Payment posted",
              description: partial
                ? "Partial payment recorded and approval flag raised."
                : "Payment recorded successfully.",
              timestamp: nowString(),
              actorId: input.createdBy,
            },
            ...state.paymentActivities,
          ],
        }));

        return payment;
      },
      updatePayment: (paymentId, patch) => {
        set((state) => ({
          payments: state.payments.map((payment) =>
            payment.id === paymentId ? { ...payment, ...patch, updatedAt: nowString() } : payment,
          ),
        }));
      },
      addProof: (paymentId, actorId, fileName, note) => {
        set((state) => ({
          payments: state.payments.map((payment) =>
            payment.id === paymentId
              ? {
                  ...payment,
                  proofFiles: [
                    {
                      id: makeId("pay-proof"),
                      fileName,
                      uploadedAt: nowString(),
                      uploadedBy: actorId,
                      note,
                    },
                    ...payment.proofFiles,
                  ],
                  updatedAt: nowString(),
                }
              : payment,
          ),
          paymentActivities: [
            {
              id: makeId("pay-act"),
              paymentId,
              title: "Proof uploaded",
              description: `Proof metadata added: ${fileName}`,
              timestamp: nowString(),
              actorId,
            },
            ...state.paymentActivities,
          ],
        }));
      },
      requestPartialApproval: (paymentId, actorId, note) => {
        set((state) => ({
          payments: state.payments.map((payment) =>
            payment.id === paymentId
              ? {
                  ...payment,
                  partialPayment: true,
                  approvalRequired: true,
                  reconciliationStatus: "Pending Approval",
                  updatedAt: nowString(),
                }
              : payment,
          ),
          paymentActivities: [
            {
              id: makeId("pay-act"),
              paymentId,
              title: "Partial payment approval requested",
              description: note ?? "Approval requested for partial payment reconciliation.",
              timestamp: nowString(),
              actorId,
            },
            ...state.paymentActivities,
          ],
        }));
      },
      approvePartialPayment: (paymentId, actorId) => {
        set((state) => ({
          payments: state.payments.map((payment) =>
            payment.id === paymentId
              ? {
                  ...payment,
                  approvalRequired: false,
                  reconciliationStatus: "Partial",
                  updatedAt: nowString(),
                }
              : payment,
          ),
          paymentActivities: [
            {
              id: makeId("pay-act"),
              paymentId,
              title: "Partial payment approved",
              description: "Approval completed for partial-payment handling.",
              timestamp: nowString(),
              actorId,
            },
            ...state.paymentActivities,
          ],
        }));
      },
      reconcilePayment: (paymentId, actorId) => {
        set((state) => ({
          payments: state.payments.map((payment) => {
            if (payment.id !== paymentId) {
              return payment;
            }
            if (payment.approvalRequired) {
              return {
                ...payment,
                reconciliationStatus: "Exception",
                updatedAt: nowString(),
              };
            }
            return {
              ...payment,
              reconciliationStatus: "Reconciled",
              updatedAt: nowString(),
            };
          }),
          paymentActivities: [
            {
              id: makeId("pay-act"),
              paymentId,
              title: "Reconciliation attempted",
              description: "Payment reconciliation status updated.",
              timestamp: nowString(),
              actorId,
            },
            ...state.paymentActivities,
          ],
        }));
      },
      generateAcknowledgementRequest: (paymentId, actorId) => {
        set((state) => ({
          paymentActivities: [
            {
              id: makeId("pay-act"),
              paymentId,
              title: "Acknowledgement requested",
              description: "Payment queued for acknowledgement generation flow.",
              timestamp: nowString(),
              actorId,
            },
            ...state.paymentActivities,
          ],
        }));
      },
    }),
    {
      name: "erp-demo-payment-store",
    },
  ),
  shallow,
);

export const paymentInstruments: PaymentInstrumentType[] = [
  "TT/SWIFT",
  "LC-ImpExp-B2B",
  "LC-PLC-CLC",
  "SBLC",
  "DP/Part Advance",
  "CAD",
  "Offline Adjustment",
];

