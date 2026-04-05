# Trade CRM ERP Workflow Backend Implementation Plan

## 1) Objective

Build a production backend that supports all workflow modules represented in `Trade_CRM_ERP_WorkFlow.html`, replacing local-only client persistence with API-driven, auditable, role-secure operations.

This document is backend-only. UI planning is intentionally excluded and tracked separately.

---

## 2) Current Backend Gap

1. No authoritative backend data store for workflow entities.
2. No workflow transition engine enforcing stage rules.
3. No immutable audit/event log for compliance and traceability.
4. No standardized attachment storage strategy.
5. No server-side RBAC and policy enforcement.
6. No reporting model for module-specific MIS outputs.

---

## 3) Recommended Backend Stack

1. Runtime: Node.js (LTS).
2. Framework: NestJS or Express with modular architecture.
3. Database: PostgreSQL for transactional records.
4. Cache/queue: Redis for background jobs and SLA timers.
5. File storage: S3-compatible object store with signed URLs.
6. Background processing: BullMQ or equivalent queue worker.
7. Auth: JWT + refresh tokens + role/permission middleware.
8. Observability: OpenTelemetry-compatible traces + structured logs + metrics.

---

## 4) Service Module Boundaries

1. `auth-service`: identity, session, roles, permissions.
2. `crm-service`: enquiries, follow-ups, lead conversion.
3. `sales-service`: orders, proforma invoices, sales payments.
4. `procurement-service`: vendor PO, vendor payments.
5. `logistics-service`: shipments, vessel events, milestones.
6. `documents-service`: document sets, versions, approvals, distributions.
7. `workflow-service`: stage rules, transitions, blockers, SLA.
8. `reports-service`: read-optimized reporting queries.
9. `audit-service`: immutable event and action trails.
10. `files-service`: attachment upload/sign/download lifecycle.

---

## 5) Data Model Plan

## New Tables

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
13. `report_snapshots` (optional for heavy MIS queries)

## Existing Table Extensions

1. `customers`: `group_parent_company`, `address`, `contact_person`, `phone_whatsapp`, `customer_type`, `industry`, `nature_of_business`.
2. `sales_orders`: `enquiry_id`, `customer_po_number`, `pan_number`, `gst_number`, `iec_code`, `kyc_status`, `kyc_required`, `kyc_completed_at`.
3. `proforma_invoices`: `billing_address`, `delivery_location`, `incoterms`, `port_of_loading`, `port_of_discharge`, `final_destination`, `validity_days`.
4. `payments`: `swift_utr_ref`, `bank_name`, `payment_confirmed_at`, `lc_swift_ref`.
5. `lc_cases`: `lc_number`, `issue_date`, `expiry_date`, `lc_copy_attachment_id`, `lc_swift_attachment_id`.
6. `shipments`: `voyage_number`, `booking_reference`, `shipping_line`, `service_line`, `route_text`, `transshipment_port`.
7. `shipments`: logistics milestone timestamps for booking, loading, cutoff, ATD/ATA, BL cycle, insurance, courier, customs, completion.
8. `shipment_documents`: extend `doc_type` enum with `COA`, `COQ`, `Product Spec`, `Commercial Invoice`.

## Relationship Rules

1. `sales_orders.enquiry_id` -> `enquiries.id` (many orders from one enquiry only if explicitly allowed by policy).
2. `vendor_pos.sales_order_id` -> `sales_orders.id`.
3. `vendor_payments.vendor_po_id` -> `vendor_pos.id`.
4. `shipment_vessels.shipment_id` -> `shipments.id`.
5. `commercial_invoices.sales_order_id` -> `sales_orders.id`.
6. `document_attachments.entity_type + entity_id` polymorphic linkage with strict whitelist.
7. `workflow_events.entity_type + entity_id` mandatory for every transition.

---

## 6) API Contract Plan (v1)

## CRM and Enquiry

1. `POST /api/v1/enquiries`
2. `GET /api/v1/enquiries`
3. `GET /api/v1/enquiries/:id`
4. `PATCH /api/v1/enquiries/:id`
5. `POST /api/v1/enquiries/:id/followups`
6. `POST /api/v1/enquiries/:id/convert-to-order`

## Sales

1. `POST /api/v1/orders`
2. `GET /api/v1/orders/:id`
3. `PATCH /api/v1/orders/:id`
4. `POST /api/v1/orders/:id/kyc-check`
5. `POST /api/v1/proforma-invoices`
6. `PATCH /api/v1/proforma-invoices/:id`
7. `POST /api/v1/payments`
8. `PATCH /api/v1/payments/:id/reconcile`

