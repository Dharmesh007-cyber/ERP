import type { FulfilmentActivity, FulfilmentTask } from "../../types/domain";

export const seedFulfilmentTasks: FulfilmentTask[] = [
  {
    id: "ful-001",
    orderId: "so-002",
    availabilityStatus: "Partially Reserved",
    reservedQty: 67,
    productionRequired: true,
    packingRequired: false,
    dispatchEta: "2026-03-18",
    priority: "High",
    lineAllocations: [
      {
        id: "ful-line-001",
        productId: "prd-001",
        productName: "Industrial Solvent A100",
        orderedQty: 60,
        availableQty: 40,
        reserveQty: 40,
        status: "Partial",
      },
    ],
    updatedAt: "2026-03-12 17:05",
  },
];

export const seedFulfilmentActivities: FulfilmentActivity[] = [
  {
    id: "ful-act-001",
    orderId: "so-002",
    title: "Order moved to fulfilment queue",
    description: "Released order imported into operations queue.",
    timestamp: "2026-03-12 16:45",
    actorId: "usr-fin-01",
  },
  {
    id: "ful-act-002",
    orderId: "so-002",
    title: "Partial reservation recorded",
    description: "Stock reserved up to current available quantity.",
    timestamp: "2026-03-12 17:05",
    actorId: "usr-sales-01",
  },
];
