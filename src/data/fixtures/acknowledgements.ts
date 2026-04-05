import type { Acknowledgement, AcknowledgementActivity } from "../../types/domain";

export const seedAcknowledgements: Acknowledgement[] = [
  {
    id: "ack-001",
    ackNo: "ACK-2026-031",
    paymentId: "pay-002",
    paymentRef: "PAY-2026-045",
    piId: "pi-002",
    customerId: "cust-002",
    status: "Approved",
    receiptDate: "2026-03-12",
    approverId: "usr-fin-01",
    ledgerSyncStatus: "Pending",
    createdBy: "usr-fin-01",
    updatedAt: "2026-03-12 15:18",
  },
  {
    id: "ack-002",
    ackNo: "ACK-2026-032",
    paymentId: "pay-001",
    paymentRef: "PAY-2026-044",
    piId: "pi-001",
    customerId: "cust-001",
    status: "Pending Finance Approval",
    receiptDate: "2026-03-12",
    ledgerSyncStatus: "Not Synced",
    createdBy: "usr-fin-01",
    updatedAt: "2026-03-12 16:02",
  },
];

export const seedAcknowledgementActivities: AcknowledgementActivity[] = [
  {
    id: "ack-act-001",
    acknowledgementId: "ack-001",
    title: "Acknowledgement generated",
    description: "Receipt acknowledgement created from payment PAY-2026-045.",
    timestamp: "2026-03-12 15:00",
    actorId: "usr-fin-01",
  },
  {
    id: "ack-act-002",
    acknowledgementId: "ack-001",
    title: "Acknowledgement approved",
    description: "Finance approval captured for customer dispatch.",
    timestamp: "2026-03-12 15:18",
    actorId: "usr-fin-01",
  },
  {
    id: "ack-act-003",
    acknowledgementId: "ack-002",
    title: "Awaiting finance approval",
    description: "Acknowledgement is queued for approval.",
    timestamp: "2026-03-12 16:02",
    actorId: "usr-fin-01",
  },
];
