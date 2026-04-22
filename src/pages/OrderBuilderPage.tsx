import { useMemo, useState } from "react";
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { EmptyState } from "../components/shared/EmptyState";
import { LineItemTable } from "../components/shared/LineItemTable";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { roleMeta } from "../config/roles";
import { useAdminStore } from "../store/admin-store";
import { useCrmStore } from "../store/crm-store";
import { useDemoStore } from "../store/demo-store";
import { usePaymentStore } from "../store/payment-store";
import { useProductPricingStore } from "../store/product-pricing-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import { useSalesOrderStore } from "../store/order-store";
import type { QuoteLineItem, SalesOrderComplianceStatus, SalesOrderKycChecklist } from "../types/domain";

const riskFlagOptions = [
  "Partial payment pending",
  "Insurance certificate pending",
  "Credit limit watch",
  "Compliance docs pending",
];

const cloneLineItems = (items: QuoteLineItem[]) =>
  items.map((item) => ({
    ...item,
    id: `so-li-${item.id}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
  }));

const todayString = () => new Date().toISOString().slice(0, 10);

const emptyKycChecklist = (): SalesOrderKycChecklist => ({
  panVerified: false,
  gstActive: false,
  iecValid: false,
  customerNotBlacklisted: false,
  pricingApproved: false,
  deliveryAddressConfirmed: false,
});

function extractKycDefaults(customer?: { complianceFields: Record<string, string> }) {
  const compliance = customer?.complianceFields ?? {};
  return {
    panNumber: compliance.pan ?? "",
    gstNumber: compliance.gstin ?? compliance.gst ?? "",
    iecCode: compliance.iec ?? "",
  };
}

function actorIdForRole(role: string, users: { id: string; role: string }[]) {
  return users.find((user) => user.role === role)?.id ?? users[0]?.id ?? "usr-sales-01";
}

function defaultRiskFlagsForPayment(payment?: { approvalRequired: boolean }) {
  return payment?.approvalRequired ? ["Partial payment pending"] : [];
}

export function OrderBuilderPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedPiId = searchParams.get("piId") ?? "";
  const preselectedPaymentId = searchParams.get("paymentId") ?? "";

  const currentRole = useDemoStore((state) => state.currentRole);
  const users = useCrmStore((state) => state.users);
  const customers = useCrmStore((state) => state.customers);
  const products = useProductPricingStore((state) => state.products);
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({
    proformaInvoices: state.proformaInvoices,
  }));
  const { payments } = usePaymentStore((state) => ({
    payments: state.payments,
  }));
  const { createSalesOrder, submitOrderForReview } = useSalesOrderStore((state) => ({
    createSalesOrder: state.createSalesOrder,
    submitOrderForReview: state.submitOrderForReview,
  }));
  const orderRule = useAdminStore((state) =>
    state.approvalRules.find((rule) => rule.appliesTo === "Sales Orders" && rule.status === "Active"),
  );

  const actorId = actorIdForRole(currentRole, users);

  const acceptedPIs = useMemo(
    () => proformaInvoices.filter((pi) => pi.status === "Accepted"),
    [proformaInvoices],
  );
  const fallbackPIs = useMemo(
    () => proformaInvoices.filter((pi) => pi.status === "Approved" || pi.status === "Sent"),
    [proformaInvoices],
  );
  const candidatePIs = acceptedPIs.length ? acceptedPIs : fallbackPIs;
  const fallbackMode = !acceptedPIs.length;

  const initialPI =
    candidatePIs.find((pi) => pi.id === preselectedPiId) ??
    (preselectedPiId ? proformaInvoices.find((pi) => pi.id === preselectedPiId) : undefined) ??
    candidatePIs[0];
  const initialPaymentsForPI = initialPI ? payments.filter((payment) => payment.piId === initialPI.id) : [];
  const initialPayment =
    initialPaymentsForPI.find((payment) => payment.id === preselectedPaymentId) ??
    initialPaymentsForPI[0];
  const initialCustomer = initialPI ? customers.find((item) => item.id === initialPI.customerId) : undefined;
  const initialKycDefaults = extractKycDefaults(initialCustomer);

  const [selectedPiId, setSelectedPiId] = useState(initialPI?.id ?? "");
  const [selectedPaymentId, setSelectedPaymentId] = useState(initialPayment?.id ?? "");
  const [lineItems, setLineItems] = useState<QuoteLineItem[]>(initialPI ? cloneLineItems(initialPI.lineItems) : []);
  const [taxAmount, setTaxAmount] = useState(initialPI?.charges.taxes ?? 0);
  const [complianceStatus, setComplianceStatus] = useState<SalesOrderComplianceStatus>("Pending");
  const [riskFlags, setRiskFlags] = useState<string[]>(defaultRiskFlagsForPayment(initialPayment));
  const [enquiryReference, setEnquiryReference] = useState(initialPI?.commercialTerms?.orderReference ?? "");
  const [confirmationDate, setConfirmationDate] = useState(todayString());
  const [customerPoNumber, setCustomerPoNumber] = useState("");
  const [panNumber, setPanNumber] = useState(initialKycDefaults.panNumber);
  const [gstNumber, setGstNumber] = useState(initialKycDefaults.gstNumber);
  const [iecCode, setIecCode] = useState(initialKycDefaults.iecCode);
  const [siteAddress, setSiteAddress] = useState(initialPI?.commercialTerms?.deliveryLocation ?? "");
  const [poConfirmationFile, setPoConfirmationFile] = useState("");
  const [panCopyFile, setPanCopyFile] = useState("");
  const [gstCertificateFile, setGstCertificateFile] = useState("");
  const [iecCertificateFile, setIecCertificateFile] = useState("");
  const [signedKycFormFile, setSignedKycFormFile] = useState("");
  const [kycChecklist, setKycChecklist] = useState<SalesOrderKycChecklist>({
    ...emptyKycChecklist(),
    panVerified: Boolean(initialKycDefaults.panNumber),
    gstActive: Boolean(initialKycDefaults.gstNumber),
    iecValid: Boolean(initialKycDefaults.iecCode),
    deliveryAddressConfirmed: Boolean(initialPI?.commercialTerms?.deliveryLocation),
  });
  const [message, setMessage] = useState("");

  const selectedPI = proformaInvoices.find((pi) => pi.id === selectedPiId);
  const selectedPayments = payments.filter((payment) => payment.piId === selectedPiId);
  const selectedPayment = selectedPayments.find((payment) => payment.id === selectedPaymentId);
  const customer = selectedPI ? customers.find((item) => item.id === selectedPI.customerId) : undefined;

  const lineSubTotal = lineItems.reduce((sum, item) => sum + item.amount, 0);
  const grandTotal = lineSubTotal + taxAmount;
  const kycChecksDone = Object.values(kycChecklist).filter(Boolean).length;
  const headerButtonClass =
    "inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50";
  const headerPrimaryButtonClass =
    "inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-800";

  const onPIChange = (piId: string) => {
    setSelectedPiId(piId);
    const nextPI = proformaInvoices.find((pi) => pi.id === piId);
    const nextCustomer = nextPI ? customers.find((item) => item.id === nextPI.customerId) : undefined;
    const nextKycDefaults = extractKycDefaults(nextCustomer);
    const nextPayments = payments.filter((payment) => payment.piId === piId);
    const nextPayment = nextPayments[0];
    setSelectedPaymentId(nextPayment?.id ?? "");
    setLineItems(nextPI ? cloneLineItems(nextPI.lineItems) : []);
    setTaxAmount(nextPI?.charges.taxes ?? 0);
    setRiskFlags(defaultRiskFlagsForPayment(nextPayment));
    setEnquiryReference(nextPI?.commercialTerms?.orderReference ?? "");
    setConfirmationDate(todayString());
    setCustomerPoNumber("");
    setPanNumber(nextKycDefaults.panNumber);
    setGstNumber(nextKycDefaults.gstNumber);
    setIecCode(nextKycDefaults.iecCode);
    setSiteAddress(nextPI?.commercialTerms?.deliveryLocation ?? "");
    setPoConfirmationFile("");
    setPanCopyFile("");
    setGstCertificateFile("");
    setIecCertificateFile("");
    setSignedKycFormFile("");
    setKycChecklist({
      ...emptyKycChecklist(),
      panVerified: Boolean(nextKycDefaults.panNumber),
      gstActive: Boolean(nextKycDefaults.gstNumber),
      iecValid: Boolean(nextKycDefaults.iecCode),
      deliveryAddressConfirmed: Boolean(nextPI?.commercialTerms?.deliveryLocation),
    });
  };

  const toggleRiskFlag = (flag: string) => {
    setRiskFlags((prev) => (prev.includes(flag) ? prev.filter((item) => item !== flag) : [...prev, flag]));
  };

  const onCreateOrder = (submitForReviewAfterCreate: boolean) => {
    if (!selectedPI) {
      setMessage("Select a PI to create order.");
      return;
    }
    if (!lineItems.length) {
      setMessage("Add at least one line item.");
      return;
    }
    if (!selectedPaymentId) {
      setMessage("Select a linked payment before creating order.");
      return;
    }
    if (selectedPI.status !== "Accepted" && !selectedPayment) {
      setMessage("Order creation requires accepted PI or valid payment context.");
      return;
    }
    if (!confirmationDate || !panNumber.trim() || !gstNumber.trim() || !iecCode.trim()) {
      setMessage("Complete order intake date and mandatory KYC identifiers (PAN, GST, IEC).");
      return;
    }

    const order = createSalesOrder({
      piId: selectedPI.id,
      paymentId: selectedPaymentId,
      customerId: selectedPI.customerId,
      amount: grandTotal,
      currency: selectedPI.currency,
      taxAmount,
      lineItems,
      riskFlags,
      complianceStatus,
      kycProfile: {
        enquiryReference: enquiryReference.trim() || undefined,
        confirmationDate,
        customerPoNumber: customerPoNumber.trim() || undefined,
        panNumber: panNumber.trim(),
        gstNumber: gstNumber.trim(),
        iecCode: iecCode.trim(),
        siteAddress: siteAddress.trim() || undefined,
        documents: {
          poConfirmationFile: poConfirmationFile.trim() || undefined,
          panCopyFile: panCopyFile.trim() || undefined,
          gstCertificateFile: gstCertificateFile.trim() || undefined,
          iecCertificateFile: iecCertificateFile.trim() || undefined,
          signedKycFormFile: signedKycFormFile.trim() || undefined,
        },
        checklist: { ...kycChecklist },
      },
      createdBy: actorId,
    });

    if (submitForReviewAfterCreate) {
      submitOrderForReview(order.id, actorId);
    }

    navigate(`/orders/${order.id}`);
  };

  if (!candidatePIs.length) {
    return (
      <EmptyState
        title="No PI context available for order creation"
        description="Accept a PI and record payment context first, then create an order."
        cta={
          <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white" onClick={() => navigate("/proforma-invoices")}>
            Open Proforma Invoices
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="New Order"
        subtitle="Create the order from PI and payment context, review risk/compliance, and submit it into review."
        chips={
          <div className="flex gap-2">
            {selectedPI ? <StatusBadge status={selectedPI.status} /> : null}
            {selectedPayment ? <StatusBadge status={selectedPayment.reconciliationStatus} /> : null}
          </div>
        }
        secondaryActions={
          <>
            <button className={headerButtonClass} onClick={() => navigate("/orders")}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button className={headerButtonClass} onClick={() => onCreateOrder(false)}>
              <FileText className="h-4 w-4" />
              Save Draft
            </button>
          </>
        }
        primaryAction={
          <button className={headerPrimaryButtonClass} onClick={() => onCreateOrder(true)}>
            <ShieldCheck className="h-4 w-4" />
            Submit for Review
          </button>
        }
      />

      {fallbackMode ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
          No accepted PI found in seed data. Builder is using approved/sent PI fallback context for demo continuity.
        </div>
      ) : null}

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-slate-900">Approval Path</p>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600">
                {orderRule ? orderRule.approvers.length : 2} steps
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {orderRule?.helperText ?? "Default order review flow applies for this demo."}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Approvers: {orderRule ? orderRule.approvers.map((role) => roleMeta[role].label).join(", ") : "Sales Head, Finance Team"}
            </p>
          </div>
          <button
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            onClick={() => navigate("/admin")}
          >
            Open Admin Rules
          </button>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">1. Context</h2>
                <p className="mt-1 text-sm text-slate-600">Anchor the order to the accepted PI and the payment context that supports release.</p>
              </div>
              {selectedPI ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-right">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Selected PI</p>
                  <p className="mt-1 text-sm font-medium text-slate-900">{selectedPI.piNo}</p>
                </div>
              ) : null}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Proforma Invoice</span>
                <select
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={selectedPiId}
                  onChange={(event) => onPIChange(event.target.value)}
                >
                  {candidatePIs.map((pi) => (
                    <option key={pi.id} value={pi.id}>
                      {pi.piNo} | {customers.find((customerItem) => customerItem.id === pi.customerId)?.displayName ?? "Unknown"}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Linked Payment</span>
                <select
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={selectedPaymentId}
                  onChange={(event) => setSelectedPaymentId(event.target.value)}
                >
                  {selectedPayments.map((payment) => (
                    <option key={payment.id} value={payment.id}>
                      {payment.paymentRef} | {payment.reconciliationStatus}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">2. Line Items</h2>
              <p className="mt-1 text-sm text-slate-600">Carry the commercial lines through from PI context into the order payload.</p>
            </div>
            <LineItemTable items={lineItems} products={products} currency={selectedPI?.currency ?? "USD"} onChange={setLineItems} />
          </section>

          <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">3. Order Intake & KYC</h2>
              <p className="mt-1 text-sm text-slate-600">
                Capture enquiry linkage, customer PO context, and mandatory KYC details before order release.
              </p>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Enquiry Reference</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={enquiryReference}
                  onChange={(event) => setEnquiryReference(event.target.value)}
                  placeholder="ENQ-xxxx"
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Confirmation Date</span>
                <input
                  type="date"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={confirmationDate}
                  onChange={(event) => setConfirmationDate(event.target.value)}
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Customer PO Number</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={customerPoNumber}
                  onChange={(event) => setCustomerPoNumber(event.target.value)}
                  placeholder="Buyer PO reference"
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Delivery Site Address</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={siteAddress}
                  onChange={(event) => setSiteAddress(event.target.value)}
                  placeholder="Plant / warehouse destination"
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">PAN Number</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={panNumber}
                  onChange={(event) => setPanNumber(event.target.value)}
                  placeholder="AAACF1234Z"
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">GST Number</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={gstNumber}
                  onChange={(event) => setGstNumber(event.target.value)}
                  placeholder="36AAACF1234Z1Z5"
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">IEC Code</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={iecCode}
                  onChange={(event) => setIecCode(event.target.value)}
                  placeholder="IEC0000000001"
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">PO / Email Confirmation File</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={poConfirmationFile}
                  onChange={(event) => setPoConfirmationFile(event.target.value)}
                  placeholder="Filename reference"
                />
              </label>
            </div>

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">KYC Document References</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">PAN Copy</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={panCopyFile}
                    onChange={(event) => setPanCopyFile(event.target.value)}
                    placeholder="PAN file name"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">GST Certificate</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={gstCertificateFile}
                    onChange={(event) => setGstCertificateFile(event.target.value)}
                    placeholder="GST certificate file"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">IEC Certificate</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={iecCertificateFile}
                    onChange={(event) => setIecCertificateFile(event.target.value)}
                    placeholder="IEC certificate file"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">Signed KYC Form</span>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={signedKycFormFile}
                    onChange={(event) => setSignedKycFormFile(event.target.value)}
                    placeholder="Signed KYC form file"
                  />
                </label>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Verification Checklist</p>
                <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-600">
                  {kycChecksDone}/{Object.keys(kycChecklist).length}
                </span>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {([
                  { key: "panVerified", label: "PAN verified" },
                  { key: "gstActive", label: "GST active" },
                  { key: "iecValid", label: "IEC valid" },
                  { key: "customerNotBlacklisted", label: "Customer not blacklisted" },
                  { key: "pricingApproved", label: "Pricing approved" },
                  { key: "deliveryAddressConfirmed", label: "Delivery address confirmed" },
                ] as const).map((item) => (
                  <label key={item.key} className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={kycChecklist[item.key]}
                      onChange={(event) =>
                        setKycChecklist((prev) => ({
                          ...prev,
                          [item.key]: event.target.checked,
                        }))
                      }
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">4. Risk & Compliance</h2>
              <p className="mt-1 text-sm text-slate-600">Capture tax, compliance state, and any release blockers before routing the order for review.</p>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Tax Amount</span>
                <input
                  type="number"
                  min={0}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={taxAmount}
                  onChange={(event) => setTaxAmount(Number(event.target.value) || 0)}
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium text-slate-700">Compliance Status</span>
                <select
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={complianceStatus}
                  onChange={(event) => setComplianceStatus(event.target.value as SalesOrderComplianceStatus)}
                >
                  <option value="Pending">Pending</option>
                  <option value="Cleared">Cleared</option>
                  <option value="Blocked">Blocked</option>
                </select>
              </label>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {riskFlagOptions.map((flag) => (
                <label key={flag} className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={riskFlags.includes(flag)} onChange={() => toggleRiskFlag(flag)} />
                  <span>{flag}</span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <SummaryPanel
            title="5. Order Summary"
            items={[
              { label: "Customer", value: customer?.displayName ?? "N/A" },
              { label: "PI", value: selectedPI?.piNo ?? "N/A" },
              { label: "Payment", value: selectedPayment?.paymentRef ?? "N/A" },
              { label: "Line Subtotal", value: `${selectedPI?.currency ?? "USD"} ${lineSubTotal.toLocaleString()}` },
              { label: "Tax Amount", value: `${selectedPI?.currency ?? "USD"} ${taxAmount.toLocaleString()}` },
              { label: "Grand Total", value: `${selectedPI?.currency ?? "USD"} ${grandTotal.toLocaleString()}` },
            ]}
          />
          <SummaryPanel
            title="Release Considerations"
            items={[
              { label: "Risk Flags", value: riskFlags.length ? riskFlags.join(", ") : "None" },
              { label: "Compliance", value: complianceStatus },
              { label: "KYC Checks", value: `${kycChecksDone}/${Object.keys(kycChecklist).length}` },
              { label: "PAN / GST / IEC", value: panNumber && gstNumber && iecCode ? "Provided" : "Missing" },
              { label: "Payment Approval Required", value: selectedPayment?.approvalRequired ? "Yes" : "No" },
            ]}
          />
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <div className="flex flex-wrap justify-between gap-2">
              <p className="text-sm text-slate-500">Primary create actions are available in the top-right header.</p>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                {lineItems.length} items
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}



