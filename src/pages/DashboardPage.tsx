import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BarChart3, BriefcaseBusiness, ClipboardList, Landmark, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { KpiCard } from "../components/shared/KpiCard";
import { PageHeader } from "../components/shared/PageHeader";
import { roleMeta } from "../config/roles";
import { appRoutes, isRoleAllowed } from "../config/routes";
import { mockService } from "../services/mock-service";
import { useDemoStore } from "../store/demo-store";
import type { DashboardMetric, DemoRole } from "../types/domain";

type DashboardFocusTab = "Executive" | "Sales" | "Finance" | "Operations";

const tabRole: Record<DashboardFocusTab, DemoRole> = {
  Executive: "admin",
  Sales: "sales_head",
  Finance: "finance_team",
  Operations: "operations_team",
};

const tabMeta: Record<DashboardFocusTab, { icon: typeof BarChart3 }> = {
  Executive: { icon: BarChart3 },
  Sales: { icon: BriefcaseBusiness },
  Finance: { icon: Landmark },
  Operations: { icon: ClipboardList },
};

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";

function tabsForRole(role: DemoRole): DashboardFocusTab[] {
  if (role === "sales_manager" || role === "sales_head") {
    return ["Sales", "Executive", "Finance", "Operations"];
  }
  if (role === "finance_team") {
    return ["Finance", "Executive", "Operations", "Sales"];
  }
  if (role === "operations_team" || role === "logistics_team") {
    return ["Operations", "Executive", "Finance", "Sales"];
  }
  return ["Executive", "Sales", "Finance", "Operations"];
}

function routeForMetric(metricLabel: string) {
  const map: Record<string, string> = {
    "Active Leads": "/crm/leads",
    "Open Quotations": "/quotes",
    "Pending Follow-ups": "/crm/leads",
    "Quote Conversion": "/reports/customer-history",
    "Pipeline Value": "/quotes",
    "Quotes Pending Approval": "/approvals",
    "Top 20 Win Rate": "/reports/customer-history",
    "At-Risk Accounts": "/crm/customers",
    "Outstanding PIs": "/proforma-invoices",
    "Payments to Reconcile": "/payments",
    "LC Expiring < 15 Days": "/lc",
    "Ack Pending Dispatch": "/acknowledgements",
    "Shipments In Transit": "/shipments",
    "Docs Pending Approval": "/documents",
    "Late ETA Risk": "/shipments",
    "Distribution SLA": "/documents",
    "Orders Awaiting Allocation": "/fulfilment",
    "Partial Reservations": "/fulfilment",
    "Packing Requests Open": "/fulfilment",
    "Dispatch ETA Adherence": "/fulfilment",
    "Users Active Today": "/admin",
    "Pending Approvals": "/approvals",
    "Integration Health": "/admin",
    "Open Exceptions": "/reports",
  };
  return map[metricLabel] ?? "/reports";
}

export function DashboardPage() {
  const navigate = useNavigate();
  const currentRole = useDemoStore((state) => state.currentRole);
  const events = mockService.getRecentActivity(currentRole);
  const orderedTabs = useMemo(() => tabsForRole(currentRole), [currentRole]);
  const [activeTab, setActiveTab] = useState<DashboardFocusTab>(orderedTabs[0]);

  useEffect(() => {
    setActiveTab(orderedTabs[0]);
  }, [orderedTabs]);

  const metrics: DashboardMetric[] = mockService.getDashboardMetrics(tabRole[activeTab]);

  const quickLinks = useMemo(
    () =>
      appRoutes
        .filter((route) => route.sidebar && route.path !== "/dashboard" && isRoleAllowed(route, currentRole))
        .slice(0, 6),
    [currentRole],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Dashboard"
        subtitle={`${roleMeta[currentRole].label} workspace focused on ${activeTab.toLowerCase()} performance.`}
        chips={
          <span className="rounded-full border border-cyan-200 bg-cyan-50 px-2 py-0.5 text-xs font-medium text-cyan-700">
            Role: {roleMeta[currentRole].label}
          </span>
        }
        secondaryActions={
          <button className={iconButtonClass} onClick={() => navigate("/reports")} title="Open reports" aria-label="Open reports">
            <BarChart3 className="h-4 w-4" />
          </button>
        }
        primaryAction={
          <button className={iconButtonPrimaryClass} onClick={() => navigate("/approvals")} title="Open approvals" aria-label="Open approvals">
            <ShieldCheck className="h-4 w-4" />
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
                title={tab}
                aria-label={tab}
              >
                <TabIcon className="h-4 w-4" />
                <span className="hidden sm:inline">{tab}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <KpiCard key={metric.id} metric={metric} onClick={() => navigate(routeForMetric(metric.label))} />
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Quick Navigation</h2>
              <p className="mt-1 text-sm text-slate-600">Jump to the most relevant workspaces for the current role focus.</p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{quickLinks.length} shortcuts</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {quickLinks.map((route) => (
              <button
                key={route.path}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3 text-left transition hover:bg-slate-100"
                onClick={() => navigate(route.path)}
              >
                <span>
                  <span className="block text-sm font-medium text-slate-900">{route.title}</span>
                  <span className="text-xs text-slate-500">{route.description}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-slate-500" />
              </button>
            ))}
          </div>
        </div>
        <ActivityTimeline events={events} />
      </section>
    </div>
  );
}
