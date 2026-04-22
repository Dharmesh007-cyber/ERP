import { shallow } from "zustand/shallow";
import { createWithEqualityFn } from "zustand/traditional";
import { persist } from "zustand/middleware";

import { seedSalesOrderActivities, seedSalesOrders } from "../data/fixtures/orders";
import type {
  QuoteApprovalStep,
  QuoteLineItem,
  SalesOrder,
  SalesOrderActivity,
  SalesOrderComplianceStatus,
  SalesOrderKycProfile,
} from "../types/domain";

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
const nowString = () => new Date().toISOString().slice(0, 16).replace("T", " ");

function nextOrderNo(orders: SalesOrder[]) {
  const currentMax = orders.reduce((max, order) => {
    const num = Number(order.orderNo.split("-").pop() ?? "0");
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 0);
  return `SO-2026-${String(currentMax + 1).padStart(3, "0")}`;
}

function initialApprovalTrail(): QuoteApprovalStep[] {
  return [
    {
      id: makeId("so-apr"),
      step: "Sales Head Approval",
      role: "sales_head",
      status: "Not Started",
    },
    {
      id: makeId("so-apr"),
      step: "Finance Approval",
      role: "finance_team",
      status: "Not Started",
    },
  ];
}

interface CreateSalesOrderInput {
  piId: string;
  paymentId?: string;
  customerId: string;
  amount: number;
  currency: "USD" | "INR" | "EUR";
  taxAmount: number;
  lineItems: QuoteLineItem[];
  riskFlags: string[];
  complianceStatus: SalesOrderComplianceStatus;
  kycProfile?: SalesOrderKycProfile;
  createdBy: string;
}

interface SalesOrderStoreState {
  salesOrders: SalesOrder[];
  salesOrderActivities: SalesOrderActivity[];
  createSalesOrder: (input: CreateSalesOrderInput) => SalesOrder;
  updateSalesOrder: (orderId: string, patch: Partial<SalesOrder>) => void;
  submitOrderForReview: (orderId: string, actorId: string) => void;
  approveOrder: (orderId: string, actorId: string, role: "sales_head" | "finance_team") => void;
  rejectOrder: (orderId: string, actorId: string, role: "sales_head" | "finance_team", note?: string) => void;
  releaseToOperations: (orderId: string, actorId: string) => void;
}

export const useSalesOrderStore = createWithEqualityFn<SalesOrderStoreState>()(
  persist(
    (set, get) => ({
      salesOrders: seedSalesOrders,
      salesOrderActivities: seedSalesOrderActivities,
      createSalesOrder: (input) => {
        const order: SalesOrder = {
          id: makeId("so"),
          orderNo: nextOrderNo(get().salesOrders),
          piId: input.piId,
          paymentId: input.paymentId,
          customerId: input.customerId,
          amount: input.amount,
          currency: input.currency,
          taxAmount: input.taxAmount,
          lineItems: input.lineItems,
          riskFlags: input.riskFlags,
          complianceStatus: input.complianceStatus,
          kycProfile: input.kycProfile,
          approvalTrail: initialApprovalTrail(),
          status: "Draft",
          createdBy: input.createdBy,
          updatedAt: nowString(),
        };

        set((state) => ({
          salesOrders: [order, ...state.salesOrders],
          salesOrderActivities: [
            {
              id: makeId("so-act"),
              orderId: order.id,
              title: "Sales order created",
              description: `${order.orderNo} created as Draft.`,
              timestamp: nowString(),
              actorId: input.createdBy,
            },
            ...state.salesOrderActivities,
          ],
        }));

        return order;
      },
      updateSalesOrder: (orderId, patch) => {
        set((state) => ({
          salesOrders: state.salesOrders.map((order) =>
            order.id === orderId ? { ...order, ...patch, updatedAt: nowString() } : order,
          ),
        }));
      },
      submitOrderForReview: (orderId, actorId) => {
        set((state) => ({
          salesOrders: state.salesOrders.map((order) => {
            if (order.id !== orderId) {
              return order;
            }
            return {
              ...order,
              status: "Pending Review",
              approvalTrail: order.approvalTrail.map((step) =>
                step.role === "sales_head"
                  ? { ...step, status: "Pending" }
                  : { ...step, status: "Not Started", actorId: undefined, actedAt: undefined, note: undefined },
              ),
              updatedAt: nowString(),
            };
          }),
          salesOrderActivities: [
            {
              id: makeId("so-act"),
              orderId,
              title: "Submitted for review",
              description: "Sales order moved to pending review.",
              timestamp: nowString(),
              actorId,
            },
            ...state.salesOrderActivities,
          ],
        }));
      },
      approveOrder: (orderId, actorId, role) => {
        set((state) => ({
          salesOrders: state.salesOrders.map((order) => {
            if (order.id !== orderId || order.status !== "Pending Review") {
              return order;
            }

            if (role === "sales_head") {
              return {
                ...order,
                approvalTrail: order.approvalTrail.map((step) => {
                  if (step.role === "sales_head") {
                    return { ...step, status: "Approved", actorId, actedAt: nowString() };
                  }
                  if (step.role === "finance_team") {
                    return { ...step, status: "Pending" };
                  }
                  return step;
                }),
                updatedAt: nowString(),
              };
            }

            return {
              ...order,
              status: "Approved",
              approvalTrail: order.approvalTrail.map((step) =>
                step.role === "finance_team"
                  ? { ...step, status: "Approved", actorId, actedAt: nowString() }
                  : step,
              ),
              updatedAt: nowString(),
            };
          }),
          salesOrderActivities: [
            {
              id: makeId("so-act"),
              orderId,
              title: "Approval recorded",
              description:
                role === "sales_head"
                  ? "Sales Head approved; routed to Finance."
                  : "Finance approved; order marked Approved.",
              timestamp: nowString(),
              actorId,
            },
            ...state.salesOrderActivities,
          ],
        }));
      },
      rejectOrder: (orderId, actorId, role, note) => {
        set((state) => ({
          salesOrders: state.salesOrders.map((order) =>
            order.id === orderId
              ? {
                  ...order,
                  status: "Rejected",
                  approvalTrail: order.approvalTrail.map((step) =>
                    step.role === role
                      ? { ...step, status: "Rejected", actorId, actedAt: nowString(), note }
                      : step,
                  ),
                  updatedAt: nowString(),
                }
              : order,
          ),
          salesOrderActivities: [
            {
              id: makeId("so-act"),
              orderId,
              title: "Order rejected",
              description: note ?? "Order rejected in approval stage.",
              timestamp: nowString(),
              actorId,
            },
            ...state.salesOrderActivities,
          ],
        }));
      },
      releaseToOperations: (orderId, actorId) => {
        set((state) => ({
          salesOrders: state.salesOrders.map((order) =>
            order.id === orderId
              ? {
                  ...order,
                  status: "Released to Operations",
                  releasedAt: nowString(),
                  updatedAt: nowString(),
                }
              : order,
          ),
          salesOrderActivities: [
            {
              id: makeId("so-act"),
              orderId,
              title: "Released to operations",
              description: "Order released to fulfilment queue.",
              timestamp: nowString(),
              actorId,
            },
            ...state.salesOrderActivities,
          ],
        }));
      },
    }),
    {
      name: "erp-demo-sales-order-store",
    },
  ),
  shallow,
);


