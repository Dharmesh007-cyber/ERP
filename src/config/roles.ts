import type { DemoRole } from "../types/domain";

export const allRoles: DemoRole[] = [
  "sales_manager",
  "sales_head",
  "finance_team",
  "logistics_team",
  "operations_team",
  "admin",
];

export const roleMeta: Record<
  DemoRole,
  { label: string; dashboardLabel: string; description: string }
> = {
  sales_manager: {
    label: "Sales Manager",
    dashboardLabel: "Sales Dashboard",
    description: "Owns lead-to-quote and customer lifecycle execution.",
  },
  sales_head: {
    label: "Sales Head",
    dashboardLabel: "Sales Leadership Dashboard",
    description: "Approves commercial outcomes and tracks top-line performance.",
  },
  finance_team: {
    label: "Finance Team",
    dashboardLabel: "Finance Dashboard",
    description: "Controls pricing approvals, collection and LC milestones.",
  },
  logistics_team: {
    label: "Logistics Team",
    dashboardLabel: "Logistics Dashboard",
    description: "Manages shipment tracking and document distribution readiness.",
  },
  operations_team: {
    label: "Operations Team",
    dashboardLabel: "Operations Dashboard",
    description: "Handles allocation, fulfilment throughput and dispatch commitments.",
  },
  admin: {
    label: "Admin",
    dashboardLabel: "System Overview Dashboard",
    description: "Oversees role visibility, workflow rules and system health.",
  },
};
