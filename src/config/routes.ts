import { matchPath } from "react-router-dom";

import { allRoles } from "./roles";
import { useAdminStore } from "../store/admin-store";
import type { DemoRole, RouteSection } from "../types/domain";

export interface AppRoute {
  path: string;
  title: string;
  section: RouteSection;
  roles: DemoRole[];
  sidebar: boolean;
  description: string;
}

export interface SidebarGroup {
  id: string;
  label: string;
  progression: boolean;
  routes: AppRoute[];
}

const salesRoles: DemoRole[] = ["sales_manager", "sales_head"];
const financeRoles: DemoRole[] = ["finance_team", "admin"];
const operationsRoles: DemoRole[] = ["operations_team", "admin"];
const salesAndFinanceRoles: DemoRole[] = ["sales_manager", "sales_head", "finance_team", "admin"];
const docsAndFinanceRoles: DemoRole[] = [
  "logistics_team",
  "finance_team",
  "sales_manager",
  "sales_head",
  "admin",
];
const procurementRoles: DemoRole[] = ["sales_manager", "sales_head", "finance_team", "logistics_team", "operations_team", "admin"];

export const appRoutes: AppRoute[] = [
  {
    path: "/dashboard",
    title: "Dashboard",
    section: "home",
    roles: allRoles,
    sidebar: true,
    description: "Role-aware KPIs, pending actions and recent activity.",
  },
  {
    path: "/approvals",
    title: "Approval Inbox",
    section: "home",
    roles: ["sales_head", "finance_team", "admin"],
    sidebar: true,
    description: "Cross-module pending approvals and decision context.",
  },
  {
    path: "/workflow",
    title: "Workflow Control Tower",
    section: "home",
    roles: allRoles,
    sidebar: true,
    description: "End-to-end stage map, ownership and handoff checkpoints.",
  },
  {
    path: "/crm/customers",
    title: "Customers",
    section: "sales",
    roles: ["sales_manager", "sales_head", "admin"],
    sidebar: true,
    description: "Customer accounts, ownership and commercial profile.",
  },
  {
    path: "/crm/customers/new",
    title: "New Customer",
    section: "sales",
    roles: ["sales_manager", "sales_head", "admin"],
    sidebar: false,
    description: "Create a new customer with intake profile and enquiry context.",
  },
  {
    path: "/crm/customers/:customerId",
    title: "Customer Detail",
    section: "sales",
    roles: ["sales_manager", "sales_head", "admin"],
    sidebar: false,
    description: "Customer summary, compliance and interactions.",
  },
  {
    path: "/crm/leads",
    title: "Leads",
    section: "sales",
    roles: salesRoles,
    sidebar: true,
    description: "Lead pipeline, follow-up and qualification workflow.",
  },
  {
    path: "/crm/leads/:leadId",
    title: "Lead Detail",
    section: "sales",
    roles: salesRoles,
    sidebar: false,
    description: "Lead timeline, ownership and conversion status.",
  },
  {
    path: "/products/catalog",
    title: "Product Catalog",
    section: "sales",
    roles: [...salesRoles, "finance_team", "admin"],
    sidebar: true,
    description: "SKU master and commercial product metadata.",
  },
  {
    path: "/products/catalog/new",
    title: "New Product",
    section: "sales",
    roles: [...salesRoles, "finance_team", "admin"],
    sidebar: false,
    description: "Create SKU master record for use across workflows.",
  },
  {
    path: "/products/pricing",
    title: "Pricing Rules",
    section: "sales",
    roles: ["sales_head", "finance_team", "admin"],
    sidebar: true,
    description: "Customer/tier pricing rules and currency configuration.",
  },
  {
    path: "/products/pricing/new",
    title: "New Pricing Rule",
    section: "sales",
    roles: ["sales_head", "finance_team", "admin"],
    sidebar: false,
    description: "Create a new pricing contract rule.",
  },
  {
    path: "/quotes",
    title: "Quotations",
    section: "sales",
    roles: salesAndFinanceRoles,
    sidebar: true,
    description: "Quote list with status and revisions.",
  },
  {
    path: "/quotes/new",
    title: "New Quote",
    section: "sales",
    roles: ["sales_manager"],
    sidebar: false,
    description: "Quote builder for draft and revisions.",
  },
  {
    path: "/quotes/:quoteId",
    title: "Quote Detail",
    section: "sales",
    roles: salesAndFinanceRoles,
    sidebar: false,
    description: "Quote header, line items and approval flow.",
  },
  {
    path: "/proforma-invoices",
    title: "Proforma Invoices",
    section: "sales",
    roles: salesAndFinanceRoles,
    sidebar: true,
    description: "PI register and status monitoring.",
  },
  {
    path: "/proforma-invoices/new",
    title: "New Proforma Invoice",
    section: "sales",
    roles: salesAndFinanceRoles,
    sidebar: false,
    description: "Create PI from approved quote context.",
  },
  {
    path: "/proforma-invoices/:piId",
    title: "PI Detail",
    section: "sales",
    roles: salesAndFinanceRoles,
    sidebar: false,
    description: "PI summary, charges and acceptance lifecycle.",
  },
  {
    path: "/payments",
    title: "Payments",
    section: "finance",
    roles: financeRoles,
    sidebar: true,
    description: "Payment register, proof metadata and reconciliation.",
  },
  {
    path: "/payments/new",
    title: "New Payment",
    section: "finance",
    roles: financeRoles,
    sidebar: false,
    description: "Record a payment against a proforma invoice.",
  },
  {
    path: "/payments/:paymentId",
    title: "Payment Detail",
    section: "finance",
    roles: financeRoles,
    sidebar: false,
    description: "Instrument detail, amount and reconciliation state.",
  },
  {
    path: "/lc",
    title: "Letter of Credit",
    section: "finance",
    roles: ["finance_team", "logistics_team", "admin"],
    sidebar: true,
    description: "LC case monitoring and milestone tracking.",
  },
  {
    path: "/lc/new",
    title: "New LC Case",
    section: "finance",
    roles: ["finance_team", "logistics_team", "admin"],
    sidebar: false,
    description: "Create a new LC case linked to payment context.",
  },
  {
    path: "/lc/:lcId",
    title: "LC Detail",
    section: "finance",
    roles: ["finance_team", "logistics_team", "admin"],
    sidebar: false,
    description: "LC tabs for overview, docs and amendment events.",
  },
  {
    path: "/acknowledgements",
    title: "Receipt Acknowledgements",
    section: "finance",
    roles: ["finance_team", "admin"],
    sidebar: true,
    description: "Acknowledgement list with approval and dispatch status.",
  },
  {
    path: "/acknowledgements/new",
    title: "New Receipt Acknowledgement",
    section: "finance",
    roles: ["finance_team", "admin"],
    sidebar: false,
    description: "Generate a receipt acknowledgement from a posted payment.",
  },
  {
    path: "/acknowledgements/:ackId",
    title: "Acknowledgement Detail",
    section: "finance",
    roles: ["finance_team", "admin"],
    sidebar: false,
    description: "Generate, approve, email and sync acknowledgement records.",
  },
  {
    path: "/orders",
    title: "Orders",
    section: "finance",
    roles: [...salesAndFinanceRoles, "operations_team"],
    sidebar: true,
    description: "Order review, approvals and release readiness.",
  },
  {
    path: "/orders/new",
    title: "New Order",
    section: "finance",
    roles: ["sales_manager", "sales_head", "finance_team", "admin"],
    sidebar: false,
    description: "Create order from accepted PI/payment context.",
  },
  {
    path: "/orders/:orderId",
    title: "Order Detail",
    section: "finance",
    roles: [...salesAndFinanceRoles, "operations_team"],
    sidebar: false,
    description: "Risk checks, approval rail and release checkpoints.",
  },
  {
    path: "/vendor-po",
    title: "Vendor PO",
    section: "execution",
    roles: procurementRoles,
    sidebar: true,
    description: "Vendor purchase order register linked to sales orders.",
  },
  {
    path: "/vendor-po/new",
    title: "New Vendor PO",
    section: "execution",
    roles: procurementRoles,
    sidebar: false,
    description: "Capture supplier, packing and shipment route details.",
  },
  {
    path: "/vendor-po/:vendorPoId",
    title: "Vendor PO Detail",
    section: "execution",
    roles: procurementRoles,
    sidebar: false,
    description: "Vendor PO line details and procurement checkpoints.",
  },
  {
    path: "/vendor-payments",
    title: "Vendor Payments",
    section: "execution",
    roles: procurementRoles,
    sidebar: true,
    description: "Supplier payment register with references and reconciliation state.",
  },
  {
    path: "/vendor-payments/new",
    title: "New Vendor Payment",
    section: "execution",
    roles: procurementRoles,
    sidebar: false,
    description: "Capture vendor payment mode, reference and proof metadata.",
  },
  {
    path: "/vendor-payments/:vendorPaymentId",
    title: "Vendor Payment Detail",
    section: "execution",
    roles: procurementRoles,
    sidebar: false,
    description: "Vendor payment detail and linked procurement references.",
  },
  {
    path: "/fulfilment",
    title: "Dispatch Planning",
    section: "execution",
    roles: operationsRoles,
    sidebar: true,
    description: "Orders awaiting reserve, production, packing, and shipment planning actions.",
  },
  {
    path: "/fulfilment/:orderId",
    title: "Dispatch Planning Workspace",
    section: "execution",
    roles: operationsRoles,
    sidebar: false,
    description: "Line availability, reservation and dispatch ETA workspace.",
  },
  {
    path: "/shipments",
    title: "Shipments",
    section: "execution",
    roles: ["logistics_team", "operations_team", "admin"],
    sidebar: true,
    description: "Shipment register with milestones and tracking references.",
  },
  {
    path: "/shipments/new",
    title: "New Shipment",
    section: "execution",
    roles: ["logistics_team", "operations_team", "admin"],
    sidebar: false,
    description: "Shipment creation from released orders.",
  },
  {
    path: "/shipments/:shipmentId",
    title: "Shipment Detail",
    section: "execution",
    roles: ["logistics_team", "operations_team", "admin"],
    sidebar: false,
    description: "Tracking IDs, partner details and closure timeline.",
  },
  {
    path: "/vessel-tracker",
    title: "Vessel Tracker",
    section: "execution",
    roles: ["logistics_team", "operations_team", "sales_manager", "sales_head", "finance_team", "admin"],
    sidebar: true,
    description: "Dedicated movement tracker with route and live milestone feed.",
  },
  {
    path: "/documents",
    title: "Post-Shipment Documents",
    section: "documentation",
    roles: docsAndFinanceRoles,
    sidebar: true,
    description: "Document checklist, approvals and distribution queue.",
  },
  {
    path: "/documents/:shipmentId",
    title: "Shipment Document Pack",
    section: "documentation",
    roles: docsAndFinanceRoles,
    sidebar: false,
    description: "Versioned shipment document cards and sign-off status.",
  },
  {
    path: "/commercial-invoices",
    title: "Commercial Invoices",
    section: "documentation",
    roles: docsAndFinanceRoles,
    sidebar: true,
    description: "Commercial invoice register and shipment-linked detail view.",
  },
  {
    path: "/commercial-invoices/:invoiceId",
    title: "Commercial Invoice Detail",
    section: "documentation",
    roles: docsAndFinanceRoles,
    sidebar: false,
    description: "Invoice lines, terms and export-ready commercial details.",
  },
  {
    path: "/archive",
    title: "Archive & Audit",
    section: "documentation",
    roles: docsAndFinanceRoles,
    sidebar: true,
    description: "Search across archived records and evidence trail.",
  },
  {
    path: "/archive/:itemId",
    title: "Archive Item Detail",
    section: "documentation",
    roles: docsAndFinanceRoles,
    sidebar: false,
    description: "Hierarchy path and immutable audit event timeline.",
  },
  {
    path: "/audit/sales",
    title: "Sales Audit",
    section: "documentation",
    roles: docsAndFinanceRoles,
    sidebar: true,
    description: "Audit events for leads, quotes and sales orders.",
  },
  {
    path: "/audit/finance",
    title: "Finance Audit",
    section: "documentation",
    roles: docsAndFinanceRoles,
    sidebar: true,
    description: "Audit events for payments, LC cases and acknowledgements.",
  },
  {
    path: "/audit/documentation",
    title: "Documentation Audit",
    section: "documentation",
    roles: docsAndFinanceRoles,
    sidebar: true,
    description: "Audit events for document packs and archive operations.",
  },
  {
    path: "/reports",
    title: "Reports & Dashboards",
    section: "insights",
    roles: allRoles,
    sidebar: true,
    description: "Role tabs, report cards and KPI drill-downs.",
  },
  {
    path: "/reports/customer-history",
    title: "Customer Sales History",
    section: "insights",
    roles: ["sales_manager", "sales_head", "finance_team", "admin"],
    sidebar: false,
    description: "Customer trend and transaction-level history view.",
  },
  {
    path: "/reports/enquiries",
    title: "Sales Enquiry Report",
    section: "insights",
    roles: allRoles,
    sidebar: false,
    description: "Enquiry register with stage and follow-up breakdown.",
  },
  {
    path: "/reports/vessels",
    title: "Vessel Information Report",
    section: "insights",
    roles: allRoles,
    sidebar: false,
    description: "Shipment movement and ETA report by vessel/mode.",
  },
  {
    path: "/reports/enquiry-rejections",
    title: "Enquiry Rejection Report",
    section: "insights",
    roles: allRoles,
    sidebar: false,
    description: "Dormant or dropped enquiries with reasons and ownership.",
  },
  {
    path: "/reports/enquiry-trend",
    title: "Monthly Enquiry Trend",
    section: "insights",
    roles: allRoles,
    sidebar: false,
    description: "Monthly trend of enquiry volume, quality and conversion.",
  },
  {
    path: "/admin",
    title: "Administration",
    section: "admin",
    roles: ["admin"],
    sidebar: true,
    description: "Users, workflow rules, integrations and system health.",
  },
  {
    path: "/admin/users/new",
    title: "Create User",
    section: "admin",
    roles: ["admin"],
    sidebar: false,
    description: "Create a new admin user with role access.",
  },
  {
    path: "/admin/rules/new",
    title: "Add Approval Rule",
    section: "admin",
    roles: ["admin"],
    sidebar: false,
    description: "Add a new approval rule used across sales workflows.",
  },
];

