# Trade CRM ERP Workflow UI End-to-End Update Plan

## 1) Objective

Deliver UI parity with `Trade_CRM_ERP_WorkFlow.html` across all workflow screens in the current React/Vite app, with production-ready UX behavior for create, edit, review, approve, and track flows.

This document is UI-only. Backend design is intentionally excluded and tracked separately.

---

## 2) Current UI Gap Summary

| Workflow Screen | Status vs Current App | UI Work Needed |
| --- | --- | --- |
| Dashboard | Partial | Add workflow KPIs, SLA alerts, and module drill-down cards. |
| Workflow Diagram | Missing | Add interactive stage map with ownership and transition rules view. |
| Sales Enquiry | Partial | Add missing commercial fields, contact profile, and follow-up timeline UI. |
| Sales Pipeline | Partial | Add stage-wise funnel, reasons, and conversion actions. |
| Order Confirmation | Partial | Add KYC/compliance section with checklist and release gates. |
| Proforma Invoice | Partial | Add incoterms, POL/POD, destination, billing terms, validity UI. |
| Payment | Partial | Add SWIFT/UTR, LC references, payment proof display, reconciliation states. |
| Vendor PO | Missing | Add list/create/detail views and cross-links from orders. |
| Vendor Payment | Missing | Add register/create/detail views and PO linkage. |
| Logistics | Partial | Add milestone timeline and shipping communication checkpoints. |
| Vessel Tracker | Missing | Add dedicated vessel tracking page with route and event feed. |
| Documents | Partial | Expand checklist types, version history, and approval/distribution panels. |
| Commercial Documents | Missing | Add dedicated Commercial Invoice list/detail/export pages. |
| Reports | Partial | Add specific report pages from workflow HTML with filters and export actions. |
| Audit | Partial | Add functional audit slices: Sales, Finance, Documentation. |

---

## 3) UI Architecture Updates

1. Add module-first navigation groups: CRM, Sales, Procurement, Logistics, Documents, Reports, Audit.
2. Add consistent page shell for all modules: breadcrumb, status ribbon, actions toolbar, right-side context panel.
3. Introduce workflow status primitives reused across pages:
   1. Stage badge.
   2. SLA badge.
   3. Approval state chip.
   4. Blocking validation indicator.
4. Standardize list-detail-create patterns for every module.
5. Add shared activity timeline component for follow-ups, approvals, and transitions.

---

## 4) Route/Page Implementation Plan

## New Routes

1. `/workflow`
2. `/vendor-po`
3. `/vendor-po/new`
4. `/vendor-po/:vendorPoId`
5. `/vendor-payments`
6. `/vendor-payments/new`
7. `/vendor-payments/:vendorPaymentId`
8. `/vessel-tracker`
9. `/commercial-invoices`
10. `/commercial-invoices/:invoiceId`
11. `/reports/enquiries`
12. `/reports/vessels`
13. `/reports/enquiry-rejections`
14. `/reports/enquiry-trend`
15. `/audit/sales`
16. `/audit/finance`
17. `/audit/documentation`

## Existing Routes to Upgrade

1. `/crm/leads`, `/crm/leads/:leadId`
2. `/orders/new`, `/orders/:orderId`
3. `/proforma-invoices/new`, `/proforma-invoices/:piId`
4. `/payments`, `/payments/:paymentId`
5. `/shipments/new`, `/shipments/:shipmentId`
6. `/documents`, `/documents/:shipmentId`
7. `/reports`
8. `/archive`, `/archive/:itemId`

---

## 5) Module-Wise UI Scope

## CRM and Enquiry

1. Enquiry create/edit form sections:
   1. Customer profile.
   2. Commercial intent.
   3. Delivery and terms.
   4. Assignment and follow-up.
2. Enquiry detail view with timeline, status transitions, and convert-to-order action.
3. Pipeline board with stage counters, value totals, and rejection reason capture.

## Order Confirmation and KYC

1. Add KYC panel on order pages with PAN, GST, IEC, and certificate attachments.
2. Add release gate banner: order cannot progress without mandatory KYC completeness.
3. Add order risk summary card with compliance indicators.

## Proforma and Payment

1. Add commercial terms section in PI forms and PI detail view.
2. Add PI validity countdown and action lock when expired.
3. Add payment form fields for SWIFT/UTR/LC references and proof artifacts.
4. Add reconciliation state timeline in payment detail view.

## Procurement and Logistics

1. Vendor PO list/create/detail pages with order linkage.
2. Vendor Payment register/create/detail pages with PO linkage.
3. Logistics detail timeline for ETD, ETA, ATD, ATA, document handoff checkpoints.
4. Dedicated Vessel Tracker view:
   1. voyage summary strip.
   2. route lane.
   3. event stream.

## Documents and Commercial Docs

1. Expand checklist card set for CI, PL, BL, COO, COA, COQ, Product Spec, Insurance.
2. Add document version history drawer with approval and recipient distribution actions.
3. Implement Commercial Invoice list/detail/export pages.

## Reports and Audit

1. Add report landing cards for new report pages.
2. Implement report UIs with filters, saved views, export buttons.
3. Add functional audit pages for Sales/Finance/Documentation with event filters and entity deep links.

---

## 6) Shared UI Components to Build

1. `WorkflowStageRibbon`
2. `EntityTimeline`
3. `ApprovalGatePanel`
4. `KycChecklistPanel`
5. `MilestoneTimeline`
6. `AttachmentTable`
7. `ExportActionBar`
8. `EntityLinkCard`
9. `ReportFilterBar`
10. `AuditEventTable`

---

## 7) UX and Validation Standards

1. Every form must support field-level validation, section summary errors, and unsaved changes warning.
2. Every list must support loading, empty, error, and no-results states.
3. All status transitions must use confirmation dialogs with reason notes where required.
4. Attachment UI must show file type, size, upload timestamp, and uploader.
5. All primary pages must be usable in desktop and tablet breakpoints.

---

## 8) UI Testing Plan

1. Unit tests for form validation and status badge logic.
2. Component tests for timeline, checklist, and report filters.
3. Route-level integration tests for create-to-detail flows.
4. E2E smoke tests for:
   1. enquiry to order.
   2. order to PI to payment.
   3. order to vendor PO/payment to logistics.
   4. shipment to document completion.

---

## 9) UI Delivery Phases

| Phase | Target | UI Scope |
| --- | --- | --- |
| UI-1 | 2 sprints | Workflow page, enquiry expansion, KYC order updates |
| UI-2 | 2 sprints | Vendor PO/Payment pages, logistics timeline, vessel tracker |
| UI-3 | 2 sprints | PI/payment parity, documents and commercial invoice pages |
| UI-4 | 1-2 sprints | Reports pages, audit pages, UX hardening and regression fixes |

---

## 10) UI Definition of Done

1. Route exists, navigation entry is wired, and permissions are respected in UI.
2. List/create/detail screens exist with complete required fields.
3. Transition and approval interactions are visible and test-covered.
4. End-to-end user journeys are runnable without UI dead-ends.
5. All new screens match existing design language and responsiveness standards.
