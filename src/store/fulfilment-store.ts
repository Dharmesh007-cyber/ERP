import { shallow } from "zustand/shallow";
import { createWithEqualityFn } from "zustand/traditional";
import { persist } from "zustand/middleware";

import { seedFulfilmentActivities, seedFulfilmentTasks } from "../data/fixtures/fulfilment";
import type {
  FulfilmentActivity,
  FulfilmentAvailabilityStatus,
  FulfilmentLineAllocation,
  FulfilmentTask,
  SalesOrder,
} from "../types/domain";

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
const nowString = () => new Date().toISOString().slice(0, 16).replace("T", " ");
const dateOffset = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

function inferAvailabilityStatus(
  lines: FulfilmentLineAllocation[],
  productionRequired: boolean,
  packingRequired: boolean,
): FulfilmentAvailabilityStatus {
  const orderedTotal = lines.reduce((sum, line) => sum + line.orderedQty, 0);
  const reservedTotal = lines.reduce((sum, line) => sum + line.reserveQty, 0);
  const fullyReserved = orderedTotal > 0 && reservedTotal >= orderedTotal;

  if (fullyReserved && !productionRequired && !packingRequired) {
    return "Ready to Dispatch";
  }
  if (productionRequired) {
    return "Production Requested";
  }
  if (packingRequired) {
    return "Packing Requested";
  }
  if (fullyReserved) {
    return "Reserved";
  }
  if (reservedTotal > 0) {
    return "Partially Reserved";
  }
  return "Awaiting Allocation";
}

function updateLineStatus(line: FulfilmentLineAllocation): FulfilmentLineAllocation {
  if (line.reserveQty >= line.orderedQty) {
    return { ...line, status: "Reserved" };
  }
  if (line.reserveQty > 0) {
    return { ...line, status: "Partial" };
  }
  if (line.availableQty >= line.orderedQty) {
    return { ...line, status: "Available" };
  }
  return { ...line, status: "Short" };
}

function reservedPercent(lines: FulfilmentLineAllocation[]) {
  const orderedTotal = lines.reduce((sum, line) => sum + line.orderedQty, 0);
  const reservedTotal = lines.reduce((sum, line) => sum + line.reserveQty, 0);
  if (!orderedTotal) {
    return 0;
  }
  return Math.round((reservedTotal / orderedTotal) * 100);
}

function initialLinesForOrder(order: SalesOrder): FulfilmentLineAllocation[] {
  return order.lineItems.map((item) => {
    const availableQty = Math.max(Math.floor(item.quantity * 0.75), 1);
    const status = availableQty >= item.quantity ? "Available" : "Short";
    return {
      id: makeId("ful-line"),
      productId: item.productId,
      productName: item.productName,
      orderedQty: item.quantity,
      availableQty,
      reserveQty: 0,
      status,
    };
  });
}

interface FulfilmentStoreState {
  fulfilmentTasks: FulfilmentTask[];
  fulfilmentActivities: FulfilmentActivity[];
  syncReleasedOrders: (orders: SalesOrder[], actorId: string) => void;
  reserveStock: (orderId: string, actorId: string) => void;
  reserveLineQty: (orderId: string, lineId: string, qty: number, actorId: string) => void;
  raiseProductionRequest: (orderId: string, actorId: string) => void;
  raisePackingRequest: (orderId: string, actorId: string) => void;
  updateDispatchEta: (orderId: string, eta: string, actorId: string) => void;
}

