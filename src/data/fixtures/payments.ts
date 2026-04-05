import type { Payment, PaymentActivity } from "../../types/domain";

export const seedPayments: Payment[] = [
  {
    id: "pay-001",
    paymentRef: "PAY-2026-044",
    piId: "pi-001",
    instrumentType: "TT/SWIFT",
    amount: 250000,
    currency: "USD",
    fxRate: 1,
    partialPayment: true,
    approvalRequired: true,
    proofFiles: [
      {
        id: "pay-proof-001",
        fileName: "swift-slip-044.pdf",
        uploadedAt: "2026-03-12 11:06",
        uploadedBy: "usr-fin-01",
        note: "Initial remittance copy uploaded.",
      },
    ],
    reconciliationStatus: "Pending Approval",
    postedAt: "2026-03-12 11:02",
    createdBy: "usr-fin-01",
    updatedAt: "2026-03-12 11:06",
  },
  {
    id: "pay-002",
    paymentRef: "PAY-2026-045",
    piId: "pi-002",
    instrumentType: "CAD",
    amount: 76960,
    currency: "INR",
    fxRate: 1,
    partialPayment: false,
    approvalRequired: false,
    proofFiles: [
      {
        id: "pay-proof-002",
        fileName: "cad-receipt-045.pdf",
        uploadedAt: "2026-03-12 13:10",
        uploadedBy: "usr-fin-01",
      },
    ],
    reconciliationStatus: "Reconciled",
    postedAt: "2026-03-12 13:00",
    createdBy: "usr-fin-01",
    updatedAt: "2026-03-12 13:12",
  },
];

export const seedPaymentActivities: PaymentActivity[] = [
  {
    id: "pay-act-001",
    paymentId: "pay-001",
    title: "Partial payment posted",
    description: "Payment created with partial amount and flagged for approval.",
    timestamp: "2026-03-12 11:02",
    actorId: "usr-fin-01",
  },
  {
    id: "pay-act-002",
    paymentId: "pay-001",
    title: "Proof metadata uploaded",
    description: "SWIFT proof attached to payment record.",
    timestamp: "2026-03-12 11:06",
    actorId: "usr-fin-01",
  },
  {
    id: "pay-act-003",
    paymentId: "pay-002",
    title: "Payment reconciled",
    description: "Payment marked as reconciled against PI amount.",
    timestamp: "2026-03-12 13:12",
    actorId: "usr-fin-01",
  },
];
