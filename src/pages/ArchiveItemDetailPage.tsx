import { useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Download, FileStack, LayoutGrid, MessageSquare } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { EmptyState } from "../components/shared/EmptyState";
import { RightRail } from "../components/shared/RightRail";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useDocumentArchiveStore } from "../store/document-archive-store";
import { useSalesOrderStore } from "../store/order-store";
import { useShipmentStore } from "../store/shipment-store";
import type { TimelineEvent } from "../types/domain";

type ArchiveTab = "overview" | "references" | "activity";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "references", label: "References", icon: FileStack },
  { id: "activity", label: "Activity", icon: MessageSquare },
] as const;

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";
const primaryButtonClass = "rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800";
const secondaryButtonClass =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-sales-01";
}

export function ArchiveItemDetailPage() {
  const navigate = useNavigate();
  const { itemId } = useParams();
  const [searchParams] = useSearchParams();
  const auditRef = useRef<HTMLDivElement | null>(null);

  const currentRole = useDemoStore((state) => state.currentRole);
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const users = useCrmStore((state) => state.users);
  const { salesOrders } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
  }));
  const { shipments } = useShipmentStore((state) => ({
    shipments: state.shipments,
  }));
  const { archiveItems, archiveAuditEvents, addArchiveAuditEvent } = useDocumentArchiveStore((state) => ({
    archiveItems: state.archiveItems,
    archiveAuditEvents: state.archiveAuditEvents,
    addArchiveAuditEvent: state.addArchiveAuditEvent,
  }));

  const actorId = actorIdForRole(currentRole, users);
  const archiveItem = archiveItems.find((item) => item.id === itemId);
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
  const [activeTab, setActiveTab] = useState<ArchiveTab>("overview");
  const [message, setMessage] = useState("");
  const withOrderContext = (path: string) => {
    if (!workflowOrder || /[?&]orderId=/.test(path)) {
      return path;
    }
    return `${path}${path.includes("?") ? "&" : "?"}orderId=${workflowOrder.id}`;
  };
  const linkedShipment = archiveItem
    ? shipments.find(
        (shipment) => shipment.id === archiveItem.shipmentNo || shipment.shipmentNo === archiveItem.shipmentNo,
      )
    : undefined;
  const archiveItemMatchesWorkflowOrder = Boolean(
    !workflowOrder ||
      !archiveItem ||
      archiveItem.orderNo === workflowOrder.orderNo ||
      archiveItem.searchableRefs.includes(workflowOrder.orderNo) ||
      archiveItem.searchableRefs.includes(workflowOrder.id),
  );

  const timelineEvents = useMemo<TimelineEvent[]>(
    () =>
      archiveItem
        ? archiveAuditEvents
            .filter((event) => event.archiveItemId === archiveItem.id)
            .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
            .map((event) => ({
              id: event.id,
              title: event.title,
              description: event.description,
              timestamp: event.timestamp,
              actor: users.find((user) => user.id === event.actorId)?.name ?? "System",
              visibleTo: ["logistics_team", "finance_team", "sales_manager", "sales_head", "admin"],
            }))
        : [],
    [archiveAuditEvents, archiveItem, users],
  );

  if (!archiveItem) {
    return (
      <EmptyState
        title="Archive item not found"
        description="This archive record may not exist in the current demo session."
        cta={
          <button className={iconButtonPrimaryClass} onClick={() => navigate("/archive")} title="Back to archive" aria-label="Back to archive">
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />
    );
  }

  const openRelatedRecord = () => {
    if (archiveItem.sourceRoute) {
      navigate(withOrderContext(archiveItem.sourceRoute));
      return;
    }
    setMessage("No related live route mapped for this record.");
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
              <Link className="hover:text-slate-700" to={withOrderContext("/archive")}>
                Archive
              </Link>
              <span>/</span>
            </nav>
            <h1 className="text-lg font-semibold leading-tight text-slate-900 sm:text-xl">{archiveItem.reference}</h1>
          </div>
          <p className="mt-0.5 text-sm text-slate-600">{archiveItem.path}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button className={iconButtonClass} onClick={() => navigate(-1)} title="Back" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            className={iconButtonClass}
            onClick={openRelatedRecord}
            title="Open related record"
            aria-label="Open related record"
          >
            <ArrowUpRight className="h-4 w-4" />
          </button>
          <button
            className={iconButtonPrimaryClass}
            onClick={() => {
              addArchiveAuditEvent(
                archiveItem.id,
                "Download placeholder triggered",
                "User requested archive download placeholder.",
                actorId,
              );
              setMessage("Download placeholder logged in audit trail.");
            }}
            title="Log download"
            aria-label="Log download"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </section>

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>
      ) : null}
      {!archiveItemMatchesWorkflowOrder && workflowOrder ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Workflow sanity check: this archive item is not linked to order {workflowOrder.orderNo}.{" "}
          <button
            className="font-medium text-amber-900 underline"
            onClick={() => navigate(`/archive?orderId=${workflowOrder.id}`)}
          >
            Open linked archive items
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
                    <h2 className="text-base font-semibold text-slate-900">Audit Actions</h2>
                    <p className="mt-1 text-sm text-slate-600">Keep evidence navigation and audit logging here instead of in the header.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button className={secondaryButtonClass} onClick={openRelatedRecord}>
                      Open Related Record
                    </button>
                    <button
                      className={primaryButtonClass}
                      onClick={() => auditRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                    >
                      View Audit Trail
                    </button>
                  </div>
                </div>
              </section>

              <SummaryPanel
                title="Metadata Summary"
                items={[
                  { label: "Entity Type", value: archiveItem.entityType },
                  { label: "Entity ID", value: archiveItem.entityId },
                  { label: "Reference", value: archiveItem.reference },
                  { label: "Customer", value: archiveItem.customer },
                  { label: "Year", value: archiveItem.year },
                  { label: "Order No", value: archiveItem.orderNo ?? "N/A" },
                  { label: "Shipment No", value: archiveItem.shipmentNo ?? "N/A" },
                  { label: "Updated By", value: users.find((user) => user.id === archiveItem.updatedBy)?.name ?? archiveItem.updatedBy },
                  { label: "Updated At", value: archiveItem.updatedAt },
                ]}
              />
            </div>
          ) : null}

          {activeTab === "references" ? (
            <div className="space-y-4">
              <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                <h2 className="text-base font-semibold text-slate-900">Hierarchy</h2>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-700">
                  {archiveItem.path.split("/").map((segment, index, arr) => (
                    <span key={`${segment}-${index}`}>
                      {segment}
                      {index < arr.length - 1 ? <span className="mx-1 text-slate-400">/</span> : null}
                    </span>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">Searchable References</h2>
                    <p className="mt-1 text-sm text-slate-600">Use these values to cross-search archive items or reconcile back to live records.</p>
                  </div>
                  <button
                    className={secondaryButtonClass}
                    onClick={async () => {
                      try {
                        if (navigator.clipboard?.writeText) {
                          await navigator.clipboard.writeText(archiveItem.searchableRefs.join(", "));
                          setMessage("Searchable refs copied.");
                        } else {
                          setMessage("Clipboard API unavailable in this environment.");
                        }
                      } catch {
                        setMessage("Copy failed. Clipboard permissions unavailable.");
                      }
                    }}
                  >
                    Copy References
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {archiveItem.searchableRefs.map((ref) => (
                    <span key={ref} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                      {ref}
                    </span>
                  ))}
                </div>
              </section>
            </div>
          ) : null}

          {activeTab === "activity" ? (
            <div ref={auditRef}>
              <ActivityTimeline events={timelineEvents} />
            </div>
          ) : null}
        </section>

        <RightRail title="Archive Context">
          <div className="space-y-2 text-sm">
            <p className="font-medium text-slate-900">Entity Type: {archiveItem.entityType}</p>
            <p className="text-slate-700">Reference: {archiveItem.reference}</p>
            <p className="text-slate-700">Customer: {archiveItem.customer}</p>
            <p className="text-slate-700">Year: {archiveItem.year}</p>
            <p className="text-slate-700">Audit Events: {timelineEvents.length}</p>
          </div>
          <div className="space-y-2 border-t border-slate-200 pt-3">
            {archiveItem.sourceRoute ? (
              <Link
                className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                to={withOrderContext(archiveItem.sourceRoute)}
              >
                Open Source Record
              </Link>
            ) : null}
            {linkedShipment ? (
              <Link
                className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                to={withOrderContext(`/shipments/${linkedShipment.id}`)}
              >
                Open Shipment
              </Link>
            ) : null}
            <Link
              className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              to={withOrderContext("/archive")}
            >
              Back to Archive
            </Link>
          </div>
        </RightRail>
      </div>
    </div>
  );
}
