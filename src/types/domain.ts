export type DemoRole =
  | "sales_manager"
  | "sales_head"
  | "finance_team"
  | "logistics_team"
  | "operations_team"
  | "admin";

export type RouteSection =
  | "home"
  | "sales"
  | "finance"
  | "execution"
  | "documentation"
  | "insights"
  | "admin";

export interface DashboardMetric {
  id: string;
  label: string;
  value: string;
  delta: string;
  trend: "up" | "down" | "flat";
}

export interface TimelineEvent {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  actor: string;
  entityRef?: string;
  route?: string;
  visibleTo: DemoRole[];
}

export interface ApprovalTask {
  id: string;
  module: string;
  reference: string;
  customer: string;
  requestedBy: string;
  dueDate: string;
  amount: string;
  status: "Pending Review" | "Pending Finance" | "Awaiting Clarification" | "Escalated";
  route: string;
  visibleTo: DemoRole[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: DemoRole;
  status: "Active" | "Inactive";
  lastLogin: string;
}

export type CustomerStatus = "Draft" | "Active" | "On Hold" | "Compliance Review";
export type KycStatus = "Pending" | "Verified" | "Rejected";

export interface CommitmentByMonth {
  month: string;
  quantity: number;
  unit: string;
}

export interface Customer {
  id: string;
  code: string;
  legalName: string;
  displayName: string;
  country: string;
  contactInfo: {
    primaryName: string;
    email: string;
    phone: string;
  };
  kycStatus: KycStatus;
  paymentTerms: string;
  rebateApplicable: boolean;
  portsOfDelivery: string[];
  commitmentsByMonth: CommitmentByMonth[];
  complianceFields: Record<string, string>;
  ownerId: string;
  status: CustomerStatus;
  /** Optional first-touch commercial snapshot (sales enquiry parity). */
  intake?: CustomerIntake;
}

export type LeadStage =
  | "New"
  | "Assigned"
  | "Contacted"
  | "Follow-up Due"
  | "Qualified"
  | "Converted"
  | "Dormant";

export type LeadCustomerLifecycle = "Prospect" | "Active" | "Inactive";
export type LeadBusinessType = "Manufacturer" | "Trader" | "Distributor" | "Other";
export type LeadIndustrySegment = "Glass" | "Ceramic" | "Construction" | "Chemicals" | "Other";
export type LeadFollowUpMode = "Call" | "Email" | "Meeting" | "WhatsApp";

/** Mirrors the sales enquiry capture block, stored on the customer when created from intake. */
export interface CustomerIntake {
  parentGroup?: string;
  streetAddress?: string;
  lifecycleTier?: LeadCustomerLifecycle;
  businessType?: LeadBusinessType;
  industry?: LeadIndustrySegment;
  businessSummary?: string;
  primaryMaterial?: string;
  annualDemandMt?: number;
  expectedDeliveryDate?: string;
  deliveryLocation?: string;
  enquirySource?: string;
  enquiryReceivedOn?: string;
  nextFollowUp?: string;
  followUpMode?: LeadFollowUpMode;
  intakeNotes?: string;
}

export interface LeadEnquiryProfile {
  parentGroup?: string;
  address?: string;
  contactPerson?: string;
  contactPhone?: string;
  contactEmail?: string;
  customerLifecycle?: LeadCustomerLifecycle;
  businessType?: LeadBusinessType;
  industry?: LeadIndustrySegment;
  businessSummary?: string;
  requestedProduct?: string;
  annualDemandMt?: number;
  expectedDeliveryDate?: string;
  deliveryLocation?: string;
  preferredPaymentTerms?: string;
  sourceChannel?: string;
  enquiryReceivedOn?: string;
  followUpMode?: LeadFollowUpMode;
}

export interface Lead {
  id: string;
  companyName: string;
  leadType: "Inbound" | "Referral" | "Outbound" | "Event";
  source: string;
  ownerId: string;
  stage: LeadStage;
  country: string;
  nextFollowUp: string;
  lastInteractionAt: string;
  notes: string;
  enquiryProfile?: LeadEnquiryProfile;
  convertedCustomerId?: string;
}

export interface Interaction {
  id: string;
  entityType: "lead" | "customer";
  entityId: string;
  interactionType: "Call" | "Email" | "Meeting" | "Note" | "Status Change";
  summary: string;
  timestamp: string;
  actorId: string;
  nextActionDate?: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  specSummary: string;
  uom: string;
  baseCurrency: "USD" | "INR" | "EUR";
  active: boolean;
}

export type PriceRuleScopeType = "customer" | "tier" | "currency";

export interface PriceRule {
  id: string;
  productId: string;
  scopeType: PriceRuleScopeType;
  scopeValue: string;
  currency: "USD" | "INR" | "EUR";
  unitPrice: number;
  effectiveFrom: string;
  effectiveTo: string;
  fxMode: "Spot" | "Fixed";
  status: "Active" | "Inactive";
}

export type QuoteStatus =
  | "Draft"
  | "Pending Sales Head"
  | "Pending Finance"
  | "Approved"
  | "Sent"
  | "Revised"
  | "Expired"
  | "Rejected";

export interface QuoteLineItem {
  id: string;
  productId: string;
  productName: string;
  description: string;
  quantity: number;
  uom: string;
  unitPrice: number;
  amount: number;
}

export interface QuoteTotals {
  subTotal: number;
  discountPercent: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  grandTotal: number;
}

export type QuoteApprovalStepStatus = "Not Started" | "Pending" | "Approved" | "Rejected";

export interface QuoteApprovalStep {
  id: string;
  step: string;
  role: DemoRole;
  status: QuoteApprovalStepStatus;
  actorId?: string;
  actedAt?: string;
  note?: string;
}

export interface QuoteVersion {
  id: string;
  versionNo: number;
  status: QuoteStatus;
  createdAt: string;
  createdBy: string;
  currency: "USD" | "INR" | "EUR";
  fxMode: "Spot" | "Fixed";
  fxRate: number;
  validityDate: string;
  lineItems: QuoteLineItem[];
  totals: QuoteTotals;
  notes?: string;
}

export interface QuoteActivity {
  id: string;
  quoteId: string;
  title: string;
  description: string;
  timestamp: string;
  actorId: string;
}

export interface Quote {
  id: string;
  quoteNo: string;
  customerId: string;
  businessUnit: "RM" | "RB";
  currency: "USD" | "INR" | "EUR";
  fxMode: "Spot" | "Fixed";
  fxRate: number;
  validityDate: string;
  status: QuoteStatus;
  versionNo: number;
  lineItems: QuoteLineItem[];
  discountPercent: number;
  taxPercent: number;
  totals: QuoteTotals;
  approvalTrail: QuoteApprovalStep[];
  versions: QuoteVersion[];
  sentAt?: string;
  createdBy: string;
  updatedAt: string;
}

export type PIStatus =
  | "Draft"
  | "Pending Approval"
  | "Approved"
  | "Sent"
  | "Accepted"
  | "Rejected"
  | "Cancelled";

export type PIAcceptanceState = "Pending" | "Accepted" | "Rejected";

export interface PICharges {
  freight: number;
  insurance: number;
  taxes: number;
  other: number;
}

export interface PIEmailLogEntry {
  id: string;
  timestamp: string;
  recipient: string;
  subject: string;
  status: "Sent" | "Failed";
}

export interface PICommercialTerms {
  orderReference?: string;
  billToName?: string;
  billToTaxId?: string;
  billingAddress?: string;
  deliveryLocation?: string;
  destinationCountry?: string;
  incoterm?: "CIF" | "FOB" | "CFR" | "EXW" | "DAP";
  portOfLoading?: string;
  portOfDischarge?: string;
  finalDestination?: string;
  paymentTerms?: string;
  validityDays?: number;
}

export interface ProformaInvoice {
  id: string;
  piNo: string;
  quoteId: string;
  customerId: string;
  currency: "USD" | "INR" | "EUR";
  lineItems: QuoteLineItem[];
  charges: PICharges;
  packingInstructions: string;
  specialInstructions: string;
  status: PIStatus;
  acceptanceState: PIAcceptanceState;
  emailLog: PIEmailLogEntry[];
  commercialTerms?: PICommercialTerms;
  createdBy: string;
  updatedAt: string;
}

export interface PIActivity {
  id: string;
  piId: string;
  title: string;
  description: string;
  timestamp: string;
  actorId: string;
}

export type PaymentInstrumentType =
  | "TT/SWIFT"
  | "LC-ImpExp-B2B"
  | "LC-PLC-CLC"
  | "SBLC"
  | "DP/Part Advance"
  | "CAD"
  | "Offline Adjustment";

export type PaymentReconciliationStatus =
  | "Draft"
  | "Pending Approval"
  | "Posted"
  | "Partial"
  | "Reconciled"
  | "Exception";

export interface PaymentProofFile {
  id: string;
  fileName: string;
  uploadedAt: string;
  uploadedBy: string;
  note?: string;
}

export interface PaymentSettlementDetails {
  paymentCategory?: "Advance (100%)" | "Advance (30%)" | "Partial" | "LC";
  receiptDate?: string;
  confirmationDate?: string;
  swiftOrUtrRef?: string;
  bankName?: string;
  receiptProofFile?: string;
  remarks?: string;
  lcNumber?: string;
  lcIssueDate?: string;
  lcExpiryDate?: string;
  lcValue?: number;
  lcSwiftRef?: string;
  lcCopyFile?: string;
  lcSwiftCopyFile?: string;
}

export interface Payment {
  id: string;
  paymentRef: string;
  piId: string;
  instrumentType: PaymentInstrumentType;
  amount: number;
  currency: "USD" | "INR" | "EUR";
  fxRate: number;
  partialPayment: boolean;
  approvalRequired: boolean;
  proofFiles: PaymentProofFile[];
  settlementDetails?: PaymentSettlementDetails;
  reconciliationStatus: PaymentReconciliationStatus;
  postedAt: string;
  createdBy: string;
  updatedAt: string;
}

export interface PaymentActivity {
  id: string;
  paymentId: string;
  title: string;
  description: string;
  timestamp: string;
  actorId: string;
}

export type LCMilestone =
  | "LC Received"
  | "Docs Required"
  | "Negotiation"
  | "Realization"
  | "Amended"
  | "Expiring Soon"
  | "Closed";

export type LCAmendmentStatus = "Draft" | "Approved" | "Rejected";
export type LCAlertSeverity = "Info" | "Warning" | "Critical";

export interface LCAmendment {
  id: string;
  date: string;
  summary: string;
  requestedBy: string;
  status: LCAmendmentStatus;
}

export interface LCChecklistItem {
  id: string;
  label: string;
  dueDate: string;
  status: "Pending" | "Ready";
}

export interface LCAlert {
  id: string;
  title: string;
  message: string;
  severity: LCAlertSeverity;
  dueDate: string;
  resolved: boolean;
}

export interface LCCase {
  id: string;
  lcNo: string;
  paymentId: string;
  paymentRef: string;
  piId: string;
  customerId: string;
  orderId?: string;
  shipmentId?: string;
  issuingBank: string;
  amount: number;
  currency: "USD" | "INR" | "EUR";
  expiryDate: string;
  terms: string;
  utilization: number;
  availableBalance: number;
  milestone: LCMilestone;
  referenceDetails?: {
    lcNumber?: string;
    issueDate?: string;
    swiftRef?: string;
    confirmedDate?: string;
    lcCopyFile?: string;
    swiftCopyFile?: string;
  };
  amendments: LCAmendment[];
  checklistItems: LCChecklistItem[];
  alerts: LCAlert[];
  createdBy: string;
  updatedAt: string;
}

export interface LCActivity {
  id: string;
  lcId: string;
  title: string;
  description: string;
  timestamp: string;
  actorId: string;
}

export type AcknowledgementStatus =
  | "Draft"
  | "Pending Finance Approval"
  | "Approved"
  | "Emailed"
  | "Ledger Synced";

export type LedgerSyncStatus = "Not Synced" | "Pending" | "Synced";

export interface Acknowledgement {
  id: string;
  ackNo: string;
  paymentId: string;
  paymentRef: string;
  piId: string;
  customerId: string;
  status: AcknowledgementStatus;
  receiptDate: string;
  approverId?: string;
  emailedAt?: string;
  ledgerSyncStatus: LedgerSyncStatus;
  createdBy: string;
  updatedAt: string;
}

export interface AcknowledgementActivity {
  id: string;
  acknowledgementId: string;
  title: string;
  description: string;
  timestamp: string;
  actorId: string;
}

export type SalesOrderStatus =
  | "Draft"
  | "Pending Review"
  | "Approved"
  | "Released to Operations"
  | "On Hold"
  | "Rejected";

export type SalesOrderComplianceStatus = "Pending" | "Cleared" | "Blocked";

export interface SalesOrderKycDocuments {
  poConfirmationFile?: string;
  panCopyFile?: string;
  gstCertificateFile?: string;
  iecCertificateFile?: string;
  signedKycFormFile?: string;
}

export interface SalesOrderKycChecklist {
  panVerified: boolean;
  gstActive: boolean;
  iecValid: boolean;
  customerNotBlacklisted: boolean;
  pricingApproved: boolean;
  deliveryAddressConfirmed: boolean;
}

export interface SalesOrderKycProfile {
  enquiryReference?: string;
  confirmationDate?: string;
  customerPoNumber?: string;
  panNumber?: string;
  gstNumber?: string;
  iecCode?: string;
  siteAddress?: string;
  documents: SalesOrderKycDocuments;
  checklist: SalesOrderKycChecklist;
}

export interface SalesOrder {
  id: string;
  orderNo: string;
  piId: string;
  paymentId?: string;
  customerId: string;
  amount: number;
  currency: "USD" | "INR" | "EUR";
  taxAmount: number;
  lineItems: QuoteLineItem[];
  riskFlags: string[];
  complianceStatus: SalesOrderComplianceStatus;
  kycProfile?: SalesOrderKycProfile;
  approvalTrail: QuoteApprovalStep[];
  status: SalesOrderStatus;
  releasedAt?: string;
  createdBy: string;
  updatedAt: string;
}

export interface SalesOrderActivity {
  id: string;
  orderId: string;
  title: string;
  description: string;
  timestamp: string;
  actorId: string;
}

export type FulfilmentAvailabilityStatus =
  | "Awaiting Allocation"
  | "Partially Reserved"
  | "Reserved"
  | "Production Requested"
  | "Packing Requested"
  | "Ready to Dispatch";

export type FulfilmentLineStatus = "Available" | "Short" | "Partial" | "Reserved";
export type FulfilmentPriority = "High" | "Medium" | "Low";

export interface FulfilmentLineAllocation {
  id: string;
  productId: string;
  productName: string;
  orderedQty: number;
  availableQty: number;
  reserveQty: number;
  status: FulfilmentLineStatus;
}

export interface FulfilmentTask {
  id: string;
  orderId: string;
  availabilityStatus: FulfilmentAvailabilityStatus;
  reservedQty: number;
  productionRequired: boolean;
  packingRequired: boolean;
  dispatchEta: string;
  priority: FulfilmentPriority;
  lineAllocations: FulfilmentLineAllocation[];
  updatedAt: string;
}

export interface FulfilmentActivity {
  id: string;
  orderId: string;
  title: string;
  description: string;
  timestamp: string;
  actorId: string;
}

export type ShipmentType = "Partial" | "Full";
export type ShipmentMode = "Road" | "Sea" | "Air" | "Rail";
export type ShipmentStatus = "Packed" | "Dispatched" | "In Transit" | "Delivered" | "Closed";

export interface ShipmentMilestoneEntry {
  id: string;
  status: ShipmentStatus;
  title: string;
  description: string;
  timestamp: string;
  actorId: string;
}

export interface Shipment {
  id: string;
  shipmentNo: string;
  orderId: string;
  partialOrFull: ShipmentType;
  shipmentQty: number;
  partner: string;
  mode: ShipmentMode;
  containerNo?: string;
  awbNo?: string;
  blNo?: string;
  etd: string;
  eta: string;
  status: ShipmentStatus;
  milestoneLog: ShipmentMilestoneEntry[];
  liveTrackingEnabled: boolean;
  lastSyncedAt: string;
  notes?: string;
  createdBy: string;
  updatedAt: string;
}

export type ShipmentDocumentApprovalStatus = "Missing" | "Draft" | "Ready for Approval" | "Approved";
export type ShipmentDocumentDistributionStatus =
  | "Not Sent"
  | "Sent to Customer"
  | "Sent to Forwarder"
  | "Internal Shared";

export interface ShipmentDocument {
  id: string;
  shipmentId: string;
  docType: string;
  version: number;
  approvalStatus: ShipmentDocumentApprovalStatus;
  uploadedBy: string;
  uploadedAt: string;
  recipients: string[];
  distributionStatus: ShipmentDocumentDistributionStatus;
  fileName: string;
}

export interface ShipmentDocumentActivity {
  id: string;
  shipmentId: string;
  documentId?: string;
  title: string;
  description: string;
  timestamp: string;
  actorId: string;
}

export type ArchiveEntityType =
  | "Shipment Document"
  | "Shipment"
  | "Sales Order"
  | "Proforma Invoice"
  | "Payment"
  | "Acknowledgement";

export interface ArchiveItem {
  id: string;
  entityType: ArchiveEntityType;
  entityId: string;
  reference: string;
  customer: string;
  year: string;
  orderNo?: string;
  shipmentNo?: string;
  searchableRefs: string[];
  path: string;
  sourceRoute?: string;
  updatedBy: string;
  updatedAt: string;
}

export interface ArchiveAuditEvent {
  id: string;
  archiveItemId: string;
  title: string;
  description: string;
  timestamp: string;
  actorId: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: DemoRole;
  status: "Active" | "Inactive";
  lastLogin: string;
}

export type ApprovalRuleModule = "Quotations" | "Sales Orders" | "Proforma Invoices";
export type ApprovalRuleStatus = "Active" | "Inactive";

export interface ApprovalRuleConfig {
  id: string;
  rule: string;
  appliesTo: ApprovalRuleModule;
  conditions: string;
  approvers: DemoRole[];
  status: ApprovalRuleStatus;
  helperText: string;
  updatedAt: string;
  updatedBy: string;
}

export type IntegrationStatus = "Connected" | "Degraded" | "Disconnected";
export type IntegrationEnvironment = "Sandbox" | "Production";

export interface IntegrationService {
  id: string;
  service: string;
  type: string;
  environment: IntegrationEnvironment;
  status: IntegrationStatus;
  lastSync: string;
}

export type SystemHealthStatus = "Healthy" | "Warning" | "Critical";

export interface SystemHealthMetric {
  id: string;
  metric: string;
  value: string;
  status: SystemHealthStatus;
  note: string;
  updatedAt: string;
}

export interface HealthLogEntry {
  id: string;
  service: string;
  message: string;
  status: "Info" | "Warning" | "Critical";
  timestamp: string;
}