export const sectionLabel: Record<RouteSection, string> = {
  home: "Home",
  sales: "Sales & Commercial",
  finance: "Finance & Payments",
  execution: "Execution",
  documentation: "Documentation & Compliance",
  insights: "Insights",
  admin: "Administration",
};

export function isRoleAllowed(route: AppRoute, role: DemoRole) {
  const defaultVisible = route.roles.includes(role);
  try {
    const state = useAdminStore.getState();
    if (typeof state.isRouteVisible === "function") {
      return state.isRouteVisible(role, route.path, defaultVisible);
    }
    const override = state.routeVisibilityOverrides?.[`${role}::${route.path}`];
    if (typeof override === "boolean") {
      return override;
    }
  } catch {
    // Fallback to static route-role mapping when persisted admin state is malformed.
  }
  return defaultVisible;
}

export function getRouteByPathname(pathname: string) {
  return appRoutes.find((route) => Boolean(matchPath({ path: route.path, end: true }, pathname)));
}

export function routeLabelForPath(pathname: string) {
  return getRouteByPathname(pathname)?.title ?? "Workspace";
}

export function sidebarRoutesBySection(role: DemoRole) {
  return appRoutes.reduce<Record<RouteSection, AppRoute[]>>(
    (acc, route) => {
      if (route.sidebar && isRoleAllowed(route, role)) {
        acc[route.section].push(route);
      }
      return acc;
    },
    {
      home: [],
      sales: [],
      finance: [],
      execution: [],
      documentation: [],
      insights: [],
      admin: [],
    },
  );
}

