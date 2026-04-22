import { shallow } from "zustand/shallow";
import { createWithEqualityFn } from "zustand/traditional";
import { persist } from "zustand/middleware";

import { seedLCActivities, seedLCCases } from "../data/fixtures/lc";
import type { LCActivity, LCCase, LCMilestone } from "../types/domain";

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
const nowDate = () => new Date().toISOString().slice(0, 10);
const nowString = () => new Date().toISOString().slice(0, 16).replace("T", " ");
const dateOffset = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

function nextLCNo(cases: LCCase[]) {
  const currentMax = cases.reduce((max, lcCase) => {
    const num = Number(lcCase.lcNo.split("-").pop() ?? "0");
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 0);
  return `LC-2026-${String(currentMax + 1).padStart(3, "0")}`;
}

interface CreateLCCaseInput {
  paymentId: string;
  paymentRef: string;
  piId: string;
  customerId: string;
  amount: number;
  currency: "USD" | "INR" | "EUR";
  issuingBank: string;
  expiryDate: string;
  terms: string;
  referenceDetails?: LCCase["referenceDetails"];
  actorId: string;
}

interface LCStoreState {
  lcCases: LCCase[];
  lcActivities: LCActivity[];
  createLCCase: (input: CreateLCCaseInput) => LCCase;
  updateMilestone: (lcId: string, milestone: LCMilestone, actorId: string) => void;
  addAmendment: (lcId: string, actorId: string, summary: string) => void;
  markChecklistItemReady: (lcId: string, checklistItemId: string, actorId: string) => void;
  triggerReminder: (lcId: string, actorId: string, note?: string) => void;
  generateLCPack: (lcId: string, actorId: string) => void;
}

export const lcMilestones: LCMilestone[] = [
  "LC Received",
  "Docs Required",
  "Negotiation",
  "Realization",
  "Amended",
  "Expiring Soon",
  "Closed",
];

export const useLCStore = createWithEqualityFn<LCStoreState>()(
  persist(
    (set, get) => ({
      lcCases: seedLCCases,
      lcActivities: seedLCActivities,
      createLCCase: (input) => {
        const lcCase: LCCase = {
          id: makeId("lc"),
          lcNo: nextLCNo(get().lcCases),
          paymentId: input.paymentId,
          paymentRef: input.paymentRef,
          piId: input.piId,
          customerId: input.customerId,
          issuingBank: input.issuingBank,
          amount: input.amount,
          currency: input.currency,
          expiryDate: input.expiryDate,
          terms: input.terms,
          utilization: 0,
          availableBalance: input.amount,
          milestone: "LC Received",
          referenceDetails: input.referenceDetails ?? {},
          amendments: [],
          checklistItems: [
            { id: makeId("lc-chk"), label: "Commercial Invoice", dueDate: dateOffset(7), status: "Pending" },
            { id: makeId("lc-chk"), label: "Packing List", dueDate: dateOffset(7), status: "Pending" },
            { id: makeId("lc-chk"), label: "Bill of Lading Draft", dueDate: dateOffset(9), status: "Pending" },
            { id: makeId("lc-chk"), label: "Insurance Certificate", dueDate: dateOffset(10), status: "Pending" },
          ],
          alerts: [
            {
              id: makeId("lc-alert"),
              title: "Fresh LC case",
              message: "Review checklist and confirm negotiation milestones.",
              severity: "Info",
              dueDate: dateOffset(5),
              resolved: false,
            },
          ],
          createdBy: input.actorId,
          updatedAt: nowString(),
        };

        set((state) => ({
          lcCases: [lcCase, ...state.lcCases],
          lcActivities: [
            {
              id: makeId("lc-act"),
              lcId: lcCase.id,
              title: "LC case created",
              description: `Case opened from payment ${input.paymentRef}.`,
              timestamp: nowString(),
              actorId: input.actorId,
            },
            ...state.lcActivities,
          ],
        }));

        return lcCase;
      },
      updateMilestone: (lcId, milestone, actorId) => {
        set((state) => ({
          lcCases: state.lcCases.map((lcCase) =>
            lcCase.id === lcId ? { ...lcCase, milestone, updatedAt: nowString() } : lcCase,
          ),
          lcActivities: [
            {
              id: makeId("lc-act"),
              lcId,
              title: "Milestone updated",
              description: `LC milestone moved to ${milestone}.`,
              timestamp: nowString(),
              actorId,
            },
            ...state.lcActivities,
          ],
        }));
      },
      addAmendment: (lcId, actorId, summary) => {
        set((state) => ({
          lcCases: state.lcCases.map((lcCase) =>
            lcCase.id === lcId
              ? {
                  ...lcCase,
                  milestone: "Amended",
                  amendments: [
                    {
                      id: makeId("lc-amd"),
                      date: nowDate(),
                      summary,
                      requestedBy: actorId,
                      status: "Draft",
                    },
                    ...lcCase.amendments,
                  ],
                  updatedAt: nowString(),
                }
              : lcCase,
          ),
          lcActivities: [
            {
              id: makeId("lc-act"),
              lcId,
              title: "Amendment added",
              description: summary,
              timestamp: nowString(),
              actorId,
            },
            ...state.lcActivities,
          ],
        }));
      },
      markChecklistItemReady: (lcId, checklistItemId, actorId) => {
        set((state) => ({
          lcCases: state.lcCases.map((lcCase) =>
            lcCase.id === lcId
              ? {
                  ...lcCase,
                  checklistItems: lcCase.checklistItems.map((item) =>
                    item.id === checklistItemId ? { ...item, status: "Ready" } : item,
                  ),
                  updatedAt: nowString(),
                }
              : lcCase,
          ),
          lcActivities: [
            {
              id: makeId("lc-act"),
              lcId,
              title: "Checklist item marked ready",
              description: "A required LC document checklist item was marked ready.",
              timestamp: nowString(),
              actorId,
            },
            ...state.lcActivities,
          ],
        }));
      },
      triggerReminder: (lcId, actorId, note) => {
        set((state) => ({
          lcCases: state.lcCases.map((lcCase) =>
            lcCase.id === lcId
              ? {
                  ...lcCase,
                  alerts: [
                    {
                      id: makeId("lc-alert"),
                      title: "Reminder triggered",
                      message: note ?? "Follow-up reminder sent to stakeholders.",
                      severity: "Warning",
                      dueDate: dateOffset(2),
                      resolved: false,
                    },
                    ...lcCase.alerts,
                  ],
                  updatedAt: nowString(),
                }
              : lcCase,
          ),
          lcActivities: [
            {
              id: makeId("lc-act"),
              lcId,
              title: "Reminder triggered",
              description: note ?? "Reminder created for pending LC actions.",
              timestamp: nowString(),
              actorId,
            },
            ...state.lcActivities,
          ],
        }));
      },
      generateLCPack: (lcId, actorId) => {
        set((state) => ({
          lcActivities: [
            {
              id: makeId("lc-act"),
              lcId,
              title: "LC pack generated",
              description: "Mock LC document pack generated for review.",
              timestamp: nowString(),
              actorId,
            },
            ...state.lcActivities,
          ],
        }));
      },
    }),
    {
      name: "erp-demo-lc-store",
    },
  ),
  shallow,
);


