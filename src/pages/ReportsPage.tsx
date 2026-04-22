import { useEffect, useMemo, useState } from "react";
import { BarChart3, BriefcaseBusiness, Download, Funnel, Landmark, Settings2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { FilterBar } from "../components/shared/FilterBar";
import { KpiCard } from "../components/shared/KpiCard";
import { PageHeader } from "../components/shared/PageHeader";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
import { roleMeta } from "../config/roles";
import { requiredShipmentDocTypes, useDocumentArchiveStore } from "../store/document-archive-store";
import { useAcknowledgementStore } from "../store/ack-store";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useFulfilmentStore } from "../store/fulfilment-store";
import { useLCStore } from "../store/lc-store";
import { usePaymentStore } from "../store/payment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import { useQuoteStore } from "../store/quote-store";
import { useSalesOrderStore } from "../store/order-store";
import { useShipmentStore } from "../store/shipment-store";
import type { DashboardMetric, DemoRole, ShipmentDocument } from "../types/domain";

type ReportTabId = "executive" | "sales" | "finance" | "operations";

interface NavigableMetric {
  metric: DashboardMetric;
  route: string;
}

interface ReportCard {
  id: string;
  title: string;
  description: string;
  route: string;
  countLabel: string;
}

interface ExceptionItem {
  id: string;
  title: string;
  description: string;
  severity: "Info" | "Warning" | "Critical";
  route: string;
}

interface ReportRow {
  id: string;
  primary: string;
  secondary: string;
  value: string;
  status: string;
  route: string;
}

const tabMeta: Record<ReportTabId, { label: string; icon: typeof BarChart3 }> = {
  executive: { label: "Executive", icon: BarChart3 },
  sales: { label: "Sales", icon: BriefcaseBusiness },
  finance: { label: "Finance", icon: Landmark },
  operations: { label: "Operations", icon: Settings2 },
};

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";

function tabsForRole(role: DemoRole): ReportTabId[] {
  if (role === "sales_manager" || role === "sales_head") {
    return ["sales", "executive", "finance", "operations"];
  }
  if (role === "finance_team") {
    return ["finance", "executive", "operations", "sales"];
  }
  if (role === "operations_team" || role === "logistics_team") {
    return ["operations", "executive", "finance", "sales"];
  }
  return ["executive", "sales", "finance", "operations"];
}

function tabLabel(tab: ReportTabId) {
  return tabMeta[tab].label;
}

function sumPIAmount(pi: {
  lineItems: { amount: number }[];
  charges: { freight: number; insurance: number; taxes: number; other: number };
}) {
  const items = pi.lineItems.reduce((sum, item) => sum + item.amount, 0);
  return items + pi.charges.freight + pi.charges.insurance + pi.charges.taxes + pi.charges.other;
}

function currency(value: number) {
  return `USD ${Math.round(value).toLocaleString()}`;
}