export const useFulfilmentStore = createWithEqualityFn<FulfilmentStoreState>()(
  persist(
    (set, get) => ({
      fulfilmentTasks: seedFulfilmentTasks,
      fulfilmentActivities: seedFulfilmentActivities,
      syncReleasedOrders: (orders, actorId) => {
        const existingOrderIds = new Set(get().fulfilmentTasks.map((task) => task.orderId));
        const newTasks = orders
          .filter((order) => order.status === "Released to Operations")
          .filter((order) => !existingOrderIds.has(order.id))
          .map<FulfilmentTask>((order) => {
            const lines = initialLinesForOrder(order);
            return {
              id: makeId("ful"),
              orderId: order.id,
              availabilityStatus: "Awaiting Allocation",
              reservedQty: 0,
              productionRequired: false,
              packingRequired: false,
              dispatchEta: dateOffset(5),
              priority: order.riskFlags.length ? "High" : "Medium",
              lineAllocations: lines,
              updatedAt: nowString(),
            };
          });

        if (!newTasks.length) {
          return;
        }

        set((state) => ({
          fulfilmentTasks: [...newTasks, ...state.fulfilmentTasks],
          fulfilmentActivities: [
            ...newTasks.map((task) => ({
              id: makeId("ful-act"),
              orderId: task.orderId,
              title: "Added to fulfilment queue",
              description: "Released order synced into fulfilment workspace.",
              timestamp: nowString(),
              actorId,
            })),
            ...state.fulfilmentActivities,
          ],
        }));
      },
      reserveStock: (orderId, actorId) => {
        set((state) => ({
          fulfilmentTasks: state.fulfilmentTasks.map((task) => {
            if (task.orderId !== orderId) {
              return task;
            }
            const nextLines = task.lineAllocations.map((line) =>
              updateLineStatus({
                ...line,
                reserveQty: Math.min(line.orderedQty, line.availableQty),
              }),
            );
            return {
              ...task,
              lineAllocations: nextLines,
              reservedQty: reservedPercent(nextLines),
              availabilityStatus: inferAvailabilityStatus(nextLines, task.productionRequired, task.packingRequired),
              updatedAt: nowString(),
            };
          }),
          fulfilmentActivities: [
            {
              id: makeId("ful-act"),
              orderId,
              title: "Stock reserved",
              description: "Reservation attempted against available inventory.",
              timestamp: nowString(),
              actorId,
            },
            ...state.fulfilmentActivities,
          ],
        }));
      },
      reserveLineQty: (orderId, lineId, qty, actorId) => {
        set((state) => ({
          fulfilmentTasks: state.fulfilmentTasks.map((task) => {
            if (task.orderId !== orderId) {
              return task;
            }
            const nextLines = task.lineAllocations.map((line) => {
              if (line.id !== lineId) {
                return line;
              }
              const reserveQty = Math.max(0, Math.min(qty, line.orderedQty, line.availableQty));
              return updateLineStatus({ ...line, reserveQty });
            });
            return {
              ...task,
              lineAllocations: nextLines,
              reservedQty: reservedPercent(nextLines),
              availabilityStatus: inferAvailabilityStatus(nextLines, task.productionRequired, task.packingRequired),
              updatedAt: nowString(),
            };
          }),
          fulfilmentActivities: [
            {
              id: makeId("ful-act"),
              orderId,
              title: "Line reservation updated",
              description: "Manual reserve quantity applied to line allocation.",
              timestamp: nowString(),
              actorId,
            },
            ...state.fulfilmentActivities,
          ],
        }));
      },
      raiseProductionRequest: (orderId, actorId) => {
        set((state) => ({
          fulfilmentTasks: state.fulfilmentTasks.map((task) =>
            task.orderId === orderId
              ? {
                  ...task,
                  productionRequired: true,
                  availabilityStatus: inferAvailabilityStatus(task.lineAllocations, true, task.packingRequired),
                  updatedAt: nowString(),
                }
              : task,
          ),
          fulfilmentActivities: [
            {
              id: makeId("ful-act"),
              orderId,
              title: "Production request raised",
              description: "Shortfall routed to production planning queue.",
              timestamp: nowString(),
              actorId,
            },
            ...state.fulfilmentActivities,
          ],
        }));
      },
      raisePackingRequest: (orderId, actorId) => {
        set((state) => ({
          fulfilmentTasks: state.fulfilmentTasks.map((task) =>
            task.orderId === orderId
              ? {
                  ...task,
                  packingRequired: true,
                  availabilityStatus: inferAvailabilityStatus(task.lineAllocations, task.productionRequired, true),
                  updatedAt: nowString(),
                }
              : task,
          ),
          fulfilmentActivities: [
            {
              id: makeId("ful-act"),
              orderId,
              title: "Packing request raised",
              description: "Packing team request created for staged dispatch.",
              timestamp: nowString(),
              actorId,
            },
            ...state.fulfilmentActivities,
          ],
        }));
      },
      updateDispatchEta: (orderId, eta, actorId) => {
        set((state) => ({
          fulfilmentTasks: state.fulfilmentTasks.map((task) =>
            task.orderId === orderId
              ? {
                  ...task,
                  dispatchEta: eta,
                  updatedAt: nowString(),
                }
              : task,
          ),
          fulfilmentActivities: [
            {
              id: makeId("ful-act"),
              orderId,
              title: "Dispatch ETA updated",
              description: `ETA revised to ${eta}.`,
              timestamp: nowString(),
              actorId,
            },
            ...state.fulfilmentActivities,
          ],
        }));
      },
    }),
    {
      name: "erp-demo-fulfilment-store",
    },
  ),
  shallow,
);