const sidebarFlowConfig: Array<{ id: string; label: string; progression: boolean; paths: string[] }> = [
  { id: "workspace", label: "Home", progression: false, paths: ["/dashboard", "/approvals", "/workflow"] },
  {
    id: "setup",
    label: "Commercial Rules",
    progression: false,
    paths: ["/products/catalog", "/products/pricing"],
  },
  { id: "leads-customers", label: "Leads / Customers", progression: false, paths: ["/crm/leads", "/crm/customers"] },
  { id: "quotations", label: "Quotations", progression: false, paths: ["/quotes"] },
  { id: "orders", label: "Orders", progression: false, paths: ["/orders"] },
  { id: "procurement", label: "Procurement", progression: true, paths: ["/vendor-po", "/vendor-payments"] },
  { id: "proforma-invoices", label: "Proforma Invoices", progression: true, paths: ["/proforma-invoices"] },
  {
    id: "payments-lc-ack",
    label: "Payments / LC / Acknowledgements",
    progression: true,
    paths: ["/payments", "/lc", "/acknowledgements"],
  },
  { id: "fulfilment", label: "Dispatch Planning", progression: true, paths: ["/fulfilment"] },
  { id: "shipments", label: "Shipments", progression: true, paths: ["/shipments", "/vessel-tracker"] },
  { id: "documents", label: "Documents", progression: true, paths: ["/documents", "/commercial-invoices"] },
  {
    id: "archive",
    label: "Archive",
    progression: true,
    paths: ["/archive", "/audit/sales", "/audit/finance", "/audit/documentation"],
  },
  { id: "insights", label: "Insights", progression: false, paths: ["/reports"] },
  { id: "admin", label: "Administration", progression: false, paths: ["/admin"] },
];

export function sidebarRoutesByFlow(role: DemoRole): SidebarGroup[] {
  const visibleRoutes = appRoutes.filter((route) => route.sidebar && isRoleAllowed(route, role));
  const routeByPath = new Map(visibleRoutes.map((route) => [route.path, route] as const));
  const configuredPaths = new Set(sidebarFlowConfig.flatMap((group) => group.paths));

  const groups = sidebarFlowConfig
    .map<SidebarGroup>((group) => ({
      id: group.id,
      label: group.label,
      progression: group.progression,
      routes: group.paths
        .map((path) => routeByPath.get(path))
        .filter((route): route is AppRoute => Boolean(route)),
    }))
    .filter((group) => group.routes.length > 0);

  const uncategorizedRoutes = visibleRoutes.filter((route) => !configuredPaths.has(route.path));
  if (uncategorizedRoutes.length > 0) {
    groups.push({
      id: "other",
      label: "Other",
      progression: false,
      routes: uncategorizedRoutes,
    });
  }

  return groups;
}
