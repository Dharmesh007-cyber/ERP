
import { useMemo, useState } from "react";
import { Calendar, Check, Columns2, Funnel, Table2, UserPlus, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { EmptyState } from "../components/shared/EmptyState";
import { FilterBar } from "../components/shared/FilterBar";
import { PageHeader } from "../components/shared/PageHeader";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
import { interactionToTimelineEvent } from "../lib/interaction-utils";
import { useCrmStore } from "../store/crm-store";
import type {
  Lead,
  LeadBusinessType,
  LeadCustomerLifecycle,
  LeadFollowUpMode,
  LeadIndustrySegment,
} from "../types/domain";

type ViewMode = "board" | "list";
type QueueFilter = "all" | "overdue" | "today" | "unassigned" | "stale" | "ready";
type PanelState = { mode: "create" } | { mode: "preview"; leadId: string } | null;

interface LeadFormState {
  companyName: string;
  leadType: Lead["leadType"];
  source: string;
  ownerId: string;
  country: string;
  nextFollowUp: string;
  notes: string;
  parentGroup: string;
  address: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  customerLifecycle: LeadCustomerLifecycle;
  businessType: LeadBusinessType;
  industry: LeadIndustrySegment;
  businessSummary: string;
  requestedProduct: string;
  annualDemandMt: string;
  expectedDeliveryDate: string;
  deliveryLocation: string;
  preferredPaymentTerms: string;
  sourceChannel: string;
  enquiryReceivedOn: string;
  followUpMode: LeadFollowUpMode;
}

const todayString = () => new Date().toISOString().slice(0, 10);

const defaultLeadForm = (ownerId: string): LeadFormState => ({
  companyName: "",
  leadType: "Inbound",
  source: "",
  ownerId,
  country: "",
  nextFollowUp: todayString(),
  notes: "",
  parentGroup: "",
  address: "",
  contactPerson: "",
  contactPhone: "",
  contactEmail: "",
  customerLifecycle: "Prospect",
  businessType: "Manufacturer",
  industry: "Glass",
  businessSummary: "",
  requestedProduct: "",
  annualDemandMt: "",
  expectedDeliveryDate: todayString(),
  deliveryLocation: "",
  preferredPaymentTerms: "LC at Sight",
  sourceChannel: "Direct call",
  enquiryReceivedOn: todayString(),
  followUpMode: "Call",
});

const boardStages: Lead["stage"][] = ["New", "Assigned", "Contacted", "Follow-up Due", "Qualified", "Converted", "Dormant"];

const parseDateValue = (value: string) => {
  const normalized = value.length === 10 ? `${value}T00:00:00` : value.replace(" ", "T");
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

const daysSince = (value: string) => {
  const millisPerDay = 1000 * 60 * 60 * 24;
  const diff = Date.now() - parseDateValue(value).getTime();
  return Math.floor(diff / millisPerDay);
};

const truncate = (value: string, maxLength: number) =>
  value.length > maxLength ? `${value.slice(0, maxLength - 1).trimEnd()}...` : value;

const stageDescriptions: Record<Lead["stage"], string> = {
  New: "Fresh lead with no outreach yet.",
  Assigned: "Owner is set, first touch still pending.",
  Contacted: "Outreach started and response is in progress.",
  "Follow-up Due": "Needs active follow-up to avoid drift.",
  Qualified: "Commercially promising and conversion-ready.",
  Converted: "Customer profile created.",
  Dormant: "Inactive lead that may need reactivation.",
};

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonActiveClass = "border-slate-900 bg-slate-900 text-white hover:bg-slate-800";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";
const primaryButtonClass = "rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800";
const secondaryButtonClass =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";

export function LeadsPage() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<ViewMode>("board");
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [agendaOpen, setAgendaOpen] = useState(false);
  const [panelState, setPanelState] = useState<PanelState>(null);
  const [message, setMessage] = useState("");

  const {
    users,
    leads,
    interactions,
    createLead,
    moveLeadStage,
    convertLeadToCustomer,
    addInteraction,
  } = useCrmStore((state) => ({
    users: state.users,
    leads: state.leads,
    interactions: state.interactions,
    createLead: state.createLead,
    moveLeadStage: state.moveLeadStage,
    convertLeadToCustomer: state.convertLeadToCustomer,
    addInteraction: state.addInteraction,
  }));

  const defaultOwnerId = users[0]?.id ?? "";
  const [form, setForm] = useState<LeadFormState>(defaultLeadForm(defaultOwnerId));

  const usersById = useMemo(() => {
    const nextMap: Record<string, string> = {};
    users.forEach((user) => {
      nextMap[user.id] = user.name;
    });
    return nextMap;
  }, [users]);

  const getQueueState = (lead: Lead): QueueFilter | "active" => {
    if (!lead.ownerId) {
      return "unassigned";
    }
    if (lead.stage === "Qualified") {
      return "ready";
    }
    if (lead.stage !== "Converted" && lead.stage !== "Dormant" && lead.nextFollowUp < todayString()) {
      return "overdue";
    }
    if (lead.stage !== "Converted" && lead.stage !== "Dormant" && lead.nextFollowUp === todayString()) {
      return "today";
    }
    if (lead.stage !== "Converted" && lead.stage !== "Dormant" && daysSince(lead.lastInteractionAt) >= 7) {
      return "stale";
    }
    return "active";
  };

  const getQueueLabel = (lead: Lead) => {
    const queueState = getQueueState(lead);
    if (queueState === "overdue") {
      return "Overdue";
    }
    if (queueState === "today") {
      return "Due today";
    }
    if (queueState === "unassigned") {
      return "Unassigned";
    }
    if (queueState === "stale") {
      return "No touch in 7d";
    }
    if (queueState === "ready") {
      return "Ready to convert";
    }
    return "Active";
  };

  const getLeadAccent = (lead: Lead) => {
    const queueState = getQueueState(lead);
    if (queueState === "overdue") {
      return "border-rose-300 bg-rose-50";
    }
    if (queueState === "today") {
      return "border-amber-300 bg-amber-50";
    }
    if (queueState === "ready") {
      return "border-emerald-300 bg-emerald-50";
    }
    if (queueState === "stale") {
      return "border-slate-300 bg-slate-100";
    }
    return "border-slate-200 bg-white";
  };
  const getPrimaryActionLabel = (lead: Lead) => {
    if (lead.convertedCustomerId) {
      return "Open customer";
    }
    if (lead.stage === "Qualified") {
      return "Convert";
    }
    if (lead.stage === "New" || lead.stage === "Assigned") {
      return "Start outreach";
    }
    if (lead.stage === "Dormant") {
      return "Reactivate";
    }
    return "Log touch";
  };

  const runPrimaryAction = (lead: Lead) => {
    if (lead.convertedCustomerId) {
      navigate(`/crm/customers/${lead.convertedCustomerId}`);
      return;
    }

    if (lead.stage === "Qualified") {
      const customer = convertLeadToCustomer(lead.id);
      if (customer) {
        setMessage(`${lead.companyName} converted to ${customer.code}.`);
      }
      return;
    }

    if (lead.stage === "New" || lead.stage === "Assigned" || lead.stage === "Dormant") {
      moveLeadStage(lead.id, "Contacted");
      addInteraction({
        entityType: "lead",
        entityId: lead.id,
        interactionType: "Status Change",
        summary: "Lead moved into active outreach from leads workspace.",
        actorId: lead.ownerId,
        nextActionDate: todayString(),
      });
      setMessage(`${lead.companyName} moved to Contacted.`);
      return;
    }

    const nextActionDate = lead.nextFollowUp < todayString() ? todayString() : lead.nextFollowUp;
    addInteraction({
      entityType: "lead",
      entityId: lead.id,
      interactionType: "Call",
      summary: "Follow-up logged from leads workspace.",
      actorId: lead.ownerId,
      nextActionDate,
    });
    setMessage(`Interaction logged for ${lead.companyName}.`);
  };

  const filteredLeads = useMemo(
    () =>
      leads.filter((lead) => {
        const searchTerm = search.trim().toLowerCase();
        const ownerName = usersById[lead.ownerId]?.toLowerCase() ?? "";
        const profile = lead.enquiryProfile;
        const product = profile?.requestedProduct?.toLowerCase() ?? "";
        const contact = profile?.contactPerson?.toLowerCase() ?? "";
        const email = profile?.contactEmail?.toLowerCase() ?? "";
        const matchesSearch =
          !searchTerm ||
          lead.companyName.toLowerCase().includes(searchTerm) ||
          lead.source.toLowerCase().includes(searchTerm) ||
          lead.country.toLowerCase().includes(searchTerm) ||
          lead.notes.toLowerCase().includes(searchTerm) ||
          product.includes(searchTerm) ||
          contact.includes(searchTerm) ||
          email.includes(searchTerm) ||
          ownerName.includes(searchTerm);
        const matchesStage = stageFilter === "all" || lead.stage === stageFilter;
        const matchesOwner = ownerFilter === "all" || lead.ownerId === ownerFilter;
        const matchesType = typeFilter === "all" || lead.leadType === typeFilter;
        const matchesQueue = queueFilter === "all" || getQueueState(lead) === queueFilter;
        return matchesSearch && matchesStage && matchesOwner && matchesType && matchesQueue;
      }),
    [leads, ownerFilter, queueFilter, search, stageFilter, typeFilter, usersById],
  );

  const metrics = useMemo(
    () => [
      {
        id: "overdue",
        label: "Overdue follow-ups",
        value: leads.filter((lead) => getQueueState(lead) === "overdue").length,
        tone: "border-rose-200 bg-rose-50 text-rose-700",
        detail: "Prioritize before new intake.",
      },
      {
        id: "unassigned",
        label: "Unassigned",
        value: leads.filter((lead) => getQueueState(lead) === "unassigned").length,
        tone: "border-amber-200 bg-amber-50 text-amber-700",
        detail: "Ownership gaps slow the funnel.",
      },
      {
        id: "ready",
        label: "Ready to convert",
        value: leads.filter((lead) => getQueueState(lead) === "ready").length,
        tone: "border-emerald-200 bg-emerald-50 text-emerald-700",
        detail: "Qualified leads with a clear next step.",
      },
      {
        id: "stale",
        label: "No touch in 7 days",
        value: leads.filter((lead) => getQueueState(lead) === "stale").length,
        tone: "border-slate-200 bg-slate-100 text-slate-700",
        detail: "Leads drifting without momentum.",
      },
    ],
    [leads],
  );

  const selectedLead = panelState?.mode === "preview" ? leads.find((lead) => lead.id === panelState.leadId) : undefined;

  const selectedLeadTimeline = useMemo(() => {
    if (!selectedLead) {
      return [];
    }

    return interactions
      .filter((interaction) => interaction.entityType === "lead" && interaction.entityId === selectedLead.id)
      .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
      .slice(0, 5)
      .map((interaction) => interactionToTimelineEvent(interaction, users));
  }, [interactions, selectedLead, users]);

  const selectedLeadReadiness = useMemo(() => {
    if (!selectedLead) {
      return [];
    }

    return [
      { label: "Owner assigned", done: Boolean(selectedLead.ownerId) },
      { label: "At least one interaction logged", done: selectedLeadTimeline.length > 0 },
      { label: "Next follow-up scheduled", done: Boolean(selectedLead.nextFollowUp) },
      { label: "Buyer contact captured", done: Boolean(selectedLead.enquiryProfile?.contactEmail?.trim()) },
      { label: "Demand line captured", done: Boolean(selectedLead.enquiryProfile?.requestedProduct?.trim()) },
      { label: "Commercial notes captured", done: Boolean(selectedLead.notes.trim()) },
      {
        label: "Lead marked qualified",
        done: selectedLead.stage === "Qualified" || selectedLead.stage === "Converted",
      },
    ];
  }, [selectedLead, selectedLeadTimeline.length]);

  const agendaGroups = useMemo(() => {
    const activeLeads = [...leads]
      .filter((lead) => lead.stage !== "Converted")
      .sort((a, b) => (a.nextFollowUp > b.nextFollowUp ? 1 : -1));

    return {
      overdue: activeLeads.filter((lead) => getQueueState(lead) === "overdue").slice(0, 4),
      today: activeLeads.filter((lead) => getQueueState(lead) === "today").slice(0, 4),
      upcoming: activeLeads.filter((lead) => lead.nextFollowUp > todayString()).slice(0, 4),
    };
  }, [leads]);

  const activeFilterCount = useMemo(
    () =>
      Number(search.trim().length > 0) +
      Number(stageFilter !== "all") +
      Number(ownerFilter !== "all") +
      Number(typeFilter !== "all") +
      Number(queueFilter !== "all"),
    [ownerFilter, queueFilter, search, stageFilter, typeFilter],
  );

  const columns: DataColumn<Lead>[] = [
    {
      key: "company",
      header: "Lead",
      render: (lead) => (
        <div className="min-w-0">
          <p className="font-medium text-slate-900">{lead.companyName}</p>
          <p className="text-xs text-slate-500">
            {lead.source} | {lead.country}
          </p>
        </div>
      ),
    },
    { key: "type", header: "Type", render: (lead) => lead.leadType },
    {
      key: "demand",
      header: "Demand",
      render: (lead) => (
        <div className="min-w-0">
          <p className="text-sm text-slate-700">{lead.enquiryProfile?.requestedProduct || "Not captured"}</p>
          <p className="text-xs text-slate-500">
            {lead.enquiryProfile?.annualDemandMt ? `${lead.enquiryProfile.annualDemandMt} MT / year` : "Volume pending"}
          </p>
        </div>
      ),
    },
    {
      key: "health",
      header: "Queue",
      render: (lead) => <span className="text-sm font-medium text-slate-700">{getQueueLabel(lead)}</span>,
    },
    { key: "stage", header: "Stage", render: (lead) => <StatusBadge status={lead.stage} /> },
    { key: "owner", header: "Owner", render: (lead) => usersById[lead.ownerId] ?? "Unassigned" },
    { key: "followUp", header: "Next Follow-up", render: (lead) => lead.nextFollowUp },
    {
      key: "action",
      header: "Action",
      render: (lead) => (
        <button
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          onClick={(event) => {
            event.stopPropagation();
            runPrimaryAction(lead);
          }}
        >
          {getPrimaryActionLabel(lead)}
        </button>
      ),
    },
  ];

  const onCreateLead = () => {
    if (!form.companyName.trim() || !form.country.trim() || !form.ownerId || !form.contactEmail.trim() || !form.requestedProduct.trim()) {
      setMessage("Lead creation needs company, country, owner, contact email, and requested product.");
      return;
    }

    createLead({
      companyName: form.companyName.trim(),
      leadType: form.leadType,
      source: (form.source.trim() || form.sourceChannel.trim()),
      ownerId: form.ownerId,
      country: form.country.trim(),
      nextFollowUp: form.nextFollowUp,
      notes: form.notes.trim(),
      enquiryProfile: {
        parentGroup: form.parentGroup.trim(),
        address: form.address.trim(),
        contactPerson: form.contactPerson.trim(),
        contactPhone: form.contactPhone.trim(),
        contactEmail: form.contactEmail.trim(),
        customerLifecycle: form.customerLifecycle,
        businessType: form.businessType,
        industry: form.industry,
        businessSummary: form.businessSummary.trim(),
        requestedProduct: form.requestedProduct.trim(),
        annualDemandMt: form.annualDemandMt ? Number(form.annualDemandMt) : undefined,
        expectedDeliveryDate: form.expectedDeliveryDate,
        deliveryLocation: form.deliveryLocation.trim(),
        preferredPaymentTerms: form.preferredPaymentTerms.trim(),
        sourceChannel: form.sourceChannel.trim(),
        enquiryReceivedOn: form.enquiryReceivedOn,
        followUpMode: form.followUpMode,
      },
    });
    setForm(defaultLeadForm(defaultOwnerId));
    setPanelState(null);
    setMessage("Lead created and added to the pipeline.");
  };
  return (
    <div className="space-y-3">
      <PageHeader
        title="Leads"
        subtitle="Triage the lead queue, preview context, and open full lead records only when qualification work is needed."
        secondaryActions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={`${iconButtonClass} ${filtersOpen ? iconButtonActiveClass : ""}`}
              onClick={() => setFiltersOpen((current) => !current)}
              title={`Toggle filters${activeFilterCount ? ` (${activeFilterCount} active)` : ""}`}
              aria-label={`Toggle filters${activeFilterCount ? ` (${activeFilterCount} active)` : ""}`}
            >
              <Funnel className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                className={`${iconButtonClass} ${viewMode === "board" ? iconButtonActiveClass : ""}`}
                onClick={() => setViewMode("board")}
                title="Pipeline board view"
                aria-label="Pipeline board view"
              >
                <Columns2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                className={`${iconButtonClass} ${viewMode === "list" ? iconButtonActiveClass : ""}`}
                onClick={() => setViewMode("list")}
                title="Lead list view"
                aria-label="Lead list view"
              >
                <Table2 className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              className={`${iconButtonClass} ${agendaOpen ? iconButtonActiveClass : ""}`}
              onClick={() => setAgendaOpen((current) => !current)}
              title={agendaOpen ? "Hide agenda" : "Show agenda"}
              aria-label={agendaOpen ? "Hide agenda" : "Show agenda"}
            >
              <Calendar className="h-4 w-4" />
            </button>
          </div>
        }
        primaryAction={
          <button
            className={iconButtonPrimaryClass}
            onClick={() => setPanelState({ mode: "create" })}
            title="New lead"
            aria-label="New lead"
          >
            <UserPlus className="h-4 w-4" />
          </button>
        }
      />

      <section className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <article key={metric.id} className={`rounded-xl border px-3 py-2 shadow-panel ${metric.tone}`}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em]">{metric.label}</p>
                <p className="mt-1 text-xs opacity-80">{metric.detail}</p>
              </div>
              <p className="text-2xl font-semibold leading-none">{metric.value}</p>
            </div>
          </article>
        ))}
      </section>

      {message ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}

      {filtersOpen ? (
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search company, product, contact, country, owner, source or notes"
          filters={[
            {
              id: "queue",
              label: "Work Queue",
              value: queueFilter,
              onChange: (value) => setQueueFilter(value as QueueFilter),
              options: [
                { label: "All Leads", value: "all" },
                { label: "Overdue", value: "overdue" },
                { label: "Due Today", value: "today" },
                { label: "Unassigned", value: "unassigned" },
                { label: "No Touch in 7d", value: "stale" },
                { label: "Ready to Convert", value: "ready" },
              ],
            },
            {
              id: "stage",
              label: "Stage",
              value: stageFilter,
              onChange: setStageFilter,
              options: [{ label: "All Stages", value: "all" }, ...boardStages.map((stage) => ({ label: stage, value: stage }))],
            },
            {
              id: "owner",
              label: "Owner",
              value: ownerFilter,
              onChange: setOwnerFilter,
              options: [{ label: "All Owners", value: "all" }, ...users.map((user) => ({ label: user.name, value: user.id }))],
            },
            {
              id: "type",
              label: "Lead Type",
              value: typeFilter,
              onChange: setTypeFilter,
              options: [
                { label: "All Types", value: "all" },
                { label: "Inbound", value: "Inbound" },
                { label: "Referral", value: "Referral" },
                { label: "Outbound", value: "Outbound" },
                { label: "Event", value: "Event" },
              ],
            },
          ]}
        />
      ) : null}

      <div className="space-y-4">
        <section className="space-y-3">
          <section className="relative overflow-hidden rounded-[24px] bg-white px-3 py-2 shadow-panel">
            {filteredLeads.length === 0 ? (
              <EmptyState
                title="No leads match these filters"
                description="Widen the queue filters or create a new lead to repopulate the workspace."
                cta={
                  <button className={primaryButtonClass} onClick={() => setPanelState({ mode: "create" })}>
                    Create Lead
                  </button>
                }
              />
            ) : viewMode === "board" ? (
              <div className="overflow-x-auto pb-2">
                <div className="flex min-w-max gap-4">
                  {boardStages.map((stage) => {
                    const stageLeads = filteredLeads.filter((lead) => lead.stage === stage);
                    return (
                      <div key={stage} className="w-[290px] rounded-[24px] bg-slate-50 p-3">
                        <div className="mb-3 rounded-2xl bg-white p-3 shadow-sm">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-semibold text-slate-900">{stage}</h3>
                              <p className="mt-1 text-xs text-slate-500">{stageDescriptions[stage]}</p>
                            </div>
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                              {stageLeads.length}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {stageLeads.map((lead) => (
                            <article
                              key={lead.id}
                              className={`rounded-[22px] border p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-panel ${getLeadAccent(lead)}`}
                            >
                              <button
                                className="w-full text-left"
                                onClick={() => setPanelState({ mode: "preview", leadId: lead.id })}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <p className="text-sm font-semibold text-slate-900">{lead.companyName}</p>
                                    <p className="mt-1 text-xs text-slate-600">{lead.source}</p>
                                    {lead.enquiryProfile?.requestedProduct ? (
                                      <p className="mt-1 text-xs text-slate-500">{lead.enquiryProfile.requestedProduct}</p>
                                    ) : null}
                                  </div>
                                  <span className="rounded-full bg-white/80 px-2 py-1 text-[11px] font-medium text-slate-700">
                                    {getQueueLabel(lead)}
                                  </span>
                                </div>
                                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                                  <div>
                                    <p className="uppercase tracking-wide text-slate-500">Owner</p>
                                    <p className="mt-1 font-medium text-slate-700">{usersById[lead.ownerId] ?? "Unassigned"}</p>
                                  </div>
                                  <div>
                                    <p className="uppercase tracking-wide text-slate-500">Follow-up</p>
                                    <p className="mt-1 font-medium text-slate-700">{lead.nextFollowUp}</p>
                                  </div>
                                  <div>
                                    <p className="uppercase tracking-wide text-slate-500">Country</p>
                                    <p className="mt-1 font-medium text-slate-700">{lead.country}</p>
                                  </div>
                                  <div>
                                    <p className="uppercase tracking-wide text-slate-500">Last touch</p>
                                    <p className="mt-1 font-medium text-slate-700">{daysSince(lead.lastInteractionAt)}d ago</p>
                                  </div>
                                </div>
                                <p className="mt-3 text-sm text-slate-700">{truncate(lead.notes || "No notes yet.", 110)}</p>
                              </button>
                              <div className="mt-3">
                                <button
                                  className="w-full rounded-xl bg-slate-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
                                  onClick={() => runPrimaryAction(lead)}
                                >
                                  {getPrimaryActionLabel(lead)}
                                </button>
                              </div>
                            </article>
                          ))}

                          {stageLeads.length === 0 ? (
                            <div className="rounded-[22px] border border-dashed border-slate-300 bg-white/80 p-4 text-sm text-slate-500">
                              No leads in this stage.
                            </div>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <DataTable
                columns={columns}
                rows={filteredLeads}
                rowKey={(lead) => lead.id}
                onRowClick={(lead) => setPanelState({ mode: "preview", leadId: lead.id })}
                getRowClassName={(lead) => (selectedLead?.id === lead.id ? "bg-slate-50" : "")}
              />
            )}

            {agendaOpen ? (
              <div className="absolute inset-0 z-10 flex justify-end bg-slate-900/10">
                <section className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">Today&apos;s Agenda</h3>
                      <p className="mt-1 text-sm text-slate-600">Work the queue from risk first to routine follow-up.</p>
                    </div>
                    <button
                      type="button"
                      className={iconButtonClass}
                      onClick={() => setAgendaOpen(false)}
                      title="Close agenda"
                      aria-label="Close agenda"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-auto px-4 py-4">
                    <div className="space-y-4">
                      {[
                        { id: "overdue", label: "Overdue", tone: "border-rose-200 bg-rose-50", leads: agendaGroups.overdue },
                        { id: "today", label: "Due Today", tone: "border-amber-200 bg-amber-50", leads: agendaGroups.today },
                        { id: "upcoming", label: "Upcoming", tone: "border-slate-200 bg-slate-50", leads: agendaGroups.upcoming },
                      ].map((group) => (
                        <div key={group.id}>
                          <div className="mb-2 flex items-center justify-between">
                            <h4 className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{group.label}</h4>
                            <span className="text-xs text-slate-500">{group.leads.length}</span>
                          </div>
                          {group.leads.length ? (
                            <div className="space-y-2">
                              {group.leads.map((lead) => (
                                <article key={lead.id} className={`rounded-2xl border p-3 ${group.tone}`}>
                                  <button
                                    className="w-full text-left"
                                    onClick={() => setPanelState({ mode: "preview", leadId: lead.id })}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div>
                                        <p className="text-sm font-semibold text-slate-900">{lead.companyName}</p>
                                        <p className="mt-1 text-xs text-slate-600">{usersById[lead.ownerId] ?? "Unassigned"}</p>
                                      </div>
                                      <StatusBadge status={lead.stage} />
                                    </div>
                                    <p className="mt-2 text-xs text-slate-600">Follow-up {lead.nextFollowUp}</p>
                                  </button>
                                  <div className="mt-3">
                                    <button className={`w-full ${secondaryButtonClass}`} onClick={() => runPrimaryAction(lead)}>
                                      {getPrimaryActionLabel(lead)}
                                    </button>
                                  </div>
                                </article>
                              ))}
                            </div>
                          ) : (
                            <div className="rounded-2xl border border-dashed border-slate-300 p-3 text-sm text-slate-500">
                              No items here.
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            ) : null}
          </section>
        </section>

      </div>

      <SlidePanel
        open={panelState !== null}
        title={panelState?.mode === "create" ? "Create Lead" : selectedLead?.companyName ?? "Preview Lead"}
        description={
          panelState?.mode === "create"
            ? "Capture account profile, demand details, and follow-up plan before placing this lead into the active queue."
            : selectedLead
              ? `${selectedLead.stage} / ${usersById[selectedLead.ownerId] ?? "Unassigned"} / Next follow-up ${selectedLead.nextFollowUp}`
              : undefined
        }
        onClose={() => setPanelState(null)}
      >
        {panelState?.mode === "create" ? (
          <div className="space-y-4">
            <section className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Account Snapshot</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Company Name</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.companyName}
                    onChange={(event) => setForm((prev) => ({ ...prev, companyName: event.target.value }))}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Parent Group</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.parentGroup}
                    onChange={(event) => setForm((prev) => ({ ...prev, parentGroup: event.target.value }))}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Country</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.country}
                    onChange={(event) => setForm((prev) => ({ ...prev, country: event.target.value }))}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Operating Address</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.address}
                    onChange={(event) => setForm((prev) => ({ ...prev, address: event.target.value }))}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Contact Person</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.contactPerson}
                    onChange={(event) => setForm((prev) => ({ ...prev, contactPerson: event.target.value }))}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Contact Phone</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.contactPhone}
                    onChange={(event) => setForm((prev) => ({ ...prev, contactPhone: event.target.value }))}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Contact Email</span>
                  <input
                    type="email"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.contactEmail}
                    onChange={(event) => setForm((prev) => ({ ...prev, contactEmail: event.target.value }))}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Owner</span>
                  <select
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.ownerId}
                    onChange={(event) => setForm((prev) => ({ ...prev, ownerId: event.target.value }))}
                  >
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Lifecycle</span>
                  <select
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.customerLifecycle}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, customerLifecycle: event.target.value as LeadCustomerLifecycle }))
                    }
                  >
                    <option value="Prospect">Prospect</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Business Type</span>
                  <select
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.businessType}
                    onChange={(event) => setForm((prev) => ({ ...prev, businessType: event.target.value as LeadBusinessType }))}
                  >
                    <option value="Manufacturer">Manufacturer</option>
                    <option value="Trader">Trader</option>
                    <option value="Distributor">Distributor</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Industry</span>
                  <select
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.industry}
                    onChange={(event) => setForm((prev) => ({ ...prev, industry: event.target.value as LeadIndustrySegment }))}
                  >
                    <option value="Glass">Glass</option>
                    <option value="Ceramic">Ceramic</option>
                    <option value="Construction">Construction</option>
                    <option value="Chemicals">Chemicals</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Lead Type</span>
                  <select
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.leadType}
                    onChange={(event) => setForm((prev) => ({ ...prev, leadType: event.target.value as Lead["leadType"] }))}
                  >
                    <option value="Inbound">Inbound</option>
                    <option value="Referral">Referral</option>
                    <option value="Outbound">Outbound</option>
                    <option value="Event">Event</option>
                  </select>
                </label>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Demand Snapshot</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Requested Product</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.requestedProduct}
                    onChange={(event) => setForm((prev) => ({ ...prev, requestedProduct: event.target.value }))}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Annual Demand (MT)</span>
                  <input
                    type="number"
                    min={0}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.annualDemandMt}
                    onChange={(event) => setForm((prev) => ({ ...prev, annualDemandMt: event.target.value }))}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Expected Delivery Date</span>
                  <input
                    type="date"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.expectedDeliveryDate}
                    onChange={(event) => setForm((prev) => ({ ...prev, expectedDeliveryDate: event.target.value }))}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Delivery Location</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.deliveryLocation}
                    onChange={(event) => setForm((prev) => ({ ...prev, deliveryLocation: event.target.value }))}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Preferred Payment Terms</span>
                  <select
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.preferredPaymentTerms}
                    onChange={(event) => setForm((prev) => ({ ...prev, preferredPaymentTerms: event.target.value }))}
                  >
                    <option value="LC at Sight">LC at Sight</option>
                    <option value="100% Advance">100% Advance</option>
                    <option value="30% advance + 70% on BL">30% advance + 70% on BL</option>
                    <option value="60 Days Credit">60 Days Credit</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Lead Channel</span>
                  <select
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.sourceChannel}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, sourceChannel: event.target.value, source: event.target.value }))
                    }
                  >
                    <option value="Direct call">Direct call</option>
                    <option value="Referral">Referral</option>
                    <option value="Exhibition">Exhibition</option>
                    <option value="Email">Email</option>
                    <option value="Website inquiry">Website inquiry</option>
                  </select>
                </label>
                <label className="block space-y-1 sm:col-span-2">
                  <span className="text-sm font-medium text-slate-700">Business Summary</span>
                  <textarea
                    rows={3}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.businessSummary}
                    onChange={(event) => setForm((prev) => ({ ...prev, businessSummary: event.target.value }))}
                  />
                </label>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Follow-up Plan</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Enquiry Received On</span>
                  <input
                    type="date"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.enquiryReceivedOn}
                    onChange={(event) => setForm((prev) => ({ ...prev, enquiryReceivedOn: event.target.value }))}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Next Follow-up</span>
                  <input
                    type="date"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.nextFollowUp}
                    onChange={(event) => setForm((prev) => ({ ...prev, nextFollowUp: event.target.value }))}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Touchpoint Type</span>
                  <select
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.followUpMode}
                    onChange={(event) => setForm((prev) => ({ ...prev, followUpMode: event.target.value as LeadFollowUpMode }))}
                  >
                    <option value="Call">Call</option>
                    <option value="Email">Email</option>
                    <option value="Meeting">Meeting</option>
                    <option value="WhatsApp">WhatsApp</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-slate-700">Source Notes</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.source}
                    onChange={(event) => setForm((prev) => ({ ...prev, source: event.target.value }))}
                    placeholder="Campaign, partner, or inbound trail"
                  />
                </label>
                <label className="block space-y-1 sm:col-span-2">
                  <span className="text-sm font-medium text-slate-700">Internal Notes</span>
                  <textarea
                    rows={4}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={form.notes}
                    onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))}
                  />
                </label>
              </div>
            </section>

            <div className="flex justify-end gap-2">
              <button
                className={iconButtonClass}
                onClick={() => setPanelState(null)}
                title="Cancel"
                aria-label="Cancel"
              >
                <X className="h-4 w-4" />
              </button>
              <button
                className={iconButtonPrimaryClass}
                onClick={onCreateLead}
                title="Create lead"
                aria-label="Create lead"
              >
                <Check className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : selectedLead ? (
          <div className="space-y-3">
            <section className={`rounded-2xl border p-3 ${getLeadAccent(selectedLead)}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">{selectedLead.leadType}</p>
                  <h3 className="mt-1.5 text-lg font-semibold text-slate-900">{selectedLead.companyName}</h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {selectedLead.source} | {selectedLead.country}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge status={selectedLead.stage} />
                  <span className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                    {getQueueLabel(selectedLead)}
                  </span>
                </div>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl bg-white/80 p-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">Owner</p>
                  <p className="mt-1.5 text-sm font-medium text-slate-800">
                    {usersById[selectedLead.ownerId] ?? "Unassigned"}
                  </p>
                </div>
                <div className="rounded-xl bg-white/80 p-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">Next Follow-up</p>
                  <p className="mt-1.5 text-sm font-medium text-slate-800">{selectedLead.nextFollowUp}</p>
                </div>
                <div className="rounded-xl bg-white/80 p-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">Last Touch</p>
                  <p className="mt-1.5 text-sm font-medium text-slate-800">{selectedLead.lastInteractionAt}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{daysSince(selectedLead.lastInteractionAt)} days since last interaction</p>
                </div>
                <div className="rounded-xl bg-white/80 p-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">Preview Mode</p>
                  <p className="mt-1.5 text-xs text-slate-700">
                    Use full detail for owner changes, stage progression, qualification, and notes updates.
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">Preview Summary</h3>
                  <p className="mt-1 text-xs text-slate-600">Quick context for deciding whether to work or open the full record.</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                  {selectedLeadReadiness.filter((check) => check.done).length}/{selectedLeadReadiness.length} ready
                </span>
              </div>
              <p className="mt-2.5 text-sm text-slate-700">{selectedLead.notes.trim() ? selectedLead.notes : "No commercial notes yet."}</p>
              <div className="mt-3 space-y-1.5">
                {selectedLeadReadiness.map((check) => (
                  <div key={check.label} className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-1.5 text-xs text-slate-700">
                    <span className={`h-2.5 w-2.5 rounded-full ${check.done ? "bg-emerald-500" : "bg-slate-300"}`} />
                    <span>{check.label}</span>
                  </div>
                ))}
              </div>
            </section>

            {selectedLead.enquiryProfile ? (
              <section className="grid gap-3 sm:grid-cols-2">
                <article className="rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">Buyer Context</h3>
                  <div className="mt-2 space-y-1 text-sm text-slate-700">
                    <p>{selectedLead.enquiryProfile.contactPerson || "Contact pending"}</p>
                    <p>{selectedLead.enquiryProfile.contactEmail || "Email pending"}</p>
                    <p>{selectedLead.enquiryProfile.contactPhone || "Phone pending"}</p>
                    <p>{selectedLead.enquiryProfile.address || "Address pending"}</p>
                  </div>
                </article>
                <article className="rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">Demand Context</h3>
                  <div className="mt-2 space-y-1 text-sm text-slate-700">
                    <p>{selectedLead.enquiryProfile.requestedProduct || "Product pending"}</p>
                    <p>
                      {selectedLead.enquiryProfile.annualDemandMt
                        ? `${selectedLead.enquiryProfile.annualDemandMt} MT/year`
                        : "Volume pending"}
                    </p>
                    <p>{selectedLead.enquiryProfile.preferredPaymentTerms || "Payment terms pending"}</p>
                    <p>{selectedLead.enquiryProfile.deliveryLocation || "Delivery point pending"}</p>
                  </div>
                </article>
              </section>
            ) : null}

            {selectedLeadTimeline.length ? (
              <ActivityTimeline events={selectedLeadTimeline} />
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 p-3 text-sm text-slate-500">
                No activity logged yet for this lead.
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              <button className={primaryButtonClass} onClick={() => runPrimaryAction(selectedLead)}>
                {getPrimaryActionLabel(selectedLead)}
              </button>
              <button className={secondaryButtonClass} onClick={() => navigate(`/crm/leads/${selectedLead.id}`)}>
                Open Full Detail
              </button>
            </div>
          </div>
        ) : null}
      </SlidePanel>
    </div>
  );
}

