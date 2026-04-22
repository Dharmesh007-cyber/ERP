import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  FileText,
  GitBranch,
  LayoutGrid,
  ShieldCheck,
} from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { EmptyState } from "../components/shared/EmptyState";
import { MilestoneTracker } from "../components/shared/MilestoneTracker";
import { RightRail } from "../components/shared/RightRail";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { lcMilestones, useLCStore } from "../store/lc-store";
import { useSalesOrderStore } from "../store/order-store";
import { usePaymentStore } from "../store/payment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import type { LCActivity, LCMilestone, TimelineEvent } from "../types/domain";

type LCTab = "overview" | "milestones" | "documents" | "amendments" | "alerts";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "milestones", label: "Milestones", icon: ShieldCheck },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "amendments", label: "Amendments", icon: GitBranch },
  { id: "alerts", label: "Alerts", icon: AlertTriangle },
] as const;

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";
const primaryButtonClass = "rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800";
const secondaryButtonClass =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-fin-01";
}

function lcActivityToTimeline(activity: LCActivity, users: { id: string; name: string }[]): TimelineEvent {
  return {
    id: activity.id,
    title: activity.title,
    description: activity.description,
    timestamp: activity.timestamp,
    actor: users.find((user) => user.id === activity.actorId)?.name ?? "System",
    visibleTo: ["finance_team", "logistics_team", "admin", "sales_manager", "sales_head"],
  };
}

