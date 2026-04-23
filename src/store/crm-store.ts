import { shallow } from "zustand/shallow";
import { createWithEqualityFn } from "zustand/traditional";
import { persist } from "zustand/middleware";

import { crmUsers, seedCustomers, seedInteractions, seedLeads } from "../data/fixtures/crm";
import type {
  Customer,
  CustomerIntake,
  CustomerStatus,
  Interaction,
  Lead,
  LeadEnquiryProfile,
  LeadStage,
  User,
} from "../types/domain";

const leadStageFlow: LeadStage[] = [
  "New",
  "Assigned",
  "Contacted",
  "Follow-up Due",
  "Qualified",
  "Converted",
  "Dormant",
];

const nowString = () => new Date().toISOString().slice(0, 16).replace("T", " ");
const todayString = () => new Date().toISOString().slice(0, 10);
const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

function compactIntake(raw: CustomerIntake): CustomerIntake | undefined {
  const out: CustomerIntake = {};
  (Object.entries(raw) as [keyof CustomerIntake, CustomerIntake[keyof CustomerIntake]][]).forEach(
    ([key, value]) => {
      if (value === undefined || value === "") {
        return;
      }
      if (typeof value === "number" && !Number.isFinite(value)) {
        return;
      }
      (out as Record<string, unknown>)[key] = value;
    },
  );
  return Object.keys(out).length ? out : undefined;
}

function leadToCustomerIntake(lead: Lead, profile?: LeadEnquiryProfile): CustomerIntake {
  if (!profile) {
    return {
      nextFollowUp: lead.nextFollowUp,
      enquirySource: lead.source,
      intakeNotes: lead.notes,
    };
  }
  return {
    parentGroup: profile.parentGroup,
    streetAddress: profile.address,
    lifecycleTier: profile.customerLifecycle,
    businessType: profile.businessType,
    industry: profile.industry,
    businessSummary: profile.businessSummary,
    primaryMaterial: profile.requestedProduct,
    annualDemandMt: profile.annualDemandMt,
    expectedDeliveryDate: profile.expectedDeliveryDate,
    deliveryLocation: profile.deliveryLocation,
    enquirySource: profile.sourceChannel ?? lead.source,
    enquiryReceivedOn: profile.enquiryReceivedOn,
    nextFollowUp: lead.nextFollowUp,
    followUpMode: profile.followUpMode,
    intakeNotes: lead.notes,
  };
}

interface CreateCustomerInput {
  legalName: string;
  displayName: string;
  country: string;
  ownerId: string;
  paymentTerms: string;
  kycStatus: Customer["kycStatus"];
  contactInfo?: Customer["contactInfo"];
  intake?: CustomerIntake;
}

interface CreateLeadInput {
  companyName: string;
  leadType: Lead["leadType"];
  source: string;
  ownerId: string;
  country: string;
  nextFollowUp: string;
  notes: string;
  enquiryProfile?: LeadEnquiryProfile;
}

interface CreateInteractionInput {
  entityType: Interaction["entityType"];
  entityId: string;
  interactionType: Interaction["interactionType"];
  summary: string;
  actorId: string;
  nextActionDate?: string;
}

interface CrmStoreState {
  users: User[];
  customers: Customer[];
  leads: Lead[];
  interactions: Interaction[];
  createCustomer: (input: CreateCustomerInput) => Customer;
  updateCustomer: (customerId: string, patch: Partial<Customer>) => void;
  duplicateCustomer: (customerId: string) => Customer | undefined;
  setCustomerStatus: (customerId: string, status: CustomerStatus) => void;
  createLead: (input: CreateLeadInput) => Lead;
  updateLead: (leadId: string, patch: Partial<Lead>) => void;
  moveLeadStage: (leadId: string, stage: LeadStage) => void;
  advanceLeadStage: (leadId: string) => void;
  assignLeadOwner: (leadId: string, ownerId: string) => void;
  addInteraction: (input: CreateInteractionInput) => Interaction;
  convertLeadToCustomer: (leadId: string) => Customer | undefined;
}

