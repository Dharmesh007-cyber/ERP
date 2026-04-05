import { useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, FileText, LayoutGrid, MessageSquare, Send } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { DocumentCard } from "../components/shared/DocumentCard";
import { EmptyState } from "../components/shared/EmptyState";
import { RightRail } from "../components/shared/RightRail";
import { StatusBadge } from "../components/shared/StatusBadge";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { requiredShipmentDocTypes, useDocumentArchiveStore } from "../store/document-archive-store";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { useSalesOrderStore } from "../store/order-store";
import { useShipmentStore } from "../store/shipment-store";
import type { ShipmentDocument, TimelineEvent } from "../types/domain";

type ChecklistFilter = "all" | "required" | "optional" | "ready" | "pending";
type DocumentPackTab = "overview" | "documents" | "distribution" | "activity";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "distribution", label: "Distribution", icon: Send },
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

function fileNameFor(docType: string) {
  return `${docType.toLowerCase().replace(/\s+/g, "-")}-${Date.now().toString().slice(-4)}.pdf`;
}

export function ShipmentDocumentPackPage() {
  const navigate = useNavigate();
  const { shipmentId } = useParams();
  const [searchParams] = useSearchParams();

  const currentRole = useDemoStore((state) => state.currentRole);
  const workflowModeEnabled = useDemoStore((state) => state.workflowModeEnabled);
  const workflowOrderId = useDemoStore((state) => state.workflowOrderId);
  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const { salesOrders } = useSalesOrderStore((state) => ({
    salesOrders: state.salesOrders,
  }));
  const { shipments } = useShipmentStore((state) => ({
    shipments: state.shipments,
  }));
  const {
    shipmentDocuments,
    shipmentDocumentActivities,
    uploadDocument,
    markReadyForApproval,
    approveDocument,
    sendDocument,
    approveShipmentPack,
    sendShipmentPack,
    ensureArchiveItemForShipment,
  } = useDocumentArchiveStore((state) => ({
    shipmentDocuments: state.shipmentDocuments,
    shipmentDocumentActivities: state.shipmentDocumentActivities,
    uploadDocument: state.uploadDocument,
    markReadyForApproval: state.markReadyForApproval,
    approveDocument: state.approveDocument,
    sendDocument: state.sendDocument,
    approveShipmentPack: state.approveShipmentPack,
    sendShipmentPack: state.sendShipmentPack,
    ensureArchiveItemForShipment: state.ensureArchiveItemForShipment,
  }));

  const actorId = actorIdForRole(currentRole, users);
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
  const shipment = shipments.find((item) => item.id === shipmentId);
  const order = shipment ? salesOrders.find((item) => item.id === shipment.orderId) : undefined;
  const customer = order ? customers.find((item) => item.id === order.customerId) : undefined;
  const documentPackMatchesWorkflowOrder = Boolean(!workflowOrder || !shipment || shipment.orderId === workflowOrder.id);

  const [activeTab, setActiveTab] = useState<DocumentPackTab>("overview");
  const [checklistFilter, setChecklistFilter] = useState<ChecklistFilter>("all");
  const [recipientInput, setRecipientInput] = useState(customer?.contactInfo.email ?? "");
  const [message, setMessage] = useState("");

  const latestMap = useMemo(
    () => (shipment ? latestByTypeMap(shipmentDocuments, shipment.id) : new Map<string, ShipmentDocument>()),
    [shipment, shipmentDocuments],
  );

  const checklistItems = useMemo(
    () =>
      requiredShipmentDocTypes.map((docType) => {
        const document = latestMap.get(docType);
        return {
          docType,
          required: true,
          document,
          status: document?.approvalStatus ?? ("Missing" as const),
        };
      }),
    [latestMap],
  );

  const visibleChecklist = useMemo(
    () =>
      checklistItems.filter((item) => {
        if (checklistFilter === "all") {
          return true;
        }
        if (checklistFilter === "required") {
          return item.required;
        }
        if (checklistFilter === "optional") {
          return !item.required;
        }
        if (checklistFilter === "ready") {
          return item.status === "Ready for Approval" || item.status === "Approved";
        }
        return item.status === "Missing" || item.status === "Draft";
      }),
    [checklistFilter, checklistItems],
  );

  const timelineEvents = useMemo<TimelineEvent[]>(
    () =>
      shipment
        ? shipmentDocumentActivities
            .filter((activity) => activity.shipmentId === shipment.id)
            .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
            .map((activity) => ({
              id: activity.id,
              title: activity.title,
              description: activity.description,
              timestamp: activity.timestamp,
              actor: users.find((user) => user.id === activity.actorId)?.name ?? "System",
              visibleTo: ["logistics_team", "finance_team", "sales_manager", "sales_head", "admin"],
            }))
        : [],
    [shipment, shipmentDocumentActivities, users],
  );

  if (!shipment || !order) {
    return (
      <EmptyState
        title="Shipment document pack unavailable"
        description="This shipment may not exist or has no linked order context."
        cta={
          <button className={iconButtonPrimaryClass} onClick={() => navigate("/documents")} title="Back to documents" aria-label="Back to documents">
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />
    );
  }
  const withOrderContext = (path: string) => {
    if (/[?&]orderId=/.test(path)) {
      return path;
    }
    return `${path}${path.includes("?") ? "&" : "?"}orderId=${order.id}`;
  };

  const uploadedCount = checklistItems.filter((item) => item.status !== "Missing").length;
  const approvedCount = checklistItems.filter((item) => item.status === "Approved").length;
  const readyCount = checklistItems.filter((item) => item.status === "Ready for Approval").length;
  const distributedCount = checklistItems.filter((item) => item.document?.distributionStatus !== "Not Sent").length;
  const recipientList = recipientInput
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  const ensureArchive = () =>
    ensureArchiveItemForShipment({
      shipmentId: shipment.id,
      shipmentNo: shipment.shipmentNo,
      orderNo: order.orderNo,
      customer: customer?.displayName ?? "Unknown Customer",
      sourceRoute: withOrderContext(`/shipments/${shipment.id}`),
      references: [shipment.shipmentNo, order.orderNo, shipment.blNo ?? "", shipment.awbNo ?? ""],
      actorId,
    });

  const uploadNextMissing = () => {
    const targetDocType = requiredShipmentDocTypes.find((docType) => !latestMap.has(docType));
    if (!targetDocType) {
      setMessage("All required document types already have a version.");
      return;
    }
    uploadDocument(shipment.id, targetDocType, fileNameFor(targetDocType), actorId);
    setMessage(`${targetDocType} uploaded.`);
    setActiveTab("documents");
  };

  const sendApprovedPackToCustomer = () => {
    sendShipmentPack(shipment.id, "Customer", actorId, recipientList);
    ensureArchive();
    setMessage("Approved documents sent to customer.");
    setActiveTab("distribution");
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
              <Link className="hover:text-slate-700" to={withOrderContext("/documents")}>
                Shipment Documents
              </Link>
              <span>/</span>
            </nav>
            <h1 className="text-lg font-semibold leading-tight text-slate-900 sm:text-xl">{shipment.shipmentNo}</h1>
            <StatusBadge status={shipment.status} />
            <StatusBadge status={`${uploadedCount}/${requiredShipmentDocTypes.length} Uploaded`} />
            <StatusBadge status={`${approvedCount}/${requiredShipmentDocTypes.length} Approved`} />
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            {customer?.displayName ?? "Unknown Customer"} | {readyCount} ready for approval
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button className={iconButtonClass} onClick={() => navigate(-1)} title="Back" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            className={iconButtonClass}
            onClick={() => navigate(withOrderContext(`/shipments/${shipment.id}`))}
            title="Open shipment detail"
            aria-label="Open shipment detail"
          >
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>
      ) : null}
      {!documentPackMatchesWorkflowOrder && workflowOrder ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Workflow sanity check: this document pack is not linked to order {workflowOrder.orderNo}.{" "}
          <button
            className="font-medium text-amber-900 underline"
            onClick={() => navigate(`/documents?orderId=${workflowOrder.id}`)}
          >
            Open linked document context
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
                    <p className="mt-1 text-sm text-slate-600">Handle pack completion, approval, and customer dispatch from here instead of the header.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {uploadedCount < requiredShipmentDocTypes.length ? (
                      <button className={secondaryButtonClass} onClick={uploadNextMissing}>
                        Upload Next Missing
                      </button>
                    ) : null}
                    {uploadedCount > 0 && approvedCount < uploadedCount ? (
                      <button
                        className={secondaryButtonClass}
                        onClick={() => {
                          approveShipmentPack(shipment.id, actorId);
                          setMessage("Document pack approved.");
                        }}
                      >
                        Approve Pack
                      </button>
                    ) : null}
                    {approvedCount > 0 ? (
                      <button className={primaryButtonClass} onClick={sendApprovedPackToCustomer}>
                        Send to Customer
                      </button>
                    ) : null}
                  </div>
                </div>
              </section>

              <SummaryPanel
                title="Pack Overview"
                items={[
                  { label: "Shipment", value: shipment.shipmentNo },
                  { label: "Order", value: order.orderNo },
                  { label: "Customer", value: customer?.displayName ?? "N/A" },
                  { label: "Uploaded", value: `${uploadedCount}/${requiredShipmentDocTypes.length}` },
                  { label: "Approved", value: `${approvedCount}/${requiredShipmentDocTypes.length}` },
                  { label: "Distributed", value: `${distributedCount}/${requiredShipmentDocTypes.length}` },
                ]}
              />

              <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                <h2 className="text-base font-semibold text-slate-900">Checklist Snapshot</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                    <p className="text-slate-500">Pending Uploads</p>
                    <p className="font-medium text-slate-900">{requiredShipmentDocTypes.length - uploadedCount}</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                    <p className="text-slate-500">Ready for Approval</p>
                    <p className="font-medium text-slate-900">{readyCount}</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                    <p className="text-slate-500">Distributed Docs</p>
                    <p className="font-medium text-slate-900">{distributedCount}</p>
                  </div>
                </div>
              </section>
            </div>
          ) : null}

          {activeTab === "documents" ? (
            <div className="grid gap-4 xl:grid-cols-[260px_1fr]">
              <section className="space-y-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Checklist</h3>
                <label className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Filter</span>
                  <select
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={checklistFilter}
                    onChange={(event) => setChecklistFilter(event.target.value as ChecklistFilter)}
                  >
                    <option value="all">All</option>
                    <option value="required">Required</option>
                    <option value="optional">Optional</option>
                    <option value="ready">Ready / Approved</option>
                    <option value="pending">Pending / Missing</option>
                  </select>
                </label>
                <ul className="space-y-2">
                  {visibleChecklist.map((item) => (
                    <li key={item.docType} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                      <p className="text-sm font-medium text-slate-900">{item.docType}</p>
                      <div className="mt-1">
                        <StatusBadge status={item.status} />
                      </div>
                    </li>
                  ))}
                  {!visibleChecklist.length ? (
                    <li className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                      No checklist items for the selected filter.
                    </li>
                  ) : null}
                </ul>
              </section>

              <section className="space-y-4">
                {requiredShipmentDocTypes.map((docType) => {
                  const document = latestMap.get(docType);
                  if (!document) {
                    return (
                      <article key={docType} className="rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2 shadow-panel">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-slate-900">{docType}</h3>
                            <p className="text-xs text-slate-500">No uploaded version yet</p>
                          </div>
                          <StatusBadge status="Missing" />
                        </div>
                        <div className="mt-3">
                          <button
                            className={secondaryButtonClass}
                            onClick={() => {
                              uploadDocument(shipment.id, docType, fileNameFor(docType), actorId);
                              setMessage(`${docType} uploaded.`);
                            }}
                          >
                            Upload Version
                          </button>
                        </div>
                      </article>
                    );
                  }

                  const uploaderName = users.find((user) => user.id === document.uploadedBy)?.name ?? "System";

                  return (
                    <DocumentCard key={document.id} document={document} uploaderName={uploaderName}>
                      <button
                        className={secondaryButtonClass}
                        onClick={() => {
                          uploadDocument(shipment.id, docType, fileNameFor(docType), actorId);
                          setMessage(`${docType} new version uploaded.`);
                        }}
                      >
                        Upload Version
                      </button>
                      <button
                        className={secondaryButtonClass}
                        onClick={() => {
                          markReadyForApproval(shipment.id, docType, actorId);
                          setMessage(`${docType} marked ready for approval.`);
                        }}
                      >
                        Mark Ready
                      </button>
                      <button
                        className={secondaryButtonClass}
                        onClick={() => {
                          approveDocument(shipment.id, docType, actorId);
                          setMessage(`${docType} approved.`);
                        }}
                      >
                        Approve
                      </button>
                      <button
                        className={primaryButtonClass}
                        onClick={() => {
                          if (document.approvalStatus !== "Approved") {
                            setMessage(`Approve ${docType} before distribution.`);
                            return;
                          }
                          sendDocument(shipment.id, docType, "Customer", actorId, recipientList);
                          ensureArchive();
                          setMessage(`${docType} sent to customer.`);
                        }}
                      >
                        Send to Customer
                      </button>
                    </DocumentCard>
                  );
                })}
              </section>
            </div>
          ) : null}

          {activeTab === "distribution" ? (
            <section className="space-y-4 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Distribution Workspace</h2>
                <p className="mt-1 text-sm text-slate-600">Keep recipient lists and outbound routing in one place after approval is complete.</p>
              </div>
              <label className="space-y-1 text-sm">
                <span className="font-medium text-slate-700">Recipients (comma separated)</span>
                <textarea
                  rows={3}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={recipientInput}
                  onChange={(event) => setRecipientInput(event.target.value)}
                />
              </label>
              <div className="grid gap-2 sm:grid-cols-3">
                <button className={primaryButtonClass} onClick={sendApprovedPackToCustomer}>
                  Send to Customer
                </button>
                <button
                  className={secondaryButtonClass}
                  onClick={() => {
                    sendShipmentPack(shipment.id, "Forwarder", actorId, recipientList);
                    ensureArchive();
                    setMessage("Approved documents sent to forwarder.");
                  }}
                >
                  Send to Forwarder
                </button>
                <button
                  className={secondaryButtonClass}
                  onClick={() => {
                    sendShipmentPack(shipment.id, "Internal", actorId, recipientList);
                    ensureArchive();
                    setMessage("Approved documents shared internally.");
                  }}
                >
                  Send Internal
                </button>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                Archive sync runs automatically whenever approved documents are distributed.
              </div>
            </section>
          ) : null}

          {activeTab === "activity" ? <ActivityTimeline events={timelineEvents} /> : null}
        </section>

        <RightRail title="Pack Context">
          <div className="space-y-2 text-sm">
            <p className="font-medium text-slate-900">Shipment: {shipment.shipmentNo}</p>
            <p className="text-slate-700">Order: {order.orderNo}</p>
            <p className="text-slate-700">Customer: {customer?.displayName ?? "N/A"}</p>
            <p className="text-slate-700">Uploaded Versions: {uploadedCount}</p>
            <p className="text-slate-700">Approved Versions: {approvedCount}</p>
            <p className="text-slate-700">Recipients: {recipientList.length || 0}</p>
          </div>
          <div className="space-y-2 border-t border-slate-200 pt-3">
            <Link
              className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              to={withOrderContext(`/shipments/${shipment.id}`)}
            >
              Open Shipment Detail
            </Link>
            <Link
              className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              to={withOrderContext("/archive")}
            >
              Open Archive Search
            </Link>
            <Link
              className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              to={withOrderContext("/documents")}
            >
              Back to Documents Queue
            </Link>
          </div>
        </RightRail>
      </div>
    </div>
  );
}