## Procurement

1. `POST /api/v1/vendor-pos`
2. `GET /api/v1/vendor-pos/:id`
3. `PATCH /api/v1/vendor-pos/:id`
4. `POST /api/v1/vendor-payments`
5. `GET /api/v1/vendor-payments/:id`
6. `PATCH /api/v1/vendor-payments/:id`

## Logistics

1. `POST /api/v1/shipments`
2. `PATCH /api/v1/shipments/:id/milestones`
3. `POST /api/v1/shipments/:id/vessel-events`
4. `GET /api/v1/vessel-tracker`
5. `GET /api/v1/vessel-tracker/:shipmentId`

## Documents

1. `POST /api/v1/commercial-invoices`
2. `GET /api/v1/commercial-invoices/:id`
3. `POST /api/v1/documents/:entityType/:entityId/attachments`
4. `POST /api/v1/documents/:entityType/:entityId/approve`
5. `POST /api/v1/documents/:entityType/:entityId/distribute`

## Workflow and Audit

1. `POST /api/v1/workflow/:entityType/:entityId/transition`
2. `GET /api/v1/workflow/:entityType/:entityId/history`
3. `GET /api/v1/audit`
4. `GET /api/v1/audit/:entityType/:entityId`

## Reports

1. `GET /api/v1/reports/enquiries`
2. `GET /api/v1/reports/vessels`
3. `GET /api/v1/reports/enquiry-rejections`
4. `GET /api/v1/reports/enquiry-trend`
5. `GET /api/v1/reports/export/:reportType`

---

## 7) Workflow Engine Plan

1. Define canonical stages per entity type in `workflow_stage_definitions`.
2. Define transition map in `workflow_transition_rules`.
3. Enforce transition guard checks:
   1. required fields complete.
   2. mandatory documents attached.
   3. role permission valid.
4. Write one `workflow_events` record per transition.
5. Emit asynchronous events for SLA monitors and notifications.

---

## 8) Security and Access Control

1. Role model: `Admin`, `Sales`, `Finance`, `Procurement`, `Logistics`, `Documentation`, `Auditor`.
2. Permission scope by module and action: `view`, `create`, `edit`, `approve`, `transition`, `export`.
3. Enforce server-side policy checks on every mutation endpoint.
4. Record actor context in `audit_logs` for create/update/approve/transition/export actions.
5. Mask sensitive fields in logs and report exports where required.

---

## 9) Attachments and Document Handling

1. Use pre-signed upload URLs for client direct upload.
2. Store metadata in `document_attachments` with checksum and MIME type.
3. Maintain version sequence per document type and entity.
4. Generate signed download URLs with short TTL.
5. Run antivirus scan job and block unsafe files from approval stages.

---

## 10) Reporting Data Strategy

1. Keep transactional tables normalized for operational writes.
2. Build report query layer with read-optimized SQL views/materialized views.
3. For heavy exports, enqueue async export jobs and persist output artifact references.
4. Stamp each report with filter payload and generation timestamp.

---

## 11) Migration Plan from Current Prototype

1. Phase B0: establish backend skeleton, auth, health checks, and DB migrations.
2. Phase B1: migrate CRM/sales core entities and replace frontend mock stores for these modules.
3. Phase B2: add procurement and logistics modules, including vessel event ingestion.
4. Phase B3: add document/commercial invoice services with attachment lifecycle.
5. Phase B4: add reporting and audit APIs and decommission remaining client-only persistence.
6. Phase B5: hardening, performance tuning, security validation, and release readiness.

---

## 12) Quality and Testing Strategy

1. Contract tests for all public API endpoints.
2. Migration tests for schema forward/backward safety.
3. Integration tests for workflow transitions and guard checks.
4. Permission tests for all role/module/action combinations.
5. Load tests on reports and attachment endpoints.
6. Disaster recovery drill for DB backup and object storage restore.

---

## 13) Backend Definition of Done

1. All module endpoints implemented with validation and error contracts.
2. Workflow transitions are guarded and evented.
3. Every mutating request generates immutable audit records.
4. Attachments are versioned, secure, and retrievable with signed URLs.
5. Report endpoints return correct aggregates and export outputs.
6. Observability dashboards and alerts cover critical services and queues.

---

## 14) Key Risks

1. Cross-module transaction consistency across order, payment, logistics, and documents.
2. Report query performance if read model is delayed.
3. Permission policy drift between product decisions and implementation.
4. Attachment security gaps without scanning and strict MIME validation.
5. SLA rule complexity increasing workflow engine coupling.