function daysUntil(dateString: string) {
  const today = new Date();
  const target = new Date(`${dateString}T00:00:00`);
  const ms = target.getTime() - today.getTime();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

function latestByTypeMap(documents: ShipmentDocument[], shipmentId: string) {
  const map = new Map<string, ShipmentDocument>();
  documents
    .filter((document) => document.shipmentId === shipmentId)
    .forEach((document) => {
      const current = map.get(document.docType);
      if (!current || document.version > current.version) {
        map.set(document.docType, document);
      }
    });
  return map;
}

function trendDataForMetric(value: number) {
  const baseline = Math.max(1, Math.round(value * 0.8));
  return [baseline, Math.round(baseline * 1.05), Math.round(baseline * 1.1), value];
}

function chartSeriesForTab(tab: ReportTabId, metrics: NavigableMetric[]) {
  const title =
    tab === "sales"
      ? "Sales Progress"
      : tab === "finance"
        ? "Finance Pulse"
        : tab === "operations"
          ? "Execution Throughput"
          : "Executive Trend";
  return {
    title,
    labels: ["W1", "W2", "W3", "W4"],
    values: metrics.map(
      (item) => trendDataForMetric(Number(String(item.metric.value).replace(/[^0-9.]/g, "")) || 1).at(-1) ?? 1,
    ),
  };
}

function MiniBarChart({ title, labels, values }: { title: string; labels: string[]; values: number[] }) {
  const max = Math.max(...values, 1);
  return (
    <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">{title}</h3>
      <div className="mt-4 flex items-end gap-3">
        {values.map((value, index) => (
          <div key={`${labels[index]}-${value}`} className="flex flex-1 flex-col items-center gap-2">
            <div className="text-xs text-slate-500">{value}</div>
            <div className="flex h-24 w-full items-end rounded bg-slate-100 p-1">
              <div
                className="w-full rounded bg-slate-800 transition-all"
                style={{ height: `${Math.max(10, Math.round((value / max) * 100))}%` }}
              />
            </div>
            <div className="text-xs text-slate-500">{labels[index]}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ReportsPage() {
  const navigate = useNavigate();
  const currentRole = useDemoStore((state) => state.currentRole);

  const customers = useCrmStore((state) => state.customers);
  const leads = useCrmStore((state) => state.leads);
  const { quotes } = useQuoteStore((state) => ({ quotes: state.quotes }));
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({ proformaInvoices: state.proformaInvoices }));
  const { payments } = usePaymentStore((state) => ({ payments: state.payments }));
  const { acknowledgements } = useAcknowledgementStore((state) => ({ acknowledgements: state.acknowledgements }));
  const { lcCases } = useLCStore((state) => ({ lcCases: state.lcCases }));
  const { salesOrders } = useSalesOrderStore((state) => ({ salesOrders: state.salesOrders }));
  const { fulfilmentTasks } = useFulfilmentStore((state) => ({ fulfilmentTasks: state.fulfilmentTasks }));
  const { shipments } = useShipmentStore((state) => ({ shipments: state.shipments }));
  const { shipmentDocuments } = useDocumentArchiveStore((state) => ({
    shipmentDocuments: state.shipmentDocuments,
  }));

  const orderedTabs = useMemo(() => tabsForRole(currentRole), [currentRole]);
  const [activeTab, setActiveTab] = useState<ReportTabId>(orderedTabs[0]);
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState("90");
  const [businessUnit, setBusinessUnit] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [paymentMode, setPaymentMode] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [openReportId, setOpenReportId] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(orderedTabs[0]);
  }, [orderedTabs]);

  const orderById = useMemo(
    () =>
      salesOrders.reduce<Record<string, (typeof salesOrders)[number]>>((acc, order) => ({ ...acc, [order.id]: order }), {}),
    [salesOrders],
  );
  const customerById = useMemo(
    () => customers.reduce<Record<string, (typeof customers)[number]>>((acc, customer) => ({ ...acc, [customer.id]: customer }), {}),
    [customers],
  );
  const piById = useMemo(
    () =>
      proformaInvoices.reduce<Record<string, (typeof proformaInvoices)[number]>>((acc, pi) => ({ ...acc, [pi.id]: pi }), {}),
    [proformaInvoices],
  );

  const latestDocsByShipment = useMemo(
    () =>
      shipments.reduce<Record<string, Map<string, ShipmentDocument>>>((acc, shipment) => {
        acc[shipment.id] = latestByTypeMap(shipmentDocuments, shipment.id);
        return acc;
      }, {}),
    [shipmentDocuments, shipments],
  );

  const docsPendingApprovalCount = useMemo(
    () =>
      shipments.filter((shipment) => {
        const latest = latestDocsByShipment[shipment.id] ?? new Map<string, ShipmentDocument>();
        return requiredShipmentDocTypes.some((docType) => {
          const document = latest.get(docType);
          return !document || document.approvalStatus !== "Approved";
        });
      }).length,
    [latestDocsByShipment, shipments],
  );

  const pipelineValue = useMemo(
    () =>
      quotes
        .filter((quote) => quote.status !== "Rejected" && quote.status !== "Expired")
        .reduce((sum, quote) => sum + quote.totals.grandTotal, 0),
    [quotes],
  );
  const reconciledCollections = useMemo(
    () =>
      payments
        .filter((payment) => payment.reconciliationStatus === "Reconciled" || payment.reconciliationStatus === "Partial")
        .reduce((sum, payment) => sum + payment.amount, 0),
    [payments],
  );
  const shipmentsInProgress = useMemo(
    () => shipments.filter((shipment) => shipment.status !== "Delivered" && shipment.status !== "Closed").length,
    [shipments],
  );
  const openExceptions = useMemo(() => {
    const paymentExceptions = payments.filter((payment) => payment.reconciliationStatus === "Exception").length;
    const lcAlerts = lcCases.reduce(
      (sum, lcCase) => sum + lcCase.alerts.filter((alert) => !alert.resolved && alert.severity !== "Info").length,
      0,
    );
    const delayedShipments = shipments.filter(
      (shipment) => daysUntil(shipment.eta) < 0 && shipment.status !== "Delivered" && shipment.status !== "Closed",
    ).length;
    return paymentExceptions + lcAlerts + delayedShipments + docsPendingApprovalCount;
  }, [docsPendingApprovalCount, lcCases, payments, shipments]);

  const salesMetrics: NavigableMetric[] = useMemo(() => {
    const activeLeads = leads.filter((lead) => lead.stage !== "Converted" && lead.stage !== "Dormant").length;
    const openQuotes = quotes.filter((quote) => quote.status !== "Rejected" && quote.status !== "Expired").length;
    const conversion =
      quotes.length > 0
        ? Math.round((proformaInvoices.filter((pi) => pi.status === "Accepted").length / quotes.length) * 100)
        : 0;
    const atRisk = customers.filter((customer) => customer.status === "On Hold" || customer.status === "Compliance Review").length;

    return [
      {
        metric: { id: "r-sales-1", label: "Active Leads", value: String(activeLeads), delta: "Pipeline volume", trend: "up" },
        route: "/crm/leads",
      },
      {
        metric: { id: "r-sales-2", label: "Open Quotations", value: String(openQuotes), delta: "Commercial active", trend: "flat" },
        route: "/quotes",
      },
      {
        metric: { id: "r-sales-3", label: "PI Conversion", value: `${conversion}%`, delta: "Quote to PI", trend: "up" },
        route: "/proforma-invoices",
      },
      {
        metric: { id: "r-sales-4", label: "At-Risk Accounts", value: String(atRisk), delta: "Needs review", trend: atRisk ? "down" : "flat" },
        route: "/crm/customers",
      },
    ];
  }, [customers, leads, proformaInvoices, quotes]);

  const financeMetrics: NavigableMetric[] = useMemo(() => {
    const outstanding = proformaInvoices
      .filter((pi) => pi.status !== "Accepted")
      .reduce((sum, pi) => sum + sumPIAmount(pi), 0);
    const toReconcile = payments.filter((payment) => payment.reconciliationStatus !== "Reconciled").length;
    const lcExpiringSoon = lcCases.filter((lcCase) => daysUntil(lcCase.expiryDate) <= 15).length;
    const ackPending = acknowledgements.filter((ack) => ack.status !== "Ledger Synced").length;

    return [
      {
        metric: { id: "r-fin-1", label: "Outstanding PIs", value: currency(outstanding), delta: "Unsettled value", trend: "down" },
        route: "/proforma-invoices",
      },
      {
        metric: { id: "r-fin-2", label: "Payments to Reconcile", value: String(toReconcile), delta: "Finance queue", trend: "up" },
        route: "/payments",
      },
      {
        metric: { id: "r-fin-3", label: "LC Expiring < 15 Days", value: String(lcExpiringSoon), delta: "Urgent follow-up", trend: lcExpiringSoon ? "up" : "flat" },
        route: "/lc",
      },
      {
        metric: { id: "r-fin-4", label: "Ack Pending Dispatch", value: String(ackPending), delta: "Customer comms", trend: "down" },
        route: "/acknowledgements",
      },
    ];
  }, [acknowledgements, lcCases, payments, proformaInvoices]);

  const operationsMetrics: NavigableMetric[] = useMemo(() => {
    const awaitingAllocation = fulfilmentTasks.filter(
      (task) => task.availabilityStatus === "Awaiting Allocation" || task.availabilityStatus === "Partially Reserved",
    ).length;
    const packingOpen = fulfilmentTasks.filter((task) => task.packingRequired).length;
    const inTransit = shipments.filter((shipment) => shipment.status === "In Transit" || shipment.status === "Dispatched").length;

    return [
      {
        metric: { id: "r-op-1", label: "Orders Awaiting Allocation", value: String(awaitingAllocation), delta: "Fulfilment queue", trend: "down" },
        route: "/fulfilment",
      },
      {
        metric: { id: "r-op-2", label: "Packing Requests Open", value: String(packingOpen), delta: "Pack load", trend: "up" },
        route: "/fulfilment",
      },
      {
        metric: { id: "r-op-3", label: "Shipments In Transit", value: String(inTransit), delta: "Movement active", trend: "up" },
        route: "/shipments",
      },
      {
        metric: { id: "r-op-4", label: "Docs Pending Approval", value: String(docsPendingApprovalCount), delta: "Documentation", trend: "down" },
        route: "/documents",
      },
    ];
  }, [docsPendingApprovalCount, fulfilmentTasks, shipments]);

  const executiveMetrics: NavigableMetric[] = useMemo(
    () => [
      {
        metric: { id: "r-ex-1", label: "Pipeline Value", value: currency(pipelineValue), delta: "Active commercial", trend: "up" },
        route: "/quotes",
      },
      {
        metric: { id: "r-ex-2", label: "Reconciled Collections", value: currency(reconciledCollections), delta: "Cash realization", trend: "up" },
        route: "/payments",
      },
      {
        metric: { id: "r-ex-3", label: "Shipments In Progress", value: String(shipmentsInProgress), delta: "Execution stage", trend: "flat" },
        route: "/shipments",
      },
      {
        metric: { id: "r-ex-4", label: "Open Exceptions", value: String(openExceptions), delta: "Cross-module risk", trend: openExceptions ? "up" : "flat" },
        route: "/approvals",
      },
    ],
    [openExceptions, pipelineValue, reconciledCollections, shipmentsInProgress],
  );

  const metricsByTab: Record<ReportTabId, NavigableMetric[]> = {
    executive: executiveMetrics,
    sales: salesMetrics,
    finance: financeMetrics,
    operations: operationsMetrics,
  };

  const activeMetrics = metricsByTab[activeTab];
  const chartSeries = chartSeriesForTab(activeTab, activeMetrics);

  const reportCardsByTab = useMemo<Record<ReportTabId, ReportCard[]>>(
    () => ({
      executive: [
        {
          id: "pipeline-overview",
          title: "Pipeline Overview",
          description: "Quotes by stage and projected conversion posture.",
          route: "/quotes",
          countLabel: `${quotes.length} quotes tracked`,
        },
        {
          id: "collections-outstanding",
          title: "Collections vs Outstanding",
          description: "Payment realization compared to outstanding PI value.",
          route: "/payments",
          countLabel: `${payments.length} payment records`,
        },
        {
          id: "shipment-doc-risk",
          title: "Shipment & Documentation Risk",
          description: "In-transit and pending-doc exceptions requiring oversight.",
          route: "/shipments",
          countLabel: `${shipmentsInProgress} in progress`,
        },
      ],
      sales: [
        {
          id: "lead-pipeline",
          title: "Lead Pipeline Report",
          description: "Lead stage distribution and follow-up pressure.",
          route: "/crm/leads",
          countLabel: `${leads.length} leads`,
        },
        {
          id: "sales-enquiry-report",
          title: "Sales Enquiry Report",
          description: "Detailed enquiry list with follow-up and stage filters.",
          route: "/reports/enquiries",
          countLabel: `${leads.length} enquiries`,
        },
        {
          id: "enquiry-rejection-report",
          title: "Enquiry Rejection Report",
          description: "Dormant/drop reasons and ownership accountability.",
          route: "/reports/enquiry-rejections",
          countLabel: `${leads.filter((lead) => lead.stage === "Dormant").length} dormant enquiries`,
        },
        {
          id: "enquiry-trend-report",
          title: "Monthly Enquiry Trend",
          description: "Month-over-month enquiry intake and conversion signals.",
          route: "/reports/enquiry-trend",
          countLabel: "Monthly trend view",
        },
        {
          id: "quote-conversion",
          title: "Quote Conversion Report",
          description: "Quote to PI conversion and approval latency trend.",
          route: "/quotes",
          countLabel: `${quotes.length} quotes`,
        },
        {
          id: "customer-history",
          title: "Customer Sales History",
          description: "Account level performance with record-level drillbacks.",
          route: "/reports/customer-history",
          countLabel: `${customers.length} customers`,
        },
      ],
      finance: [
        {
          id: "outstanding-pi",
          title: "Outstanding PI Report",
          description: "Open PI exposure and status progression.",
          route: "/proforma-invoices",
          countLabel: `${proformaInvoices.length} PI records`,
        },
        {
          id: "payment-recon",
          title: "Payment Reconciliation Report",
          description: "Pending and exception reconciliation queue.",
          route: "/payments",
          countLabel: `${payments.length} payments`,
        },
        {
          id: "lc-exposure",
          title: "LC Exposure Report",
          description: "Expiring and amended LC cases requiring intervention.",
          route: "/lc",
          countLabel: `${lcCases.length} LC cases`,
        },
      ],
      operations: [
        {
          id: "fulfilment-backlog",
          title: "Fulfilment Backlog Report",
          description: "Allocation/packing backlog with priority visibility.",
          route: "/fulfilment",
          countLabel: `${fulfilmentTasks.length} fulfilment tasks`,
        },
        {
          id: "vessel-information-report",
          title: "Vessel Information Report",
          description: "Route-wise vessel and shipment movement tracking.",
          route: "/reports/vessels",
          countLabel: `${shipments.length} tracked movements`,
        },
        {
          id: "shipment-movement",
          title: "Shipment Movement Report",
          description: "Dispatch to delivery movement by partner and mode.",
          route: "/shipments",
          countLabel: `${shipments.length} shipments`,
        },
        {
          id: "docs-pending",
          title: "Documentation Pending Report",
          description: "Shipment document packs pending approval/distribution.",
          route: "/documents",
          countLabel: `${docsPendingApprovalCount} pending packs`,
        },
      ],
    }),
    [
      customers.length,
      docsPendingApprovalCount,
      fulfilmentTasks.length,
      leads,
      lcCases.length,
      payments.length,
      proformaInvoices.length,
      quotes.length,
      shipments.length,
      shipmentsInProgress,
    ],
  );

  const exceptions = useMemo<ExceptionItem[]>(() => {
    const items: ExceptionItem[] = [];

    payments
      .filter((payment) => payment.reconciliationStatus === "Exception")
      .forEach((payment) => {
        items.push({
          id: `exc-pay-${payment.id}`,
          title: `Payment Exception ${payment.paymentRef}`,
          description: "Partial approval dependency unresolved before reconciliation.",
          severity: "Critical",
          route: `/payments/${payment.id}`,
        });
      });

    lcCases.forEach((lcCase) => {
      lcCase.alerts
        .filter((alert) => !alert.resolved && alert.severity !== "Info")
        .forEach((alert) => {
          items.push({
            id: `exc-lc-${lcCase.id}-${alert.id}`,
            title: `${lcCase.lcNo} - ${alert.title}`,
            description: alert.message,
            severity: alert.severity,
            route: `/lc/${lcCase.id}`,
          });
        });
    });

    shipments
      .filter((shipment) => daysUntil(shipment.eta) < 0 && shipment.status !== "Delivered" && shipment.status !== "Closed")
      .forEach((shipment) => {
        items.push({
          id: `exc-shp-${shipment.id}`,
          title: `${shipment.shipmentNo} ETA Breach`,
          description: "Shipment ETA is overdue and movement closure is pending.",
          severity: "Warning",
          route: `/shipments/${shipment.id}`,
        });
      });

    if (docsPendingApprovalCount > 0) {
      items.push({
        id: "exc-docs-pending",
        title: "Document Approval Backlog",
        description: `${docsPendingApprovalCount} shipment pack(s) have pending required approvals.`,
        severity: "Warning",
        route: "/documents",
      });
    }

    return items.slice(0, 8);
  }, [docsPendingApprovalCount, lcCases, payments, shipments]);

  const filteredCards = useMemo(() => {
    const cards = reportCardsByTab[activeTab];
    const term = search.toLowerCase();
    return cards.filter((card) => {
      const matchesSearch = !term || card.title.toLowerCase().includes(term) || card.description.toLowerCase().includes(term);
      const matchesCustomer =
        customerFilter === "all" ||
        card.description.toLowerCase().includes((customerById[customerFilter]?.displayName ?? "").toLowerCase());
      const matchesBusinessUnit =
        businessUnit === "all" ||
        card.description.toLowerCase().includes(businessUnit.toLowerCase()) ||
        card.title.toLowerCase().includes(businessUnit.toLowerCase());
      const matchesPaymentMode =
        paymentMode === "all" ||
        card.title.toLowerCase().includes(paymentMode.toLowerCase()) ||
        card.description.toLowerCase().includes(paymentMode.toLowerCase());
      return matchesSearch && matchesCustomer && matchesBusinessUnit && matchesPaymentMode;
    });
  }, [activeTab, businessUnit, customerById, customerFilter, paymentMode, reportCardsByTab, search]);

  const filteredExceptions = useMemo(() => {
    const term = search.toLowerCase();
    return exceptions.filter(
      (item) => !term || item.title.toLowerCase().includes(term) || item.description.toLowerCase().includes(term),
    );
  }, [exceptions, search]);

  const reportDetailRows = useMemo<ReportRow[]>(() => {
    if (!openReportId) {
      return [];
    }

    if (openReportId === "pipeline-overview") {
      return quotes.slice(0, 8).map((quote) => ({
        id: quote.id,
        primary: quote.quoteNo,
        secondary: customerById[quote.customerId]?.displayName ?? "Unknown Customer",
        value: `${quote.currency} ${quote.totals.grandTotal.toLocaleString()}`,
        status: quote.status,
        route: `/quotes/${quote.id}`,
      }));
    }

    if (openReportId === "collections-outstanding") {
      return payments.slice(0, 8).map((payment) => {
        const pi = piById[payment.piId];
        return {
          id: payment.id,
          primary: payment.paymentRef,
          secondary: pi?.piNo ?? payment.piId,
          value: `${payment.currency} ${payment.amount.toLocaleString()}`,
          status: payment.reconciliationStatus,
          route: `/payments/${payment.id}`,
        };
      });
    }

    if (openReportId === "shipment-doc-risk" || openReportId === "shipment-movement") {
      return shipments.slice(0, 8).map((shipment) => ({
        id: shipment.id,
        primary: shipment.shipmentNo,
        secondary: orderById[shipment.orderId]?.orderNo ?? shipment.orderId,
        value: `${shipment.mode} - ETA ${shipment.eta}`,
        status: shipment.status,
        route: `/shipments/${shipment.id}`,
      }));
    }

    if (openReportId === "lead-pipeline") {
      return leads.slice(0, 8).map((lead) => ({
        id: lead.id,
        primary: lead.companyName,
        secondary: lead.source,
        value: lead.nextFollowUp,
        status: lead.stage,
        route: `/crm/leads/${lead.id}`,
      }));
    }

    if (openReportId === "quote-conversion") {
      return proformaInvoices.slice(0, 8).map((pi) => ({
        id: pi.id,
        primary: pi.piNo,
        secondary: pi.quoteId,
        value: `${pi.currency} ${sumPIAmount(pi).toLocaleString()}`,
        status: pi.status,
        route: `/proforma-invoices/${pi.id}`,
      }));
    }

    if (openReportId === "customer-history") {
      return customers.slice(0, 8).map((customer) => ({
        id: customer.id,
        primary: customer.displayName,
        secondary: customer.country,
        value: customer.paymentTerms,
        status: customer.status,
        route: "/reports/customer-history",
      }));
    }

    if (openReportId === "outstanding-pi") {
      return proformaInvoices
        .filter((pi) => pi.status !== "Accepted")
        .slice(0, 8)
        .map((pi) => ({
          id: pi.id,
          primary: pi.piNo,
          secondary: customerById[pi.customerId]?.displayName ?? "Unknown Customer",
          value: `${pi.currency} ${sumPIAmount(pi).toLocaleString()}`,
          status: pi.status,
          route: `/proforma-invoices/${pi.id}`,
        }));
    }

    if (openReportId === "sales-enquiry-report") {
      return [
        {
          id: "detail-enquiry-report",
          primary: "Sales Enquiry Report",
          secondary: "Detailed enquiry list with follow-up ownership.",
          value: `${leads.length} enquiries available for report drill-down`,
          status: "Ready",
          route: "/reports/enquiries",
        },
      ];
    }

    if (openReportId === "enquiry-rejection-report") {
      const dormantCount = leads.filter((lead) => lead.stage === "Dormant").length;
      return [
        {
          id: "detail-enquiry-rejections",
          primary: "Enquiry Rejection Report",
          secondary: "Dormant/drop root-cause analysis view.",
          value: `${dormantCount} dormant enquiries in current dataset`,
          status: dormantCount ? "Warning" : "Info",
          route: "/reports/enquiry-rejections",
        },
      ];
    }

    if (openReportId === "enquiry-trend-report") {
      return [
        {
          id: "detail-enquiry-trend",
          primary: "Monthly Enquiry Trend",
          secondary: "Intake vs conversion by month.",
          value: "Open trend chart and monthly breakdown table",
          status: "Ready",
          route: "/reports/enquiry-trend",
        },
      ];
    }

    if (openReportId === "vessel-information-report") {
      return [
        {
          id: "detail-vessel-info",
          primary: "Vessel Information Report",
          secondary: "Movement status by shipment, mode and ETA.",
          value: `${shipments.length} shipment rows available`,
          status: "Ready",
          route: "/reports/vessels",
        },
      ];
    }

    if (openReportId === "payment-recon") {
      return payments.slice(0, 8).map((payment) => ({
        id: payment.id,
        primary: payment.paymentRef,
        secondary: payment.instrumentType,
        value: `${payment.currency} ${payment.amount.toLocaleString()}`,
        status: payment.reconciliationStatus,
        route: `/payments/${payment.id}`,
      }));
    }

    if (openReportId === "lc-exposure") {
      return lcCases.slice(0, 8).map((lcCase) => ({
        id: lcCase.id,
        primary: lcCase.lcNo,
        secondary: lcCase.issuingBank,
        value: `${lcCase.currency} ${lcCase.amount.toLocaleString()}`,
        status: lcCase.milestone,
        route: `/lc/${lcCase.id}`,
      }));
    }

    if (openReportId === "fulfilment-backlog") {
      return fulfilmentTasks.slice(0, 8).map((task) => ({
        id: task.id,
        primary: orderById[task.orderId]?.orderNo ?? task.orderId,
        secondary: `ETA ${task.dispatchEta}`,
        value: `${task.reservedQty}% reserved`,
        status: task.availabilityStatus,
        route: `/fulfilment/${task.orderId}`,
      }));
    }

    if (openReportId === "docs-pending") {
      return shipments.slice(0, 8).map((shipment) => {
        const latest = latestDocsByShipment[shipment.id] ?? new Map<string, ShipmentDocument>();
        const missing = requiredShipmentDocTypes.filter((docType) => {
          const document = latest.get(docType);
          return !document || document.approvalStatus !== "Approved";
        }).length;
        return {
          id: shipment.id,
          primary: shipment.shipmentNo,
          secondary: orderById[shipment.orderId]?.orderNo ?? shipment.orderId,
          value: `${missing} pending required docs`,
          status: missing ? "Pending Approval" : "Approved",
          route: `/documents/${shipment.id}`,
        };
      });
    }

    return [];
  }, [
    customerById,
    customers,
    fulfilmentTasks,
    lcCases,
    leads,
    latestDocsByShipment,
    openReportId,
    orderById,
    payments,
    piById,
    proformaInvoices,
    quotes,
    shipments,
  ]);

  const activeFilterCount = useMemo(
    () =>
      Number(search.trim().length > 0) +
      Number(dateRange !== "90") +
      Number(businessUnit !== "all") +
      Number(customerFilter !== "all") +
      Number(paymentMode !== "all"),
    [businessUnit, customerFilter, dateRange, paymentMode, search],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports"
        subtitle={`Role-aware analytics workspace for ${roleMeta[currentRole].label}.`}
        secondaryActions={
          <>
            <button
              type="button"
              className={`${filtersOpen ? iconButtonPrimaryClass : iconButtonClass}`}
              onClick={() => setFiltersOpen((previous) => !previous)}
              title={`Toggle filters${activeFilterCount ? ` (${activeFilterCount} active)` : ""}`}
              aria-label={`Toggle filters${activeFilterCount ? ` (${activeFilterCount} active)` : ""}`}
            >
              <Funnel className="h-4 w-4" />
            </button>
            <button
              className={iconButtonClass}
              onClick={() => setMessage("Current report filter set saved as demo view.")}
              title="Save view"
              aria-label="Save view"
            >
              <Settings2 className="h-4 w-4" />
            </button>
          </>
        }
        primaryAction={
          <button
            className={iconButtonPrimaryClass}
            onClick={() => setMessage("Export placeholder triggered for current report scope.")}
            title="Export reports"
            aria-label="Export reports"
          >
            <Download className="h-4 w-4" />
          </button>
        }
      />

      <section className="rounded-xl border border-slate-200 bg-white p-2 shadow-panel">
        <div className="flex flex-wrap gap-2">
          {orderedTabs.map((tab) => {
            const TabIcon = tabMeta[tab].icon;
            return (
              <button
                key={tab}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  activeTab === tab ? "bg-slate-900 text-white" : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                }`}
                onClick={() => setActiveTab(tab)}
                title={tabLabel(tab)}
                aria-label={tabLabel(tab)}
              >
                <TabIcon className="h-4 w-4" />
                <span className="hidden sm:inline">{tabLabel(tab)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>
      ) : null}

      {filtersOpen ? (
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search report cards, metrics or exceptions"
          filters={[
            {
              id: "dateRange",
              label: "Date Range",
              value: dateRange,
              onChange: setDateRange,
              options: [
                { label: "Last 30 Days", value: "30" },
                { label: "Last 90 Days", value: "90" },
                { label: "Last 180 Days", value: "180" },
              ],
            },
            {
              id: "businessUnit",
              label: "Business Unit",
              value: businessUnit,
              onChange: setBusinessUnit,
              options: [
                { label: "All Units", value: "all" },
                { label: "RM", value: "RM" },
                { label: "RB", value: "RB" },
              ],
            },
            {
              id: "customer",
              label: "Customer",
              value: customerFilter,
              onChange: setCustomerFilter,
              options: [
                { label: "All Customers", value: "all" },
                ...customers.map((customer) => ({ label: customer.displayName, value: customer.id })),
              ],
            },
            {
              id: "paymentMode",
              label: "Payment Mode",
              value: paymentMode,
              onChange: setPaymentMode,
              options: [
                { label: "All Modes", value: "all" },
                { label: "TT/SWIFT", value: "TT/SWIFT" },
                { label: "LC", value: "LC" },
                { label: "CAD", value: "CAD" },
              ],
            },
          ]}
        />
      ) : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {activeMetrics.map((item) => (
          <KpiCard key={item.metric.id} metric={item.metric} onClick={() => navigate(item.route)} />
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <MiniBarChart title={chartSeries.title} labels={chartSeries.labels} values={chartSeries.values} />
        <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Recent Exceptions</h3>
          <div className="mt-3 space-y-2">
            {filteredExceptions.length ? (
              filteredExceptions.map((item) => (
                <button
                  key={item.id}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:bg-slate-100"
                  onClick={() => navigate(item.route)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900">{item.title}</p>
                    <StatusBadge status={item.severity} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{item.description}</p>
                </button>
              ))
            ) : (
              <p className="text-sm text-slate-600">No exceptions for current filters.</p>
            )}
          </div>
        </section>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Report Library</h3>
            <p className="mt-1 text-sm text-slate-600">Open the report detail drawer from the card, or jump straight to the source workspace.</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{filteredCards.length} reports</span>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filteredCards.map((card) => (
            <article key={card.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-sm font-semibold text-slate-900">{card.title}</p>
              <p className="mt-1 text-xs text-slate-600">{card.description}</p>
              <p className="mt-2 text-xs font-medium text-slate-500">{card.countLabel}</p>
              <div className="mt-3 flex gap-2">
                <button
                  className={iconButtonPrimaryClass}
                  onClick={() => setOpenReportId(card.id)}
                  title="Open report"
                  aria-label="Open report"
                >
                  <BarChart3 className="h-4 w-4" />
                </button>
                <button
                  className={iconButtonClass}
                  onClick={() => navigate(card.route)}
                  title="Open source"
                  aria-label="Open source"
                >
                  <BriefcaseBusiness className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <SlidePanel
        open={Boolean(openReportId)}
        title={openReportId ? reportCardsByTab[activeTab].find((card) => card.id === openReportId)?.title ?? "Report Detail" : "Report Detail"}
        description="Filtered detail records for selected report card."
        onClose={() => setOpenReportId(null)}
      >
        <div className="space-y-2">
          {reportDetailRows.length ? (
            reportDetailRows.map((row) => (
              <div key={row.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{row.primary}</p>
                    <p className="text-xs text-slate-600">{row.secondary}</p>
                  </div>
                  <StatusBadge status={row.status} />
                </div>
                <p className="mt-2 text-sm text-slate-700">{row.value}</p>
                <button
                  className="mt-2 rounded border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-white"
                  onClick={() => navigate(row.route)}
                >
                  Open Record
                </button>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-600">No detail rows for this report card.</p>
          )}
        </div>
      </SlidePanel>
    </div>
  );
}



