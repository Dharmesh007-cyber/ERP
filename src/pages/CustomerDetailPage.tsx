import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Check,
  Handshake,
  LayoutGrid,
  MessageSquare,
  Shield,
  SquarePen,
  X,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { EmptyState } from "../components/shared/EmptyState";
import { RightRail } from "../components/shared/RightRail";
import { SlidePanel } from "../components/shared/SlidePanel";
import { StatusBadge } from "../components/shared/StatusBadge";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { interactionToTimelineEvent } from "../lib/interaction-utils";
import { useCrmStore } from "../store/crm-store";
import type { Customer } from "../types/domain";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "commercial", label: "Commercial Terms", icon: Handshake },
  { id: "compliance", label: "Compliance", icon: Shield },
  { id: "commitments", label: "Commitments", icon: Calendar },
  { id: "interactions", label: "Interactions", icon: MessageSquare },
] as const;

type CustomerTab = (typeof tabs)[number]["id"];

interface EditFormState {
  displayName: string;
  legalName: string;
  paymentTerms: string;
  country: string;
  kycStatus: Customer["kycStatus"];
  status: Customer["status"];
}

const iconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-50";
const iconButtonPrimaryClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800";
const textButtonClass =
  "inline-flex h-9 items-center justify-center rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50";

