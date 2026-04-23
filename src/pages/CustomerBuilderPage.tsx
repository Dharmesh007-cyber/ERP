import { useMemo, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { PageHeader } from "../components/shared/PageHeader";
import { useCrmStore } from "../store/crm-store";
import type {
  Customer,
  LeadBusinessType,
  LeadCustomerLifecycle,
  LeadFollowUpMode,
  LeadIndustrySegment,
} from "../types/domain";

interface CustomerFormState {
  legalName: string;
  displayName: string;
  parentGroup: string;
  streetAddress: string;
  country: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  lifecycleTier: LeadCustomerLifecycle | "";
  businessType: LeadBusinessType | "";
  industry: LeadIndustrySegment | "";
  businessSummary: string;
  primaryMaterial: string;
  annualDemandMt: string;
  expectedDeliveryDate: string;
  deliveryLocation: string;
  paymentTerms: string;
  enquirySource: string;
  enquiryReceivedOn: string;
  nextFollowUp: string;
  followUpMode: LeadFollowUpMode | "";
  intakeNotes: string;
  ownerId: string;
  kycStatus: Customer["kycStatus"];
}

function defaultIntakeDates() {
  const today = new Date().toISOString().slice(0, 10);
  const next = new Date();
  next.setDate(next.getDate() + 7);
  return { enquiryReceivedOn: today, nextFollowUp: next.toISOString().slice(0, 10) };
}

const fieldInputClass = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
const formSectionClass = "space-y-3 rounded-lg border border-slate-100 bg-white p-4 shadow-panel";

function FieldLabel({ required, children }: { required?: boolean; children: React.ReactNode }) {
  return (
    <span className="text-sm font-medium text-slate-700">
      {children}
      {required ? <span className="text-red-600"> *</span> : null}
    </span>
  );
}

export function CustomerBuilderPage() {
  const navigate = useNavigate();
  const { users, createCustomer } = useCrmStore((state) => ({
    users: state.users,
    createCustomer: state.createCustomer,
  }));

  const defaultOwnerId = users[0]?.id ?? "";
  const [message, setMessage] = useState("");
  const [form, setForm] = useState<CustomerFormState>(() => {
    const dates = defaultIntakeDates();
    return {
      legalName: "",
      displayName: "",
      parentGroup: "",
      streetAddress: "",
      country: "India",
      contactName: "",
      contactPhone: "",
      contactEmail: "",
      lifecycleTier: "Prospect",
      businessType: "Manufacturer",
      industry: "Glass",
      businessSummary: "",
      primaryMaterial: "",
      annualDemandMt: "",
      expectedDeliveryDate: "",
      deliveryLocation: "",
      paymentTerms: "Advance",
      enquirySource: "Direct Call",
      enquiryReceivedOn: dates.enquiryReceivedOn,
      nextFollowUp: dates.nextFollowUp,
      followUpMode: "Call",
      intakeNotes: "",
      ownerId: defaultOwnerId,
      kycStatus: "Pending",
    };
  });

  const ownerOptions = useMemo(() => users.map((u) => ({ value: u.id, label: u.name })), [users]);

  const onSave = () => {
    const annual = Number(form.annualDemandMt);
    const missing: string[] = [];
    if (!form.displayName.trim()) missing.push("client / trade name");
    if (!form.legalName.trim()) missing.push("registered legal name");
    if (!form.streetAddress.trim()) missing.push("address");
    if (!form.country.trim()) missing.push("country");
    if (!form.contactName.trim()) missing.push("primary relationship owner");
    if (!form.contactEmail.trim()) missing.push("commercial inbox");
    if (!form.businessType) missing.push("organisation type");
    if (!form.industry) missing.push("industry vertical");
    if (!form.primaryMaterial.trim()) missing.push("primary material / grade");
    if (!Number.isFinite(annual) || annual <= 0) missing.push("projected annual demand (MT)");
    if (!form.paymentTerms.trim()) missing.push("payment terms");
    if (!form.enquiryReceivedOn) missing.push("first logged touch date");
    if (!form.nextFollowUp) missing.push("next committed touchpoint");
    if (!form.ownerId) missing.push("account owner");

    if (missing.length) {
      setMessage(`Please complete: ${missing.join(", ")}.`);
      return;
    }

    createCustomer({
      legalName: form.legalName.trim(),
      displayName: form.displayName.trim(),
      country: form.country.trim(),
      ownerId: form.ownerId,
      paymentTerms: form.paymentTerms.trim(),
      kycStatus: form.kycStatus,
      contactInfo: {
        primaryName: form.contactName.trim(),
        email: form.contactEmail.trim(),
        phone: form.contactPhone.trim(),
      },
      intake: {
        parentGroup: form.parentGroup.trim() || undefined,
        streetAddress: form.streetAddress.trim(),
        lifecycleTier: form.lifecycleTier || undefined,
        businessType: form.businessType || undefined,
        industry: form.industry || undefined,
        businessSummary: form.businessSummary.trim() || undefined,
        primaryMaterial: form.primaryMaterial.trim(),
        annualDemandMt: annual,
        expectedDeliveryDate: form.expectedDeliveryDate || undefined,
        deliveryLocation: form.deliveryLocation.trim() || undefined,
        enquirySource: form.enquirySource.trim() || undefined,
        enquiryReceivedOn: form.enquiryReceivedOn,
        nextFollowUp: form.nextFollowUp,
        followUpMode: form.followUpMode || undefined,
        intakeNotes: form.intakeNotes.trim() || undefined,
      },
    });

    navigate("/crm/customers");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="New Customer"
        subtitle="Capture the initial client intake profile and enquiry details (dashboard-style full page, like Orders)."
        primaryAction={
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-3 text-sm font-medium text-white transition hover:bg-slate-800"
            onClick={onSave}
            title="Save customer"
            aria-label="Save customer"
          >
            <Check className="h-4 w-4" />
            Save
          </button>
        }
        secondaryActions={
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onClick={() => navigate(-1)}
            title="Back"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        }
      />

      {message ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{message}</div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <section className="space-y-4">
          <div className={formSectionClass}>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Client profile</h3>
            <label className="block space-y-1">
              <FieldLabel required>Client / trade name</FieldLabel>
              <input
                className={fieldInputClass}
                placeholder="e.g. Fenix Glass Ltd"
                value={form.displayName}
                onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <FieldLabel required>Registered legal name</FieldLabel>
              <input
                className={fieldInputClass}
                placeholder="As on tax / registry documents"
                value={form.legalName}
                onChange={(e) => setForm((p) => ({ ...p, legalName: e.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <FieldLabel>Parent group or holding</FieldLabel>
              <input
                className={fieldInputClass}
                placeholder="e.g. Fenix Group"
                value={form.parentGroup}
                onChange={(e) => setForm((p) => ({ ...p, parentGroup: e.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <FieldLabel required>Registered or site address</FieldLabel>
              <textarea
                className={`${fieldInputClass} min-h-[80px] resize-y`}
                placeholder="Full address"
                value={form.streetAddress}
                onChange={(e) => setForm((p) => ({ ...p, streetAddress: e.target.value }))}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <FieldLabel required>Operating country</FieldLabel>
                <input
                  className={fieldInputClass}
                  placeholder="India"
                  value={form.country}
                  onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
                />
              </label>
              <label className="block space-y-1">
                <FieldLabel>Lifecycle stage</FieldLabel>
                <select
                  className={fieldInputClass}
                  value={form.lifecycleTier}
                  onChange={(e) => setForm((p) => ({ ...p, lifecycleTier: e.target.value as LeadCustomerLifecycle | "" }))}
                >
                  <option value="Prospect">Prospect</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <FieldLabel required>Primary relationship owner (contact)</FieldLabel>
              <input
                className={fieldInputClass}
                placeholder="Name"
                value={form.contactName}
                onChange={(e) => setForm((p) => ({ ...p, contactName: e.target.value }))}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <FieldLabel>Direct line / WhatsApp</FieldLabel>
                <input
                  className={fieldInputClass}
                  placeholder="+91 …"
                  value={form.contactPhone}
                  onChange={(e) => setForm((p) => ({ ...p, contactPhone: e.target.value }))}
                />
              </label>
              <label className="block space-y-1">
                <FieldLabel required>Commercial inbox</FieldLabel>
                <input
                  type="email"
                  className={fieldInputClass}
                  placeholder="email@company.com"
                  value={form.contactEmail}
                  onChange={(e) => setForm((p) => ({ ...p, contactEmail: e.target.value }))}
                />
              </label>
            </div>
          </div>

          <div className={formSectionClass}>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Organisation & market context</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <FieldLabel required>Organisation type</FieldLabel>
                <select
                  className={fieldInputClass}
                  value={form.businessType}
                  onChange={(e) => setForm((p) => ({ ...p, businessType: e.target.value as LeadBusinessType | "" }))}
                >
                  <option value="Manufacturer">Manufacturer</option>
                  <option value="Trader">Trader</option>
                  <option value="Distributor">Distributor</option>
                  <option value="Other">Other</option>
                </select>
              </label>
              <label className="block space-y-1">
                <FieldLabel required>Industry vertical</FieldLabel>
                <select
                  className={fieldInputClass}
                  value={form.industry}
                  onChange={(e) => setForm((p) => ({ ...p, industry: e.target.value as LeadIndustrySegment | "" }))}
                >
                  <option value="Glass">Glass</option>
                  <option value="Ceramic">Ceramic</option>
                  <option value="Construction">Construction</option>
                  <option value="Chemicals">Chemicals</option>
                  <option value="Other">Other</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <FieldLabel>Operating model & markets</FieldLabel>
              <textarea
                className={`${fieldInputClass} min-h-[72px] resize-y`}
                placeholder="e.g. Manufacturer of float glass, exports to MENA…"
                value={form.businessSummary}
                onChange={(e) => setForm((p) => ({ ...p, businessSummary: e.target.value }))}
              />
            </label>
          </div>

          <div className={formSectionClass}>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Material & commercial intent</h3>
            <label className="block space-y-1">
              <FieldLabel required>Primary material / grade</FieldLabel>
              <input
                className={fieldInputClass}
                placeholder="e.g. Soda Feldspar 325 Mesh"
                value={form.primaryMaterial}
                onChange={(e) => setForm((p) => ({ ...p, primaryMaterial: e.target.value }))}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <FieldLabel required>Projected annual demand (MT)</FieldLabel>
                <input
                  type="number"
                  min={0}
                  step={1}
                  className={fieldInputClass}
                  placeholder="500"
                  value={form.annualDemandMt}
                  onChange={(e) => setForm((p) => ({ ...p, annualDemandMt: e.target.value }))}
                />
              </label>
              <label className="block space-y-1">
                <FieldLabel>Target first delivery</FieldLabel>
                <input
                  type="date"
                  className={fieldInputClass}
                  value={form.expectedDeliveryDate}
                  onChange={(e) => setForm((p) => ({ ...p, expectedDeliveryDate: e.target.value }))}
                />
              </label>
            </div>
            <label className="block space-y-1">
              <FieldLabel>Preferred discharge or plant gate</FieldLabel>
              <input
                className={fieldInputClass}
                placeholder="e.g. Hyderabad, Plant 2"
                value={form.deliveryLocation}
                onChange={(e) => setForm((p) => ({ ...p, deliveryLocation: e.target.value }))}
              />
            </label>
            <label className="block space-y-1">
              <FieldLabel required>Commercial payment posture</FieldLabel>
              <input
                className={fieldInputClass}
                placeholder="Advance"
                value={form.paymentTerms}
                onChange={(e) => setForm((p) => ({ ...p, paymentTerms: e.target.value }))}
              />
            </label>
          </div>

          <div className={formSectionClass}>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Pipeline touchpoints</h3>
            <label className="block space-y-1">
              <FieldLabel>Source channel</FieldLabel>
              <select
                className={fieldInputClass}
                value={form.enquirySource}
                onChange={(e) => setForm((p) => ({ ...p, enquirySource: e.target.value }))}
              >
                <option value="Direct Call">Direct Call</option>
                <option value="Website">Website</option>
                <option value="Referral">Referral</option>
                <option value="Trade show / Event">Trade show / Event</option>
                <option value="Partner intro">Partner intro</option>
                <option value="Outbound">Outbound</option>
              </select>
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <FieldLabel required>First logged touch date</FieldLabel>
                <input
                  type="date"
                  className={fieldInputClass}
                  value={form.enquiryReceivedOn}
                  onChange={(e) => setForm((p) => ({ ...p, enquiryReceivedOn: e.target.value }))}
                />
              </label>
              <label className="block space-y-1">
                <FieldLabel required>Next committed touchpoint</FieldLabel>
                <input
                  type="date"
                  className={fieldInputClass}
                  value={form.nextFollowUp}
                  onChange={(e) => setForm((p) => ({ ...p, nextFollowUp: e.target.value }))}
                />
              </label>
            </div>
            <label className="block space-y-1">
              <FieldLabel>Next action type</FieldLabel>
              <select
                className={fieldInputClass}
                value={form.followUpMode}
                onChange={(e) => setForm((p) => ({ ...p, followUpMode: e.target.value as LeadFollowUpMode | "" }))}
              >
                <option value="Call">Call</option>
                <option value="Email">Email</option>
                <option value="Meeting">Meeting</option>
                <option value="WhatsApp">WhatsApp</option>
              </select>
            </label>
            <label className="block space-y-1">
              <FieldLabel>Pipeline commentary</FieldLabel>
              <textarea
                className={`${fieldInputClass} min-h-[90px] resize-y`}
                placeholder="Special requirements, competitor intel, pricing feedback…"
                value={form.intakeNotes}
                onChange={(e) => setForm((p) => ({ ...p, intakeNotes: e.target.value }))}
              />
            </label>
          </div>
        </section>

        <aside className="space-y-4">
          <div className={formSectionClass}>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Account setup</h3>
            <label className="block space-y-1">
              <FieldLabel required>Account owner</FieldLabel>
              <select
                className={fieldInputClass}
                value={form.ownerId}
                onChange={(e) => setForm((p) => ({ ...p, ownerId: e.target.value }))}
              >
                {ownerOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <FieldLabel>KYC desk status</FieldLabel>
              <select
                className={fieldInputClass}
                value={form.kycStatus}
                onChange={(e) => setForm((p) => ({ ...p, kycStatus: e.target.value as Customer["kycStatus"] }))}
              >
                <option value="Pending">Pending</option>
                <option value="Verified">Verified</option>
                <option value="Rejected">Rejected</option>
              </select>
            </label>
          </div>
        </aside>
      </div>
    </div>
  );
}

