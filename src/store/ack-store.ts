import { shallow } from "zustand/shallow";
import { createWithEqualityFn } from "zustand/traditional";
import { persist } from "zustand/middleware";

import { seedAcknowledgementActivities, seedAcknowledgements } from "../data/fixtures/acknowledgements";
import type { Acknowledgement, AcknowledgementActivity } from "../types/domain";

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
const nowDate = () => new Date().toISOString().slice(0, 10);
const nowString = () => new Date().toISOString().slice(0, 16).replace("T", " ");

function nextAckNo(acks: Acknowledgement[]) {
  const currentMax = acks.reduce((max, ack) => {
    const num = Number(ack.ackNo.split("-").pop() ?? "0");
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 0);
  return `ACK-2026-${String(currentMax + 1).padStart(3, "0")}`;
}

interface GenerateAcknowledgementInput {
  paymentId: string;
  paymentRef: string;
  piId: string;
  customerId: string;
  actorId: string;
}

interface AcknowledgementStoreState {
  acknowledgements: Acknowledgement[];
  acknowledgementActivities: AcknowledgementActivity[];
  generateAcknowledgement: (input: GenerateAcknowledgementInput) => Acknowledgement;
  approveAcknowledgement: (ackId: string, actorId: string) => void;
  emailAcknowledgement: (ackId: string, actorId: string) => void;
  markLedgerSynced: (ackId: string, actorId: string) => void;
}

export const useAcknowledgementStore = createWithEqualityFn<AcknowledgementStoreState>()(
  persist(
    (set, get) => ({
      acknowledgements: seedAcknowledgements,
      acknowledgementActivities: seedAcknowledgementActivities,
      generateAcknowledgement: (input) => {
        const acknowledgement: Acknowledgement = {
          id: makeId("ack"),
          ackNo: nextAckNo(get().acknowledgements),
          paymentId: input.paymentId,
          paymentRef: input.paymentRef,
          piId: input.piId,
          customerId: input.customerId,
          status: "Pending Finance Approval",
          receiptDate: nowDate(),
          ledgerSyncStatus: "Not Synced",
          createdBy: input.actorId,
          updatedAt: nowString(),
        };

        set((state) => ({
          acknowledgements: [acknowledgement, ...state.acknowledgements],
          acknowledgementActivities: [
            {
              id: makeId("ack-act"),
              acknowledgementId: acknowledgement.id,
              title: "Acknowledgement generated",
              description: `Generated from payment ${input.paymentRef}.`,
              timestamp: nowString(),
              actorId: input.actorId,
            },
            ...state.acknowledgementActivities,
          ],
        }));

        return acknowledgement;
      },
      approveAcknowledgement: (ackId, actorId) => {
        set((state) => ({
          acknowledgements: state.acknowledgements.map((ack) =>
            ack.id === ackId
              ? {
                  ...ack,
                  status: "Approved",
                  approverId: actorId,
                  ledgerSyncStatus: ack.ledgerSyncStatus === "Not Synced" ? "Pending" : ack.ledgerSyncStatus,
                  updatedAt: nowString(),
                }
              : ack,
          ),
          acknowledgementActivities: [
            {
              id: makeId("ack-act"),
              acknowledgementId: ackId,
              title: "Acknowledgement approved",
              description: "Finance approval completed.",
              timestamp: nowString(),
              actorId,
            },
            ...state.acknowledgementActivities,
          ],
        }));
      },
      emailAcknowledgement: (ackId, actorId) => {
        set((state) => ({
          acknowledgements: state.acknowledgements.map((ack) =>
            ack.id === ackId
              ? {
                  ...ack,
                  status: "Emailed",
                  emailedAt: nowString(),
                  updatedAt: nowString(),
                }
              : ack,
          ),
          acknowledgementActivities: [
            {
              id: makeId("ack-act"),
              acknowledgementId: ackId,
              title: "Acknowledgement emailed",
              description: "Receipt acknowledgement sent to customer.",
              timestamp: nowString(),
              actorId,
            },
            ...state.acknowledgementActivities,
          ],
        }));
      },
      markLedgerSynced: (ackId, actorId) => {
        set((state) => ({
          acknowledgements: state.acknowledgements.map((ack) =>
            ack.id === ackId
              ? {
                  ...ack,
                  status: "Ledger Synced",
                  ledgerSyncStatus: "Synced",
                  updatedAt: nowString(),
                }
              : ack,
          ),
          acknowledgementActivities: [
            {
              id: makeId("ack-act"),
              acknowledgementId: ackId,
              title: "Ledger sync confirmed",
              description: "Acknowledgement marked as synced to ledger.",
              timestamp: nowString(),
              actorId,
            },
            ...state.acknowledgementActivities,
          ],
        }));
      },
    }),
    {
      name: "erp-demo-ack-store",
    },
  ),
  shallow,
);