export function CustomerDetailPage() {
  const navigate = useNavigate();
  const { customerId } = useParams();
  const [activeTab, setActiveTab] = useState<CustomerTab>("overview");
  const [panelOpen, setPanelOpen] = useState(false);
  const [message, setMessage] = useState("");

  const {
    users,
    customers,
    interactions,
    updateCustomer,
    addInteraction,
    leads,
  } = useCrmStore((state) => ({
    users: state.users,
    customers: state.customers,
    interactions: state.interactions,
    updateCustomer: state.updateCustomer,
    addInteraction: state.addInteraction,
    leads: state.leads,
  }));

  const customer = customers.find((item) => item.id === customerId);
  const ownerName = customer ? users.find((user) => user.id === customer.ownerId)?.name ?? "Unassigned" : "";

  const customerInteractions = useMemo(
    () =>
      interactions
        .filter((interaction) => interaction.entityType === "customer" && interaction.entityId === customerId)
        .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)),
    [customerId, interactions],
  );

  const relatedLead = customer
    ? leads.find((lead) => lead.convertedCustomerId === customer.id || lead.companyName === customer.displayName)
    : undefined;

  const [editForm, setEditForm] = useState<EditFormState>({
    displayName: customer?.displayName ?? "",
    legalName: customer?.legalName ?? "",
    paymentTerms: customer?.paymentTerms ?? "",
    country: customer?.country ?? "",
    kycStatus: customer?.kycStatus ?? "Pending",
    status: customer?.status ?? "Draft",
  });

  if (!customer) {
    return (
      <EmptyState
        title="Customer not found"
        description="This customer may have been removed. Return to customer list to continue."
        cta={
          <button
            className={iconButtonPrimaryClass}
            onClick={() => navigate("/crm/customers")}
            title="Back to customers"
            aria-label="Back to customers"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />
    );
  }

  const saveEdit = () => {
    updateCustomer(customer.id, {
      displayName: editForm.displayName.trim(),
      legalName: editForm.legalName.trim(),
      paymentTerms: editForm.paymentTerms.trim(),
      country: editForm.country.trim(),
      kycStatus: editForm.kycStatus,
      status: editForm.status,
    });
    setPanelOpen(false);
    setMessage("Customer profile updated.");
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
              <Link className="hover:text-slate-700" to="/crm/customers">
                Customers
              </Link>
              <span>/</span>
            </nav>
            <h1 className="text-lg font-semibold leading-tight text-slate-900 sm:text-xl">
              {customer.displayName} ({customer.code})
            </h1>
            <StatusBadge status={customer.status} />
            <StatusBadge status={customer.kycStatus} />
          </div>
          <p className="mt-0.5 text-sm text-slate-600">{customer.legalName} | Owner: {ownerName}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            className={textButtonClass}
            onClick={() => navigate(`/orders?customerId=${encodeURIComponent(customer.id)}`)}
            title="View customer orders"
            aria-label="View customer orders"
          >
            Orders
          </button>
          <button
            className={iconButtonClass}
            onClick={() => navigate(-1)}
            title="Back"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            className={iconButtonClass}
            onClick={() => {
              const summary = window.prompt("Interaction summary", "Customer requested revised delivery window.");
              if (!summary) {
                return;
              }
              addInteraction({
                entityType: "customer",
                entityId: customer.id,
                interactionType: "Note",
                summary,
                actorId: customer.ownerId,
              });
              setMessage("Interaction logged.");
            }}
            title="Log interaction"
            aria-label="Log interaction"
          >
            <MessageSquare className="h-4 w-4" />
          </button>
          <button
            className={iconButtonClass}
            onClick={() => {
              setEditForm({
                displayName: customer.displayName,
                legalName: customer.legalName,
                paymentTerms: customer.paymentTerms,
                country: customer.country,
                kycStatus: customer.kycStatus,
                status: customer.status,
              });
              setPanelOpen(true);
            }}
            title="Edit customer"
            aria-label="Edit customer"
          >
            <SquarePen className="h-4 w-4" />
          </button>
        </div>
      </section>

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <section className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-panel">
            <div className="flex flex-wrap gap-2">
              {tabs.map((tab) => {
                const TabIcon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      activeTab === tab.id
                        ? "bg-slate-900 text-white"
                        : "border border-slate-300 text-slate-700 hover:bg-slate-100"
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
          </div>

          {activeTab === "overview" ? (
            <>
              <SummaryPanel
                title="Account Overview"
                items={[
                  { label: "Display Name", value: customer.displayName },
                  { label: "Legal Name", value: customer.legalName },
                  { label: "Country", value: customer.country },
                  { label: "Owner", value: ownerName },
                  { label: "Primary Contact", value: customer.contactInfo.primaryName || "Not set" },
                  { label: "Email", value: customer.contactInfo.email || "Not set" },
                  { label: "Phone / WhatsApp", value: customer.contactInfo.phone || "Not set" },
                ]}
              />
              {customer.intake ? (
                <SummaryPanel
                  title="Onboarding snapshot"
                  items={[
                    { label: "Address (intake)", value: customer.intake.streetAddress ?? "—" },
                    { label: "Parent group", value: customer.intake.parentGroup ?? "—" },
                    { label: "Lifecycle (intake)", value: customer.intake.lifecycleTier ?? "—" },
                    { label: "Organisation type", value: customer.intake.businessType ?? "—" },
                    { label: "Industry vertical", value: customer.intake.industry ?? "—" },
                    { label: "Operating model", value: customer.intake.businessSummary ?? "—" },
                    { label: "Primary material / grade", value: customer.intake.primaryMaterial ?? "—" },
                    {
                      label: "Projected demand (MT / yr)",
                      value:
                        customer.intake.annualDemandMt !== undefined
                          ? String(customer.intake.annualDemandMt)
                          : "—",
                    },
                    { label: "Target first delivery", value: customer.intake.expectedDeliveryDate ?? "—" },
                    { label: "Delivery / gate", value: customer.intake.deliveryLocation ?? "—" },
                    { label: "Source channel", value: customer.intake.enquirySource ?? "—" },
                    { label: "First touch date", value: customer.intake.enquiryReceivedOn ?? "—" },
                    { label: "Next touchpoint", value: customer.intake.nextFollowUp ?? "—" },
                    { label: "Next action type", value: customer.intake.followUpMode ?? "—" },
                    { label: "Pipeline notes", value: customer.intake.intakeNotes ?? "—" },
                  ]}
                />
              ) : null}
            </>
          ) : null}

          {activeTab === "commercial" ? (
            <SummaryPanel
              title="Commercial Terms"
              items={[
                { label: "Payment Terms", value: customer.paymentTerms },
                { label: "Rebate", value: customer.rebateApplicable ? "Applicable" : "Not Applicable" },
                { label: "Ports of Delivery", value: customer.portsOfDelivery.join(", ") || "Not set" },
              ]}
            />
          ) : null}

          {activeTab === "compliance" ? (
            <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Compliance Fields</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {Object.entries(customer.complianceFields).map(([key, value]) => (
                  <div key={key} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{key}</p>
                    <p className="mt-1 text-sm text-slate-900">{value}</p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {activeTab === "commitments" ? (
            <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Monthly Commitments</h3>
              <div className="mt-3 space-y-2">
                {customer.commitmentsByMonth.map((commitment) => (
                  <div
                    key={commitment.month}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3"
                  >
                    <span className="text-sm text-slate-700">{commitment.month}</span>
                    <span className="text-sm font-medium text-slate-900">
                      {commitment.quantity} {commitment.unit}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {activeTab === "interactions" ? (
            <ActivityTimeline events={customerInteractions.map((interaction) => interactionToTimelineEvent(interaction, users))} />
          ) : null}
        </section>

        <RightRail title="Related Records">
          <div className="space-y-2 text-sm text-slate-700">
            <p className="font-medium text-slate-900">Recent Activity</p>
            {customerInteractions.slice(0, 3).map((interaction) => (
              <div key={interaction.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2">
                <p className="font-medium">{interaction.interactionType}</p>
                <p className="text-xs text-slate-600">{interaction.summary}</p>
              </div>
            ))}
            {!customerInteractions.length ? <p className="text-xs text-slate-500">No interactions logged yet.</p> : null}
          </div>
          <div className="space-y-2 border-t border-slate-200 pt-3 text-sm">
            <p className="font-medium text-slate-900">Related Records</p>
            <Link
              className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              to="/quotes"
            >
              Open Quotations
            </Link>
            <Link
              className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              to="/proforma-invoices"
            >
              Open Proforma Invoices
            </Link>
            <Link
              className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              to={`/orders?customerId=${encodeURIComponent(customer.id)}`}
            >
              View All Orders
            </Link>
            {relatedLead ? (
              <Link
                className="block rounded-lg border border-slate-100 bg-slate-50 px-2 py-2 text-xs text-slate-700 transition hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                to={`/crm/leads/${relatedLead.id}`}
              >
                Converted from Lead: {relatedLead.companyName}
              </Link>
            ) : null}
          </div>
        </RightRail>
      </div>

      <SlidePanel open={panelOpen} title="Edit Customer" onClose={() => setPanelOpen(false)}>
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Display Name</span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={editForm.displayName}
              onChange={(event) => setEditForm((prev) => ({ ...prev, displayName: event.target.value }))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Legal Name</span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={editForm.legalName}
              onChange={(event) => setEditForm((prev) => ({ ...prev, legalName: event.target.value }))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Country</span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={editForm.country}
              onChange={(event) => setEditForm((prev) => ({ ...prev, country: event.target.value }))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Payment Terms</span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={editForm.paymentTerms}
              onChange={(event) => setEditForm((prev) => ({ ...prev, paymentTerms: event.target.value }))}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">KYC Status</span>
              <select
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={editForm.kycStatus}
                onChange={(event) =>
                  setEditForm((prev) => ({ ...prev, kycStatus: event.target.value as Customer["kycStatus"] }))
                }
              >
                <option value="Pending">Pending</option>
                <option value="Verified">Verified</option>
                <option value="Rejected">Rejected</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700">Customer Status</span>
              <select
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={editForm.status}
                onChange={(event) =>
                  setEditForm((prev) => ({ ...prev, status: event.target.value as Customer["status"] }))
                }
              >
                <option value="Draft">Draft</option>
                <option value="Active">Active</option>
                <option value="On Hold">On Hold</option>
                <option value="Compliance Review">Compliance Review</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              className={iconButtonClass}
              onClick={() => setPanelOpen(false)}
              title="Cancel"
              aria-label="Cancel"
            >
              <X className="h-4 w-4" />
            </button>
            <button
              className={iconButtonPrimaryClass}
              onClick={saveEdit}
              title="Save changes"
              aria-label="Save changes"
            >
              <Check className="h-4 w-4" />
            </button>
          </div>
        </div>
      </SlidePanel>
    </div>
  );
}