export function LCDetailPage() {
  const navigate = useNavigate();
  const { lcId } = useParams();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<LCTab>("overview");
  const [milestonePanelOpen, setMilestonePanelOpen] = useState(false);
  const [nextMilestone, setNextMilestone] = useState<LCMilestone>("LC Received");
  const [amendmentText, setAmendmentText] = useState("Updated LC terms requested.");
  const [reminderText, setReminderText] = useState("Reminder sent for pending LC checklist items.");
  const [message, setMessage] = useState("");

  const currentRole = useDemoStore((state) => state.currentRole);
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const { salesOrders } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
  }));
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({
    proformaInvoices: state.proformaInvoices,
  }));
  const { payments } = usePaymentStore((state) => ({
    payments: state.payments,
  }));
  const {
    lcCases,
    lcActivities,
    updateMilestone,
    addAmendment,
    markChecklistItemReady,
    triggerReminder,
    generateLCPack,
  } = useLCStore((state) => ({
    lcCases: state.lcCases,
    lcActivities: state.lcActivities,
    updateMilestone: state.updateMilestone,
    addAmendment: state.addAmendment,
    markChecklistItemReady: state.markChecklistItemReady,
    triggerReminder: state.triggerReminder,
    generateLCPack: state.generateLCPack,
  }));

  const actorId = actorIdForRole(currentRole, users);
  const lcCase = lcCases.find((item) => item.id === lcId);
  const workflowOrder = useMemo(() => {
    if (!workflowModeEnabled) {
      return undefined;
    }
    const candidate = searchParams.get("orderId") ?? workflowOrderId;
    if (!candidate) {
      return undefined;
    }
    const normalizedCandidate = candidate.toLowerCase();
    return salesOrders.find(
      (order) => order.id.toLowerCase() === normalizedCandidate || order.orderNo.toLowerCase() === normalizedCandidate,
    );
  }, [salesOrders, searchParams, workflowModeEnabled, workflowOrderId]);

  const payment = lcCase ? payments.find((item) => item.id === lcCase.paymentId) : undefined;
  const pi = lcCase ? proformaInvoices.find((item) => item.id === lcCase.piId) : undefined;
  const customer = lcCase ? customers.find((item) => item.id === lcCase.customerId) : undefined;
  const linkedOrder =
    lcCase && lcCase.orderId
      ? salesOrders.find((order) => order.id === lcCase.orderId)
      : lcCase
        ? salesOrders.find((order) => order.paymentId === lcCase.paymentId || order.piId === lcCase.piId)
        : undefined;
  const withOrderContext = (path: string) => {
    if (!workflowOrder || /[?&]orderId=/.test(path)) {
      return path;
    }
    return `${path}${path.includes("?") ? "&" : "?"}orderId=${workflowOrder.id}`;
  };
  const lcMatchesWorkflowOrder = Boolean(
    !workflowOrder ||
      !lcCase ||
      lcCase.orderId === workflowOrder.id ||
      lcCase.paymentId === workflowOrder.paymentId ||
      lcCase.piId === workflowOrder.piId,
  );

  const timelineEvents = useMemo(
    () =>
      lcActivities
        .filter((activity) => activity.lcId === lcId)
        .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
        .map((activity) => lcActivityToTimeline(activity, users)),
    [lcActivities, lcId, users],
  );

  if (!lcCase) {
    return (
      <EmptyState
        title="LC case not found"
        description="This LC case may not exist in the current demo state."
        cta={
          <button className={iconButtonPrimaryClass} onClick={() => navigate("/lc")} title="Back to LC list" aria-label="Back to LC list">
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />
    );
  }

  const readyChecklistCount = lcCase.checklistItems.filter((item) => item.status === "Ready").length;
  const unresolvedAlerts = lcCase.alerts.filter((alert) => !alert.resolved).length;

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
              <Link className="hover:text-slate-700" to={withOrderContext("/lc")}>
                Letter of Credit
              </Link>
              <span>/</span>
            </nav>
            <h1 className="text-lg font-semibold leading-tight text-slate-900 sm:text-xl">{lcCase.lcNo}</h1>
            <StatusBadge status={lcCase.milestone} />
            <StatusBadge status={`${lcCase.utilization}% Utilized`} />
            <StatusBadge status={unresolvedAlerts ? "Pending" : "Closed"} />
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            {customer?.displayName ?? "Unknown Customer"} | {lcCase.issuingBank}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button className={iconButtonClass} onClick={() => navigate(-1)} title="Back" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          {payment ? (
            <button
              className={iconButtonClass}
              onClick={() => navigate(withOrderContext(`/payments/${payment.id}`))}
              title="Open linked payment"
              aria-label="Open linked payment"
            >
              <ArrowUpRight className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </section>

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}
      {!lcMatchesWorkflowOrder && workflowOrder ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Workflow sanity check: this LC case is not linked to order {workflowOrder.orderNo}.{" "}
          <button
            className="font-medium text-amber-900 underline"
            onClick={() =>
              navigate(
                workflowOrder.paymentId
                  ? `/lc?paymentId=${workflowOrder.paymentId}&orderId=${workflowOrder.id}`
                  : `/lc?orderId=${workflowOrder.id}`,
              )
            }
          >
            Open linked LC context
          </button>
          .
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <section className="space-y-4">
          <section className="rounded-xl border border-slate-200 bg-white p-2 shadow-panel">
            <div className="flex flex-wrap gap-2">
              {tabs.map((tab) => {
                const TabIcon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      activeTab === tab.id
                        ? "bg-slate-900 text-white"
                        : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                    }`}
                    onClick={() => setActiveTab(tab.id)}
                    title={tab.label}
                    aria-label={tab.label}
                  >
                    <TabIcon className="h-4 w-4" />
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {activeTab === "overview" ? (
            <div className="space-y-4">
              <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">Workflow Actions</h2>
                    <p className="mt-1 text-sm text-slate-600">Keep milestone control, amendments, reminders, and document-pack actions here.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      className={primaryButtonClass}
                      onClick={() => {
                        setNextMilestone(lcCase.milestone);
                        setMilestonePanelOpen(true);
                      }}
                    >
                      Update Milestone
                    </button>
                    <button
                      className={secondaryButtonClass}
                      onClick={() => {
                        addAmendment(lcCase.id, actorId, amendmentText);
                        setMessage("Amendment entry added.");
                        setActiveTab("amendments");
                      }}
                    >
                      Add Amendment
                    </button>
                    <button
                      className={secondaryButtonClass}
                      onClick={() => {
                        triggerReminder(lcCase.id, actorId, reminderText);
                        setMessage("Reminder triggered.");
                        setActiveTab("alerts");
                      }}
                    >
                      Trigger Reminder
                    </button>
                    <button
                      className={primaryButtonClass}
                      onClick={() => {
                        generateLCPack(lcCase.id, actorId);
                        setMessage("LC document pack generated.");
                        setActiveTab("documents");
                      }}
                    >
                      Generate LC Pack
                    </button>
                  </div>
                </div>
              </section>

              <SummaryPanel
                title="LC Case Overview"
                items={[
                  { label: "LC Number", value: lcCase.lcNo },
                  { label: "Bank LC Ref", value: lcCase.referenceDetails?.lcNumber ?? "Not provided" },
                  { label: "SWIFT Ref", value: lcCase.referenceDetails?.swiftRef ?? "Not provided" },
                  { label: "Issue Date", value: lcCase.referenceDetails?.issueDate ?? "Not provided" },
                  { label: "Confirmed On", value: lcCase.referenceDetails?.confirmedDate ?? "Not provided" },
                  { label: "Issuing Bank", value: lcCase.issuingBank },
                  { label: "Payment Ref", value: lcCase.paymentRef },
                  { label: "Linked PI", value: pi?.piNo ?? "N/A" },
                  { label: "Expiry Date", value: lcCase.expiryDate },
                  { label: "Milestone", value: lcCase.milestone },
                  { label: "Amount", value: `${lcCase.currency} ${lcCase.amount.toLocaleString()}` },
                  { label: "Available Balance", value: `${lcCase.currency} ${lcCase.availableBalance.toLocaleString()}` },
                  { label: "LC Copy", value: lcCase.referenceDetails?.lcCopyFile ?? "Not provided" },
                  { label: "SWIFT Copy", value: lcCase.referenceDetails?.swiftCopyFile ?? "Not provided" },
                  { label: "Terms", value: lcCase.terms },
                ]}
              />
            </div>
          ) : null}

          {activeTab === "milestones" ? (
            <section className="space-y-4">
              <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                <h2 className="text-base font-semibold text-slate-900">Milestone Progression</h2>
                <div className="mt-3">
                  <MilestoneTracker steps={lcMilestones} current={lcCase.milestone} />
                </div>
              </section>
              <ActivityTimeline events={timelineEvents} />
            </section>
          ) : null}

          {activeTab === "documents" ? (
            <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Document Checklist</h2>
                  <p className="mt-1 text-sm text-slate-600">Track each required LC document until the full documentary pack is ready.</p>
                </div>
                <button
                  className={secondaryButtonClass}
                  onClick={() => {
                    generateLCPack(lcCase.id, actorId);
                    setMessage("LC document pack generated.");
                  }}
                >
                  Generate LC Pack
                </button>
              </div>
              <div className="mt-3 space-y-2">
                {lcCase.checklistItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-2">
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-slate-900">{item.label}</p>
                      <p className="text-xs text-slate-600">Due {item.dueDate}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={item.status} />
                      {item.status !== "Ready" ? (
                        <button
                          className={secondaryButtonClass}
                          onClick={() => {
                            markChecklistItemReady(lcCase.id, item.id, actorId);
                            setMessage(`${item.label} marked ready.`);
                          }}
                        >
                          Mark Ready
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {activeTab === "amendments" ? (
            <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <h2 className="text-base font-semibold text-slate-900">Amendment History</h2>
              <div className="mt-3 space-y-2">
                {lcCase.amendments.map((amendment) => (
                  <div key={amendment.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2">
                    <p className="text-sm font-medium text-slate-900">{amendment.summary}</p>
                    <p className="mt-1 text-xs text-slate-600">
                      {amendment.date} | Requested by {users.find((user) => user.id === amendment.requestedBy)?.name ?? amendment.requestedBy}
                    </p>
                    <div className="mt-1">
                      <StatusBadge status={amendment.status} />
                    </div>
                  </div>
                ))}
                {!lcCase.amendments.length ? <p className="text-xs text-slate-500">No amendments recorded yet.</p> : null}
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm"
                  value={amendmentText}
                  onChange={(event) => setAmendmentText(event.target.value)}
                />
                <button
                  className={primaryButtonClass}
                  onClick={() => {
                    addAmendment(lcCase.id, actorId, amendmentText);
                    setMessage("Amendment entry added.");
                  }}
                >
                  Add
                </button>
              </div>
            </section>
          ) : null}

          {activeTab === "alerts" ? (
            <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <h2 className="text-base font-semibold text-slate-900">Alerts</h2>
              <div className="mt-3 space-y-2">
                {lcCase.alerts.map((alert) => (
                  <div key={alert.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-900">{alert.title}</p>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={alert.severity} />
                        <StatusBadge status={alert.resolved ? "Closed" : "Pending"} />
                      </div>
                    </div>
                    <p className="mt-1 text-sm text-slate-700">{alert.message}</p>
                    <p className="mt-1 text-xs text-slate-600">Due {alert.dueDate}</p>
                  </div>
                ))}
                {!lcCase.alerts.length ? <p className="text-xs text-slate-500">No active alerts.</p> : null}
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm"
                  value={reminderText}
                  onChange={(event) => setReminderText(event.target.value)}
                />
                <button
                  className={secondaryButtonClass}
                  onClick={() => {
                    triggerReminder(lcCase.id, actorId, reminderText);
                    setMessage("Reminder triggered.");
                  }}
                >
                  Trigger
                </button>
              </div>
            </section>
          ) : null}
        </section>

        <RightRail title="Linked Context">
          <div className="space-y-2 text-sm">
            <p className="font-medium text-slate-900">Linked Payment: {payment?.paymentRef ?? "N/A"}</p>
            <p className="text-slate-700">Linked PI: {pi?.piNo ?? "N/A"}</p>
            <p className="text-slate-700">LC Ref: {lcCase.referenceDetails?.lcNumber ?? "N/A"}</p>
            <p className="text-slate-700">Customer: {customer?.displayName ?? "N/A"}</p>
            <p className="text-slate-700">Checklist Ready: {readyChecklistCount}/{lcCase.checklistItems.length}</p>
          </div>
          <div className="border-t border-slate-200 pt-3">
            <p className="text-sm font-medium text-slate-900">Linked Records</p>
            <div className="mt-2 space-y-2">
              {payment ? (
                <Link
                  className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  to={withOrderContext(`/payments/${payment.id}`)}
                >
                  Open Linked Payment
                </Link>
              ) : null}
              {pi ? (
                <Link
                  className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  to={withOrderContext(`/proforma-invoices/${pi.id}`)}
                >
                  Open Linked PI
                </Link>
              ) : null}
              <Link
                className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                to={linkedOrder ? withOrderContext(`/orders/${linkedOrder.id}`) : withOrderContext("/orders")}
              >
                Open Linked Order
              </Link>
              <Link
                className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                to={linkedOrder ? withOrderContext(`/shipments?orderId=${linkedOrder.id}`) : withOrderContext("/shipments")}
              >
                Open Linked Shipment
              </Link>
            </div>
          </div>
        </RightRail>
      </div>

      <SlidePanel open={milestonePanelOpen} title="Update LC Milestone" onClose={() => setMilestonePanelOpen(false)}>
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Milestone</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={nextMilestone}
              onChange={(event) => setNextMilestone(event.target.value as LCMilestone)}
            >
              {lcMilestones.map((milestone) => (
                <option key={milestone} value={milestone}>
                  {milestone}
                </option>
              ))}
            </select>
          </label>
          <div className="flex justify-end gap-2">
            <button
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              onClick={() => setMilestonePanelOpen(false)}
            >
              Cancel
            </button>
            <button
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
              onClick={() => {
                updateMilestone(lcCase.id, nextMilestone, actorId);
                setMilestonePanelOpen(false);
                setMessage(`Milestone updated to ${nextMilestone}.`);
              }}
            >
              Update
            </button>
          </div>
        </div>
      </SlidePanel>
    </div>
  );
}
