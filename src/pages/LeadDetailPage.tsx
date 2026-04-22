import { useMemo, useState } from "react";
import { ArrowLeft, Check, ExternalLink, FileText, LayoutGrid, MessageSquare, Shield } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { EmptyState } from "../components/shared/EmptyState";
import { StatusBadge } from "../components/shared/StatusBadge";
import { interactionToTimelineEvent } from "../lib/interaction-utils";
import { useCrmStore } from "../store/crm-store";
import type { Interaction, Lead } from "../types/domain";

const todayString = () => new Date().toISOString().slice(0, 10);
const leadStages: Lead["stage"][] = ["New", "Assigned", "Contacted", "Follow-up Due", "Qualified", "Converted", "Dormant"];
const detailTabs = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "activity", label: "Activity", icon: MessageSquare },
  { id: "qualification", label: "Qualification", icon: Shield },
  { id: "notes", label: "Notes", icon: FileText },
] as const;

type LeadDetailTab = (typeof detailTabs)[number]["id"];

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";
const primaryButtonClass = "rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800";

export function LeadDetailPage() {
  const navigate = useNavigate();
  const { leadId } = useParams();
  const [activeTab, setActiveTab] = useState<LeadDetailTab>("overview");
  const [message, setMessage] = useState("");
  const [interactionType, setInteractionType] = useState<Interaction["interactionType"]>("Call");
  const [interactionSummary, setInteractionSummary] = useState("Commercial follow-up completed.");

  const { users, leads, customers, interactions, assignLeadOwner, addInteraction, moveLeadStage, updateLead, convertLeadToCustomer } =
    useCrmStore((state) => ({
      users: state.users,
      leads: state.leads,
      customers: state.customers,
      interactions: state.interactions,
      assignLeadOwner: state.assignLeadOwner,
      addInteraction: state.addInteraction,
      moveLeadStage: state.moveLeadStage,
      updateLead: state.updateLead,
      convertLeadToCustomer: state.convertLeadToCustomer,
    }));

  const lead = leads.find((item) => item.id === leadId);
  const [nextActionDate, setNextActionDate] = useState(() => lead?.nextFollowUp ?? todayString());
  const [notesDraft, setNotesDraft] = useState(() => lead?.notes ?? "");
  const enquiryProfile = lead?.enquiryProfile;

  const ownerName = lead ? users.find((user) => user.id === lead.ownerId)?.name ?? "Unassigned" : "";

  const leadInteractions = useMemo(
    () =>
      interactions
        .filter((interaction) => interaction.entityType === "lead" && interaction.entityId === leadId)
        .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)),
    [interactions, leadId],
  );

  if (!lead) {
    return (
      <EmptyState
        title="Lead not found"
        description="This lead may have been removed or converted in another demo session."
        cta={
          <button
            className={iconButtonPrimaryClass}
            onClick={() => navigate("/crm/leads")}
            title="Back to leads"
            aria-label="Back to leads"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />
    );
  }

  const convertedCustomer = lead.convertedCustomerId ? customers.find((customer) => customer.id === lead.convertedCustomerId) : undefined;
  const readinessChecks = [
    { label: "Owner assigned", done: Boolean(lead.ownerId) },
    { label: "At least one interaction logged", done: leadInteractions.length > 0 },
    { label: "Next follow-up scheduled", done: Boolean(lead.nextFollowUp) },
    { label: "Buyer contact captured", done: Boolean(lead.enquiryProfile?.contactEmail?.trim()) },
    { label: "Demand line captured", done: Boolean(lead.enquiryProfile?.requestedProduct?.trim()) },
    { label: "Commercial notes captured", done: Boolean(lead.notes.trim()) },
    { label: "Lead marked qualified", done: lead.stage === "Qualified" || lead.stage === "Converted" },
  ];
  const readinessCount = readinessChecks.filter((check) => check.done).length;
  const timelineEvents = leadInteractions.map((interaction) => interactionToTimelineEvent(interaction, users));

  const logInteraction = () => {
    if (!interactionSummary.trim()) {
      setMessage("Add a summary before logging an interaction.");
      return;
    }

    addInteraction({
      entityType: "lead",
      entityId: lead.id,
      interactionType,
      summary: interactionSummary.trim(),
      actorId: lead.ownerId,
      nextActionDate,
    });
    setMessage(`Interaction added for ${lead.companyName}.`);
    setInteractionSummary("Commercial follow-up completed.");
    setActiveTab("activity");
  };

  const markQualified = () => {
    moveLeadStage(lead.id, "Qualified");
    addInteraction({
      entityType: "lead",
      entityId: lead.id,
      interactionType: "Status Change",
      summary: "Lead marked as qualified from lead detail.",
      actorId: lead.ownerId,
      nextActionDate: lead.nextFollowUp,
    });
    setMessage(`${lead.companyName} moved to Qualified.`);
    setActiveTab("qualification");
  };

  const convertLead = () => {
    const customer = convertLeadToCustomer(lead.id);
    if (!customer) {
      return;
    }
    setMessage(`${lead.companyName} converted to ${customer.code}.`);
    setActiveTab("qualification");
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
              <Link className="hover:text-slate-700" to="/crm/leads">
                Leads
              </Link>
              <span>/</span>
            </nav>
            <h1 className="text-lg font-semibold leading-tight text-slate-900 sm:text-xl">{lead.companyName}</h1>
            <StatusBadge status={lead.stage} />
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            {lead.source} | {lead.country} | Owner: {ownerName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button className={iconButtonClass} onClick={() => navigate(-1)} title="Back" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            className={iconButtonClass}
            onClick={() => setActiveTab("activity")}
            title="Open activity tab"
            aria-label="Open activity tab"
          >
            <MessageSquare className="h-4 w-4" />
          </button>
          {convertedCustomer ? (
            <button
              className={iconButtonPrimaryClass}
              onClick={() => navigate(`/crm/customers/${convertedCustomer.id}`)}
              title="Open customer detail"
              aria-label="Open customer detail"
            >
              <ExternalLink className="h-4 w-4" />
            </button>
          ) : lead.stage === "Qualified" ? (
            <button
              className={iconButtonPrimaryClass}
              onClick={convertLead}
              title="Convert to customer"
              aria-label="Convert to customer"
            >
              <ExternalLink className="h-4 w-4" />
            </button>
          ) : (
            <button
              className={iconButtonPrimaryClass}
              onClick={markQualified}
              title="Mark qualified"
              aria-label="Mark qualified"
            >
              <Check className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {message ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-2 shadow-panel">
        <div className="flex flex-wrap gap-2">
          {detailTabs.map((tab) => {
            const TabIcon = tab.icon;
            return (
            <button
              key={tab.id}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                activeTab === tab.id ? "bg-slate-900 text-white" : "border border-slate-300 text-slate-700 hover:bg-slate-50"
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
        <div className="grid gap-4 xl:grid-cols-2">
          <section className="rounded-[28px] border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <h2 className="text-lg font-semibold text-slate-900">Lead Overview</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Owner</p>
                <select
                  className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={lead.ownerId}
                  onChange={(event) => {
                    assignLeadOwner(lead.id, event.target.value);
                    setMessage("Lead owner updated.");
                  }}
                >
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Stage</p>
                <select
                  className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={lead.stage}
                  onChange={(event) => {
                    moveLeadStage(lead.id, event.target.value as Lead["stage"]);
                    setMessage(`${lead.companyName} moved to ${event.target.value}.`);
                  }}
                >
                  {leadStages.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </select>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Next Follow-up</p>
                <input
                  type="date"
                  className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={lead.nextFollowUp}
                  onChange={(event) => {
                    updateLead(lead.id, { nextFollowUp: event.target.value });
                    setNextActionDate(event.target.value);
                    setMessage(`Follow-up updated to ${event.target.value}.`);
                  }}
                />
              </div>
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Market</p>
                <p className="mt-2 font-medium text-slate-800">{lead.country}</p>
                <p className="mt-1 text-sm text-slate-600">{lead.leadType} lead from {lead.source}</p>
              </div>
            </div>
          </section>

          <section className="rounded-[28px] border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <h2 className="text-lg font-semibold text-slate-900">Commercial Context</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-700">
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Last Touch</p>
                <p className="mt-2 font-medium text-slate-900">{lead.lastInteractionAt}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Interactions</p>
                <p className="mt-2 font-medium text-slate-900">{leadInteractions.length}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Commercial Notes</p>
                <p className="mt-2">{lead.notes.trim() ? lead.notes : "No notes captured yet."}</p>
              </div>
              {enquiryProfile ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Buyer Contact</p>
                    <p className="mt-2 text-sm text-slate-700">{enquiryProfile.contactPerson || "Not captured"}</p>
                    <p className="text-sm text-slate-700">{enquiryProfile.contactEmail || "Email pending"}</p>
                    <p className="text-sm text-slate-700">{enquiryProfile.contactPhone || "Phone pending"}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Demand Profile</p>
                    <p className="mt-2 text-sm text-slate-700">{enquiryProfile.requestedProduct || "Product pending"}</p>
                    <p className="text-sm text-slate-700">
                      {enquiryProfile.annualDemandMt ? `${enquiryProfile.annualDemandMt} MT / year` : "Annual demand pending"}
                    </p>
                    <p className="text-sm text-slate-700">{enquiryProfile.preferredPaymentTerms || "Payment terms pending"}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Delivery & Schedule</p>
                    <p className="mt-2 text-sm text-slate-700">{enquiryProfile.deliveryLocation || "Delivery point pending"}</p>
                    <p className="text-sm text-slate-700">{enquiryProfile.expectedDeliveryDate || "Expected date pending"}</p>
                    <p className="text-sm text-slate-700">{enquiryProfile.followUpMode || "Follow-up mode pending"}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Account Attributes</p>
                    <p className="mt-2 text-sm text-slate-700">{enquiryProfile.businessType || "Business type pending"}</p>
                    <p className="text-sm text-slate-700">{enquiryProfile.industry || "Industry pending"}</p>
                    <p className="text-sm text-slate-700">{enquiryProfile.customerLifecycle || "Lifecycle pending"}</p>
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        </div>
      ) : null}

      {activeTab === "activity" ? (
        <div className="space-y-4">
          <section className="rounded-[28px] border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Activity</h2>
                <p className="mt-1 text-sm text-slate-600">Record the latest touchpoint and keep the next commitment visible.</p>
              </div>
              <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{leadInteractions.length} interactions</div>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-[160px_minmax(0,1fr)_170px]">
              <label className="block space-y-1">
                <span className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Type</span>
                <select
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={interactionType}
                  onChange={(event) => setInteractionType(event.target.value as Interaction["interactionType"])}
                >
                  <option value="Call">Call</option>
                  <option value="Email">Email</option>
                  <option value="Meeting">Meeting</option>
                  <option value="Note">Note</option>
                  <option value="Status Change">Status Change</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Summary</span>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={interactionSummary}
                  onChange={(event) => setInteractionSummary(event.target.value)}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Next Follow-up</span>
                <input
                  type="date"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={nextActionDate}
                  onChange={(event) => setNextActionDate(event.target.value)}
                />
              </label>
            </div>

            <div className="mt-4">
              <button className={primaryButtonClass} onClick={logInteraction}>
                Log Interaction
              </button>
            </div>
          </section>

          {timelineEvents.length ? (
            <ActivityTimeline events={timelineEvents} />
          ) : (
            <div className="rounded-[28px] border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">
              No interactions have been logged yet. Use the composer above to start the activity trail.
            </div>
          )}
        </div>
      ) : null}

      {activeTab === "qualification" ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
          <section className="rounded-[28px] border border-amber-200 bg-amber-50 px-3 py-2 shadow-panel">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-amber-950">Qualification Readiness</h2>
                <p className="mt-1 text-sm text-amber-800">Make the go or no-go decision explicit before conversion.</p>
              </div>
              <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-amber-800">
                {readinessCount}/{readinessChecks.length}
              </span>
            </div>

            <div className="mt-4 space-y-2">
              {readinessChecks.map((check) => (
                <div key={check.label} className="flex items-center gap-3 rounded-2xl bg-white/90 px-3 py-2 text-sm text-slate-700">
                  <span className={`h-2.5 w-2.5 rounded-full ${check.done ? "bg-emerald-500" : "bg-slate-300"}`} />
                  <span>{check.label}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[28px] border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <h2 className="text-lg font-semibold text-slate-900">Next Decision</h2>
            <div className="mt-4 space-y-3">
              {convertedCustomer ? (
                <>
                  <p className="text-sm text-slate-600">This lead has already been converted into an active customer record.</p>
                  <button className={primaryButtonClass} onClick={() => navigate(`/crm/customers/${convertedCustomer.id}`)}>
                    Open Customer Detail
                  </button>
                </>
              ) : lead.stage === "Qualified" ? (
                <>
                  <p className="text-sm text-slate-600">Qualification is complete. Convert when you want to move the account into Customers.</p>
                  <button className={primaryButtonClass} onClick={convertLead}>
                    Convert to Customer
                  </button>
                </>
              ) : (
                <>
                  <p className="text-sm text-slate-600">This lead is still in qualification. Mark it qualified once the commercial story is ready.</p>
                  <button className={primaryButtonClass} onClick={markQualified}>
                    Complete Qualification
                  </button>
                </>
              )}
            </div>
          </section>
        </div>
      ) : null}

      {activeTab === "notes" ? (
        <section className="rounded-[28px] border border-slate-200 bg-white px-3 py-2 shadow-panel">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Commercial Notes</h2>
              <p className="mt-1 text-sm text-slate-600">Capture objections, buying signals, compliance context, and quote readiness.</p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Persistent</span>
          </div>
          {enquiryProfile?.businessSummary ? (
            <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Business Summary</p>
              <p className="mt-2">{enquiryProfile.businessSummary}</p>
            </div>
          ) : null}
          <textarea
            rows={10}
            className="mt-4 w-full rounded-2xl border border-slate-300 px-3 py-3 text-sm"
            value={notesDraft}
            onChange={(event) => setNotesDraft(event.target.value)}
          />
          <div className="mt-4 flex justify-end">
            <button
              className={primaryButtonClass}
              onClick={() => {
                updateLead(lead.id, { notes: notesDraft });
                setMessage("Lead notes updated.");
              }}
            >
              Save Notes
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

