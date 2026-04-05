import type { DashboardMetric, DemoRole, TimelineEvent } from "../../types/domain";

export const dashboardMetrics: Record<DemoRole, DashboardMetric[]> = {
  sales_manager: [
    { id: "sm-1", label: "Active Leads", value: "42", delta: "+8.2%", trend: "up" },
    { id: "sm-2", label: "Open Quotations", value: "18", delta: "+3.4%", trend: "up" },
    { id: "sm-3", label: "Pending Follow-ups", value: "11", delta: "-2.1%", trend: "down" },
    { id: "sm-4", label: "Quote Conversion", value: "37%", delta: "+1.7%", trend: "up" },
  ],
  sales_head: [
    { id: "sh-1", label: "Pipeline Value", value: "USD 8.4M", delta: "+4.9%", trend: "up" },
    { id: "sh-2", label: "Quotes Pending Approval", value: "9", delta: "-1.0%", trend: "down" },
    { id: "sh-3", label: "Top 20 Win Rate", value: "44%", delta: "+2.8%", trend: "up" },
    { id: "sh-4", label: "At-Risk Accounts", value: "5", delta: "0%", trend: "flat" },
  ],
  finance_team: [
    { id: "ft-1", label: "Outstanding PIs", value: "USD 2.3M", delta: "-5.6%", trend: "down" },
    { id: "ft-2", label: "Payments to Reconcile", value: "14", delta: "+1.9%", trend: "up" },
    { id: "ft-3", label: "LC Expiring < 15 Days", value: "3", delta: "+1", trend: "up" },
    { id: "ft-4", label: "Ack Pending Dispatch", value: "7", delta: "-2", trend: "down" },
  ],
  logistics_team: [
    { id: "lg-1", label: "Shipments In Transit", value: "26", delta: "+2", trend: "up" },
    { id: "lg-2", label: "Docs Pending Approval", value: "13", delta: "-3", trend: "down" },
    { id: "lg-3", label: "Late ETA Risk", value: "4", delta: "0", trend: "flat" },
    { id: "lg-4", label: "Distribution SLA", value: "92%", delta: "+1.2%", trend: "up" },
  ],
  operations_team: [
    { id: "op-1", label: "Orders Awaiting Allocation", value: "21", delta: "-1", trend: "down" },
    { id: "op-2", label: "Partial Reservations", value: "8", delta: "+2", trend: "up" },
    { id: "op-3", label: "Packing Requests Open", value: "15", delta: "+3", trend: "up" },
    { id: "op-4", label: "Dispatch ETA Adherence", value: "88%", delta: "+0.5%", trend: "up" },
  ],
  admin: [
    { id: "ad-1", label: "Users Active Today", value: "38", delta: "+6%", trend: "up" },
    { id: "ad-2", label: "Pending Approvals", value: "31", delta: "-4%", trend: "down" },
    { id: "ad-3", label: "Integration Health", value: "5/6", delta: "0", trend: "flat" },
    { id: "ad-4", label: "Open Exceptions", value: "12", delta: "+2", trend: "up" },
  ],
};

export const timelineEvents: TimelineEvent[] = [
  {
    id: "ev-1",
    title: "Quote revision submitted for finance review",
    description: "QT-2026-018 moved to Pending Finance after margin override.",
    timestamp: "2026-03-12 10:14",
    actor: "Anita Raj",
    entityRef: "QT-2026-018",
    route: "/quotes/QT-2026-018",
    visibleTo: ["sales_manager", "sales_head", "finance_team", "admin"],
  },
  {
    id: "ev-2",
    title: "Payment proof metadata uploaded",
    description: "PAY-2026-044 linked to PI-2026-021 and queued for reconciliation.",
    timestamp: "2026-03-12 09:52",
    actor: "Vikram Das",
    entityRef: "PAY-2026-044",
    route: "/payments/PAY-2026-044",
    visibleTo: ["finance_team", "admin"],
  },
  {
    id: "ev-3",
    title: "Shipment milestone updated to In Transit",
    description: "SHP-2026-031 now includes BL reference and carrier ETA update.",
    timestamp: "2026-03-12 09:08",
    actor: "Mira Sen",
    entityRef: "SHP-2026-031",
    route: "/shipments/SHP-2026-031",
    visibleTo: ["logistics_team", "operations_team", "admin"],
  },
  {
    id: "ev-4",
    title: "Order released to operations",
    description: "SO-2026-067 passed approval gate and entered fulfilment queue.",
    timestamp: "2026-03-11 18:24",
    actor: "Rahul Joshi",
    entityRef: "SO-2026-067",
    route: "/orders/SO-2026-067",
    visibleTo: ["sales_manager", "sales_head", "finance_team", "operations_team", "admin"],
  },
];