export const useCrmStore = createWithEqualityFn<CrmStoreState>()(
  persist(
    (set, get) => ({
      users: crmUsers,
      customers: seedCustomers,
      leads: seedLeads,
      interactions: seedInteractions,
      createCustomer: (input) => {
        const nextCode = `CUS-${String(get().customers.length + 1).padStart(3, "0")}`;
        const contactInfo = input.contactInfo ?? { primaryName: "", email: "", phone: "" };
        const intake = input.intake ? compactIntake(input.intake) : undefined;
        const delivery = intake?.deliveryLocation?.trim();
        const customer: Customer = {
          id: makeId("cust"),
          code: nextCode,
          legalName: input.legalName,
          displayName: input.displayName,
          country: input.country,
          contactInfo,
          kycStatus: input.kycStatus,
          paymentTerms: input.paymentTerms,
          rebateApplicable: false,
          portsOfDelivery: delivery ? [delivery] : [],
          commitmentsByMonth: [],
          complianceFields: {},
          ownerId: input.ownerId,
          status: "Draft",
          intake,
        };

        set((state) => ({ customers: [customer, ...state.customers] }));
        return customer;
      },
      updateCustomer: (customerId, patch) => {
        set((state) => ({
          customers: state.customers.map((customer) =>
            customer.id === customerId ? { ...customer, ...patch } : customer,
          ),
        }));
      },
      duplicateCustomer: (customerId) => {
        const source = get().customers.find((customer) => customer.id === customerId);
        if (!source) {
          return undefined;
        }
        const nextCode = `CUS-${String(get().customers.length + 1).padStart(3, "0")}`;
        const duplicated: Customer = {
          ...source,
          id: makeId("cust"),
          code: nextCode,
          displayName: `${source.displayName} Copy`,
          legalName: `${source.legalName} (Copy)`,
          status: "Draft",
        };
        set((state) => ({ customers: [duplicated, ...state.customers] }));
        return duplicated;
      },
      setCustomerStatus: (customerId, status) => {
        set((state) => ({
          customers: state.customers.map((customer) =>
            customer.id === customerId ? { ...customer, status } : customer,
          ),
        }));
      },
      createLead: (input) => {
        const lead: Lead = {
          id: makeId("lead"),
          companyName: input.companyName,
          leadType: input.leadType,
          source: input.source,
          ownerId: input.ownerId,
          stage: "New",
          country: input.country,
          nextFollowUp: input.nextFollowUp,
          lastInteractionAt: nowString(),
          notes: input.notes,
          enquiryProfile: input.enquiryProfile,
        };
        set((state) => ({ leads: [lead, ...state.leads] }));
        return lead;
      },
      updateLead: (leadId, patch) => {
        set((state) => ({
          leads: state.leads.map((lead) => (lead.id === leadId ? { ...lead, ...patch } : lead)),
        }));
      },
      moveLeadStage: (leadId, stage) => {
        set((state) => ({
          leads: state.leads.map((lead) =>
            lead.id === leadId ? { ...lead, stage, lastInteractionAt: nowString() } : lead,
          ),
        }));
      },
      advanceLeadStage: (leadId) => {
        const lead = get().leads.find((item) => item.id === leadId);
        if (!lead) {
          return;
        }
        const idx = leadStageFlow.indexOf(lead.stage);
        if (idx === -1 || idx === leadStageFlow.length - 1) {
          return;
        }
        get().moveLeadStage(leadId, leadStageFlow[idx + 1]);
      },
      assignLeadOwner: (leadId, ownerId) => {
        set((state) => ({
          leads: state.leads.map((lead) => (lead.id === leadId ? { ...lead, ownerId } : lead)),
        }));
      },
      addInteraction: (input) => {
        const interaction: Interaction = {
          id: makeId("int"),
          entityType: input.entityType,
          entityId: input.entityId,
          interactionType: input.interactionType,
          summary: input.summary,
          timestamp: nowString(),
          actorId: input.actorId,
          nextActionDate: input.nextActionDate,
        };
        set((state) => ({ interactions: [interaction, ...state.interactions] }));

        if (input.entityType === "lead") {
          set((state) => ({
            leads: state.leads.map((lead) =>
              lead.id === input.entityId
                ? {
                    ...lead,
                    lastInteractionAt: interaction.timestamp,
                    nextFollowUp: input.nextActionDate ?? lead.nextFollowUp,
                  }
                : lead,
            ),
          }));
        }

        return interaction;
      },
      convertLeadToCustomer: (leadId) => {
        const state = get();
        const lead = state.leads.find((item) => item.id === leadId);
        if (!lead) {
          return undefined;
        }

        if (lead.convertedCustomerId) {
          return state.customers.find((item) => item.id === lead.convertedCustomerId);
        }

        const profile = lead.enquiryProfile;
        const paymentTerms = profile?.preferredPaymentTerms?.trim() || "Advance";
        const intakeRaw = leadToCustomerIntake(lead, profile);
        const customer = get().createCustomer({
          legalName: lead.companyName,
          displayName: lead.companyName,
          country: lead.country,
          ownerId: lead.ownerId,
          paymentTerms,
          kycStatus: "Pending",
          contactInfo: profile
            ? {
                primaryName: profile.contactPerson ?? "",
                email: profile.contactEmail ?? "",
                phone: profile.contactPhone ?? "",
              }
            : undefined,
          intake: intakeRaw,
        });

        set((current) => ({
          leads: current.leads.map((item) =>
            item.id === leadId
              ? {
                  ...item,
                  stage: "Converted",
                  convertedCustomerId: customer.id,
                  lastInteractionAt: nowString(),
                }
              : item,
          ),
        }));

        const leadHistory = state.interactions.filter(
          (interaction) => interaction.entityType === "lead" && interaction.entityId === leadId,
        );
        const copiedHistory = leadHistory.map((interaction) => ({
          ...interaction,
          id: makeId("int"),
          entityType: "customer" as const,
          entityId: customer.id,
          summary: `Lead history: ${interaction.summary}`,
        }));

        set((current) => ({
          interactions: [
            {
              id: makeId("int"),
              entityType: "lead",
              entityId: leadId,
              interactionType: "Status Change",
              summary: `Converted to customer ${customer.code}.`,
              timestamp: nowString(),
              actorId: lead.ownerId,
            },
            {
              id: makeId("int"),
              entityType: "customer",
              entityId: customer.id,
              interactionType: "Status Change",
              summary: `Customer profile generated from lead ${lead.companyName}.`,
              timestamp: nowString(),
              actorId: lead.ownerId,
              nextActionDate: todayString(),
            },
            ...copiedHistory,
            ...current.interactions,
          ],
        }));

        return customer;
      },
    }),
    {
      name: "erp-demo-crm-store",
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<CrmStoreState> | undefined) ?? {};
        return {
          ...currentState,
          ...persisted,
          users: Array.isArray(persisted.users) && persisted.users.length ? persisted.users : currentState.users,
          customers: Array.isArray(persisted.customers) ? persisted.customers : currentState.customers,
          leads: Array.isArray(persisted.leads) ? persisted.leads : currentState.leads,
          interactions: Array.isArray(persisted.interactions) ? persisted.interactions : currentState.interactions,
        };
      },
    },
  ),
  shallow,
);


