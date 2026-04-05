# Trade CRM ERP Workflow Implementation Backlog

## 1) Scope

This backlog closes the identified gaps between:

- `Trade_CRM_ERP_WorkFlow.html`
- current React/Vite prototype in `src/`

Target outcomes:

- Functional parity for missing workflow modules and fields.
- Backend-ready domain model (not only local persisted mock stores).
- Route/page parity with clear ownership of new and updated screens.

---

## 2) Epic Backlog (Prioritized)

| Priority | Epic ID | Epic | Goal |
| --- | --- | --- | --- |
| P0 | EP-01 | Workflow Backbone + Data Layer | Move from local-only mock persistence to API-backed workflow entities and auditability. |
| P0 | EP-02 | Sales Enquiry Expansion | Implement full enquiry object and form fields from workflow HTML. |
| P0 | EP-03 | Vendor Procurement Modules | Add missing Vendor PO and Vendor Payment modules end-to-end. |
| P0 | EP-04 | Logistics + Vessel Tracker | Add detailed logistics milestones and dedicated vessel tracker workspace. |
| P1 | EP-05 | Order Confirmation + KYC Compliance | Add KYC identity/certificate capture and enforce release checks. |
| P1 | EP-06 | Proforma Commercial Terms Parity | Add incoterms, POL/POD, final destination, billing terms in PI flow. |
| P1 | EP-07 | Documents + Commercial Invoice | Expand document taxonomy and add dedicated Commercial Invoice screen/workflow. |
| P1 | EP-08 | MIS Reports Parity | Add explicit reports from workflow HTML (vessel info, enquiry rejection, enquiry trend). |
| P2 | EP-09 | Functional Audit Workbench | Add Sales/Finance/Documentation audit slices in addition to generic archive trail. |
| P2 | EP-10 | Hardening + NFRs | Validation rules, permissions, attachment handling, workflow SLAs, observability. |

---

## 3) User Stories (Implementation Ready)

### EP-01 Workflow Backbone + Data Layer

1. `US-01-001` As an admin, I can configure workflow stages and transitions per module.
2. `US-01-002` As any role, I can see stage progression state consistently across modules.
3. `US-01-003` As an auditor, I can see immutable event logs for every state transition.
4. `US-01-004` As a developer, I can use API endpoints instead of local Zustand-only persistence.

### EP-02 Sales Enquiry Expansion

1. `US-02-001` Capture customer legal/contact profile (name, group, address, country, contact, phone, email).
2. `US-02-002` Capture enquiry commercial details (product, qty/year, delivery location/date, terms, source).
3. `US-02-003` Capture follow-up plan (date, type, remarks) and task assignment.
4. `US-02-004` Convert enquiry to order context while preserving traceability.

### EP-03 Vendor Procurement Modules

1. `US-03-001` Create Vendor PO against order with supplier, packing, quantity, POL/POD, destination.
2. `US-03-002` Record Vendor Payment with amount, mode, SWIFT details, proof upload.
3. `US-03-003` Link Vendor PO and Vendor Payment to logistics readiness.
4. `US-03-004` Include Vendor PO/Vendor Payment in approvals and reports.

### EP-04 Logistics + Vessel Tracker

1. `US-04-001` Record voyage, booking reference, line service, containers, ETD/ETA/ATD/ATA milestones.
2. `US-04-002` Record shipping communication milestones (pre-BL, draft BL, final BL, insurance, courier details).
3. `US-04-003` Provide dedicated vessel tracker view with route and movement status.
4. `US-04-004` Auto-sync logistics stage to shipment/document readiness.

### EP-05 Order Confirmation + KYC Compliance

1. `US-05-001` Capture PAN/GST/IEC and KYC documents during order confirmation.
2. `US-05-002` Validate mandatory KYC before order release to operations.
3. `US-05-003` Show KYC completeness in approvals and risk panels.
4. `US-05-004` Keep compliance status and evidence linked to customer/order history.

### EP-06 Proforma Commercial Terms Parity

1. `US-06-001` Capture incoterms, POL, POD, final destination, billing address on PI.
2. `US-06-002` Enforce PI validity logic and status transitions.
3. `US-06-003` Keep commercial terms visible downstream in orders/logistics/docs.
4. `US-06-004` Include print/export-ready PI structure matching workflow expectations.

### EP-07 Documents + Commercial Invoice

1. `US-07-001` Support extended doc checklist types (Commercial Invoice, Packing List, BL, COO, COA, COQ, Product Spec, Insurance).
2. `US-07-002` Implement dedicated Commercial Invoice screen with line details and export.
3. `US-07-003` Support versioning, approval, and distribution with recipient tracking.
4. `US-07-004` Archive completed document packs with evidence chain.

### EP-08 MIS Reports Parity

1. `US-08-001` Add Sales Enquiry Report with filters and export.
2. `US-08-002` Add Vessel Information report (vessel, ETD, ETA, status).
3. `US-08-003` Add Enquiry Rejection Report and Monthly Enquiry Trend.
4. `US-08-004` Keep drill-through links to source entities.

### EP-09 Functional Audit Workbench

1. `US-09-001` Provide Sales Audit panel with module-scoped event filtering.
2. `US-09-002` Provide Finance Audit panel with reconciliation/approval actions.
3. `US-09-003` Provide Documentation Audit panel with version/distribution logs.
4. `US-09-004` Keep consolidated cross-module audit trail log.

### EP-10 Hardening + NFRs

1. `US-10-001` Enforce role/permission checks server-side for all mutating actions.
2. `US-10-002` Add attachment storage strategy and signed URL retrieval.
3. `US-10-003` Add workflow SLA alerts and overdue escalation logic.
4. `US-10-004` Add monitoring for integration health and critical queue failures.

---

## 4) Data Schema Changes (Target Domain)

## New Entities

1. `enquiries`
2. `enquiry_followups`
3. `vendor_pos`
4. `vendor_po_items`
5. `vendor_payments`
6. `shipment_logistics_events`
7. `shipment_vessels`
8. `commercial_invoices`
9. `commercial_invoice_items`
10. `document_attachments`
11. `workflow_events`
12. `audit_logs`

## Existing Entity Extensions

1. `customers`: add `group_parent_company`, `address`, `contact_person`, `phone_whatsapp`, `customer_type`, `industry`, `nature_of_business`.
2. `sales_orders`: add `enquiry_id`, `customer_po_number`, `kyc_status`, `kyc_required`, `kyc_completed_at`.
3. `sales_orders`: add compliance identity fields `pan_number`, `gst_number`, `iec_code`.
4. `proforma_invoices`: add `billing_address`, `delivery_location`, `incoterms`, `port_of_loading`, `port_of_discharge`, `final_destination`, `validity_days`.
5. `payments`: add `swift_utr_ref`, `bank_name`, `payment_confirmed_at`, `lc_swift_ref`.
6. `lc_cases`: add explicit `lc_number`, `issue_date`, `expiry_date`, `lc_copy_attachment_id`, `lc_swift_attachment_id`.
7. `shipments`: add `voyage_number`, `booking_reference`, `shipping_line`, `service_line`, `route_text`, `transshipment_port`.
8. `shipments`: add milestone dates `booking_shared_at`, `plant_loading_date`, `cutoff_date`, `atd_pol`, `ata_pod`, `dord_date`, `vessel_shared_at`, `pre_bl_shared_at`, `draft_bl_shared_at`, `final_bl_shared_at`, `insurance_shared_at`, `courier_date`, `courier_tracking_number`, `customs_cleared_at`, `shipment_completed_at`.
9. `shipment_documents`: expand `doc_type` enum with `COA`, `COQ`, `Product Spec`.

---

## 5) Route/Page Implementation Matrix

## New Routes (add)

1. `/workflow` -> Process flow visualization and responsibilities.
2. `/vendor-po` -> Vendor PO list/workspace.
3. `/vendor-po/new` -> Vendor PO create form.
4. `/vendor-po/:vendorPoId` -> Vendor PO detail.
5. `/vendor-payments` -> Vendor payment register.
6. `/vendor-payments/new` -> Vendor payment create.
7. `/vendor-payments/:vendorPaymentId` -> Vendor payment detail.
8. `/vessel-tracker` -> Dedicated vessel tracker.
9. `/commercial-invoices` -> Commercial invoice list.
10. `/commercial-invoices/:invoiceId` -> Commercial invoice detail/export.
11. `/reports/enquiries` -> Sales enquiry report.
12. `/reports/vessels` -> Vessel information report.
13. `/reports/enquiry-rejections` -> Enquiry rejection report.
14. `/reports/enquiry-trend` -> Monthly enquiry trend report.
15. `/audit/sales`, `/audit/finance`, `/audit/documentation` -> Functional audit views.

## Existing Routes (update)

1. `/crm/leads` and `/crm/leads/:leadId` -> add enquiry-level required fields and follow-up objects.
2. `/orders/new` and `/orders/:orderId` -> embed KYC identity/certificate gates.
3. `/proforma-invoices/new` and `/proforma-invoices/:piId` -> add commercial terms section parity.
4. `/payments` and `/payments/:paymentId` -> enrich SWIFT/LC financial references and proof metadata.
5. `/shipments/new` and `/shipments/:shipmentId` -> add full logistics milestone capture.
6. `/documents` and `/documents/:shipmentId` -> expand checklist types and CI links.
7. `/reports` -> include cards linking to new report routes.
8. `/archive` and `/archive/:itemId` -> include pointers to audit submodules.

---

## 6) Delivery Plan (Suggested)

| Phase | Duration | Scope |
| --- | --- | --- |
| Phase 1 | 2 sprints | EP-01 + EP-02 + EP-05 (foundation + enquiry + KYC gates) |
| Phase 2 | 2 sprints | EP-03 + EP-04 (vendor + logistics/vessel) |
| Phase 3 | 2 sprints | EP-06 + EP-07 (PI parity + docs/CI) |
| Phase 4 | 1-2 sprints | EP-08 + EP-09 + EP-10 (reports + audits + hardening) |

---

## 7) Definition of Done (Per Epic)

1. Route(s) available and role-gated.
2. Page-level CRUD flows are functional with validation.
3. State transitions emit workflow/audit events.
4. Drill-through links between upstream/downstream modules work.
5. Unit + integration tests for key transitions and validations.
6. Export actions and document attachment flows are testable end-to-end.

---

## 8) Risks to Track

1. Scope drift from static HTML parity into full ERP redesign.
2. Attachment/file storage architecture decisions delaying module completion.
3. Role-policy mismatches between UI and backend enforcement.
4. Reporting latency if transactional and reporting models are not separated.

