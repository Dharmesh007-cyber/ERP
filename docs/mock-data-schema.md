# ERP UI Mock Data Schema

| Entity | Core Fields | Relations | Notes |
| --- | --- | --- | --- |
| User | id, name, email, role, avatar, status, lastLogin | Referenced by owner/approver fields across all records | Use demo role switcher instead of real auth in phase 1. |
| Customer | id, code, legalName, displayName, country, contactInfo, kycStatus, paymentTerms, rebateApplicable, portsOfDelivery, commitmentsByMonth, complianceFields, ownerId, status | Can have many leads, quotes, PIs, orders and archive items | Treat contract creation as commitment/commercial data capture until business rules are clarified. |
| Lead | id, companyName, leadType, source, ownerId, stage, country, nextFollowUp, lastInteractionAt, notes, convertedCustomerId | May convert to a customer/opportunity and preserve interaction history | Support list and pipeline board views. |
| Interaction | id, entityType, entityId, interactionType, summary, timestamp, actorId, nextActionDate | Attached to lead or customer | Reuse timeline component for multiple modules. |
| Product | id, sku, name, category, specSummary, uom, baseCurrency, active | Referenced by quote, PI and order line items | Catalog is authoritative for demo commercial documents. |
| PriceRule | id, productId, scopeType, scopeValue, currency, unitPrice, effectiveFrom, effectiveTo, fxMode, status | Resolved during quote/PI line-item pricing | `scopeType` is one of `customer`, `tier`, `currency` with deterministic resolver priority. |
| Quote | id, quoteNo, customerId, businessUnit, currency, fxMode, fxRate, validityDate, status, versionNo, lineItems, totals, approvalTrail, sentAt | Can create many revisions and one or more linked PIs | RM and RB drive currency behavior. |
| QuoteActivity | id, quoteId, title, description, timestamp, actorId | Attached to quote lifecycle and versions | Powers the quote detail activity timeline. |
| ProformaInvoice | id, piNo, quoteId, customerId, currency, lineItems, charges, packingInstructions, specialInstructions, status, acceptanceState, emailLog | Links to quote, payment records and sales orders | Provide PDF-preview placeholder and charge summary. |
| PIActivity | id, piId, title, description, timestamp, actorId | Attached to PI lifecycle and communication events | Powers PI detail activity timeline. |
| Payment | id, paymentRef, piId, instrumentType, amount, currency, fxRate, partialPayment, approvalRequired, proofFiles, reconciliationStatus, postedAt | May generate one acknowledgement and optionally an LC case | Persist proof metadata locally for demo. |
| PaymentActivity | id, paymentId, title, description, timestamp, actorId | Attached to payment posting, proof, approval and reconciliation events | Powers payment detail activity timeline. |
| LCCase | id, lcNo, paymentRef, issuingBank, amount, expiryDate, terms, utilization, availableBalance, milestone, amendments, checklistItems, alerts | Links to PI, order, shipment and document pack | Keep unresolved business terms configurable as labels/help text. |
| LCActivity | id, lcId, title, description, timestamp, actorId | Attached to LC milestones, amendments, reminders and pack generation events | Powers LC detail milestone/activity visibility. |
| Acknowledgement | id, ackNo, paymentRef, customerId, status, receiptDate, approverId, emailedAt, ledgerSyncStatus | Generated from payment and linked back to customer / PI | Action flow is Generate -> Approve -> Email -> Mark Synced. |
| AcknowledgementActivity | id, acknowledgementId, title, description, timestamp, actorId | Attached to acknowledgement lifecycle actions | Powers acknowledgement detail activity timeline. |
| SalesOrder | id, orderNo, piId, paymentId, customerId, amount, currency, taxAmount, lineItems, riskFlags, complianceStatus, approvalTrail, status, releasedAt | Feeds fulfilment, shipment and archive | Should show approval matrix, release blockers and risk/compliance gates. |
| SalesOrderActivity | id, orderId, title, description, timestamp, actorId | Attached to order review, approval, risk and release transitions | Powers sales order detail activity timeline. |
| FulfilmentTask | id, orderId, availabilityStatus, reservedQty, productionRequired, packingRequired, dispatchEta, priority, lineAllocations, updatedAt | One active fulfilment workspace per order | Derived from released sales orders with line-level allocation details. |
| FulfilmentActivity | id, orderId, title, description, timestamp, actorId | Attached to fulfilment reservation/production/packing/ETA actions | Powers fulfilment workspace activity timeline. |
| Shipment | id, shipmentNo, orderId, partialOrFull, shipmentQty, partner, mode, containerNo, awbNo, blNo, etd, eta, status, milestoneLog, liveTrackingEnabled, lastSyncedAt, notes, createdBy, updatedAt | Has many shipment documents and one archive branch | Supports partial/full quantity context, tracking IDs and milestone timeline updates. |
| ShipmentDocument | id, shipmentId, docType, version, approvalStatus, uploadedBy, uploadedAt, recipients, distributionStatus, fileName | Grouped by shipment and optionally by LC presentation pack | Actual binary upload is mocked; metadata and preview card are enough. |
| ShipmentDocumentActivity | id, shipmentId, documentId, title, description, timestamp, actorId | Attached to document upload/version/approval/distribution actions | Powers shipment document pack activity timeline. |
| ArchiveItem | id, entityType, entityId, reference, customer, year, orderNo, shipmentNo, searchableRefs, path, sourceRoute, updatedBy, updatedAt | Can deep-link back to source screens | Supports customer/year/order/shipment hierarchy and audit evidence. |
| ArchiveAuditEvent | id, archiveItemId, title, description, timestamp, actorId | Attached to archive creation, refresh and download actions | Powers archive item audit timeline. |
| DashboardMetric | id, metricKey, label, value, delta, trendData, roleScope | Used by dashboard/report cards | Keep a separate fixture file for Sales, Finance, Operations and Executive views. |
| TimelineEvent | id, title, description, timestamp, actor, entityRef, route, visibleTo | Linked from dashboard/activity rails | Stage 00 uses role-filtered activity feeds in the dashboard. |
| ApprovalTask | id, module, reference, customer, requestedBy, dueDate, amount, status, route, visibleTo | Feeds `/approvals` queue and deep-links to source documents | Stage 00 uses this as the global pending approval surface. |
| AdminUser | id, name, email, role, status, lastLogin | Managed from `/admin` users tab | Demo-only admin-managed user list for role and status updates. |
| ApprovalRuleConfig | id, rule, appliesTo, conditions, approvers, status, helperText, updatedAt, updatedBy | Feeds helper text in quote/order screens | Admin edits should reflect in approval helper cards on dependent pages. |
| IntegrationService | id, service, type, environment, status, lastSync | Managed from `/admin` integrations tab | Integration actions are simulated status toggles only. |
| SystemHealthMetric | id, metric, value, status, note, updatedAt | Displayed in `/admin` system health cards | Used for uptime/backup/performance/security visibility. |
| HealthLogEntry | id, service, message, status, timestamp | Displayed in `/admin` health log table | Log records include info/warning/critical severity for demo alerts. |

## Stage 00 fixture notes
- Seed fixtures currently live in `src/data/fixtures/dashboard.ts` and `src/data/fixtures/approvals.ts`.
- Demo persistence is handled client-side via Zustand `persist` middleware (`erp-demo-store` localStorage key).

## Stage 01 fixture notes
- CRM fixture source: `src/data/fixtures/crm.ts`.
- CRM persisted state source: `src/store/crm-store.ts` (`erp-demo-crm-store` localStorage key).
- Conversion contract:
  - `convertLeadToCustomer(leadId)` creates a customer from lead core fields.
  - Lead owner is retained on the new customer.
  - Existing lead interactions are copied to customer timeline as lead-history entries.

## Stage 02 fixture notes
- Product/pricing fixture source: `src/data/fixtures/products-pricing.ts`.
- Product/pricing persisted state source: `src/store/product-pricing-store.ts` (`erp-demo-product-pricing-store` localStorage key).
- Resolver behavior:
  - Filters by active rules, product, currency, and effective date.
  - Resolves in this order: customer-specific -> tier-based -> currency-specific.

## Stage 03 fixture notes
- Quote fixture source: `src/data/fixtures/quotes.ts`.
- Quote persisted state source: `src/store/quote-store.ts` (`erp-demo-quote-store` localStorage key).
- Quote workflow behavior:
  - New quotes start in `Draft`.
  - Approval progression: `Pending Sales Head` -> `Pending Finance` -> `Approved`.
  - `Revise` creates a new draft version and resets approval steps.
  - `Send to Client` marks quote as `Sent` and logs activity.

## Stage 04 fixture notes
- PI fixture source: `src/data/fixtures/proforma-invoices.ts`.
- PI persisted state source: `src/store/proforma-invoice-store.ts` (`erp-demo-proforma-invoice-store` localStorage key).
- PI workflow behavior:
  - PI can be created from approved/sent quote context.
  - Status progression: `Draft` -> `Pending Approval` -> `Approved` -> `Sent` -> `Accepted`.
  - Acceptance unlocks downstream payment/order actions.

## Stage 05 fixture notes
- Payment fixture source: `src/data/fixtures/payments.ts`.
- Payment persisted state source: `src/store/payment-store.ts` (`erp-demo-payment-store` localStorage key).
- Payment workflow behavior:
  - Partial detection: amount lower than PI outstanding auto-flags partial payment.
  - Approval flow: `requestPartialApproval` marks `Pending Approval`; `approvePartialPayment` clears approval flag.
  - Reconciliation flow: reconciliation sets `Reconciled` when approval is clear, or `Exception` if approval is still pending.

## Stage 06 fixture notes
- LC fixture source: `src/data/fixtures/lc.ts`.
- LC persisted state source: `src/store/lc-store.ts` (`erp-demo-lc-store` localStorage key).
- Acknowledgement fixture source: `src/data/fixtures/acknowledgements.ts`.
- Acknowledgement persisted state source: `src/store/ack-store.ts` (`erp-demo-ack-store` localStorage key).
- Stage 06 workflow behavior:
  - LC cases track milestones, checklist item readiness, amendments and alerts with local activity logs.
  - Acknowledgement lifecycle is modeled as `Pending Finance Approval` -> `Approved` -> `Emailed` -> `Ledger Synced`.
  - Payment flows can now generate and deep-link to acknowledgement records.

## Stage 07 fixture notes
- Sales order fixture source: `src/data/fixtures/orders.ts`.
- Sales order persisted state source: `src/store/order-store.ts` (`erp-demo-sales-order-store` localStorage key).
- Approval aggregation behavior:
  - `/approvals` now composes pending tasks from quote, PI, payment, acknowledgement and sales order stores plus seeded document placeholder tasks.
  - Tasks are grouped and filterable by module, urgency and approval status.
- Sales order workflow behavior:
  - Creation can start from PI/payment context and saves as `Draft`.
  - Review flow routes through sales-head then finance approval.
  - Release is gated by approval completeness, compliance clearance and unresolved risk/payment blockers.

## Stage 08 fixture notes
- Fulfilment fixture source: `src/data/fixtures/fulfilment.ts`.
- Fulfilment persisted state source: `src/store/fulfilment-store.ts` (`erp-demo-fulfilment-store` localStorage key).
- Fulfilment workflow behavior:
  - Released sales orders are auto-synced into fulfilment tasks via `syncReleasedOrders`.
  - Reservation supports both max-available and line-level quantity allocation.
  - Production and packing requests update task state and append activity timeline events.
  - Dispatch ETA updates are persisted per order-level fulfilment task.

## Stage 09 fixture notes
- Shipment fixture source: `src/data/fixtures/shipments.ts`.
- Shipment persisted state source: `src/store/shipment-store.ts` (`erp-demo-shipment-store` localStorage key).
- Shipment workflow behavior:
  - New shipment creation starts at `Packed` and appends milestone entries for lifecycle actions.
  - Status advancement follows `Packed` -> `Dispatched` -> `In Transit` -> `Delivered` -> `Closed`.
  - Tracking IDs, live-tracking toggles and manual sync actions update shipment timelines and `lastSyncedAt`.
  - Partial shipments persist `shipmentQty` to show remaining order quantity context.

## Stage 10 fixture notes
- Documents/archive fixture source: `src/data/fixtures/documents-archive.ts`.
- Documents/archive persisted state source: `src/store/document-archive-store.ts` (`erp-demo-document-archive-store` localStorage key).
- Stage 10 workflow behavior:
  - Document uploads are versioned per shipment/doc-type and tracked as activity events.
  - Approval/distribution can run per-document or pack-level with status transitions persisted.
  - Sending pack documents can create/refresh archive records for shipment audit traceability.
  - Archive item detail uses persisted audit events and source-route deep-links to live records.

## Stage 11 fixture notes
- Stage 11 reporting views (`/dashboard`, `/reports`, `/reports/customer-history`) are computed from existing persisted stores:
  - `crm-store`, `quote-store`, `proforma-invoice-store`, `payment-store`, `lc-store`, `ack-store`, `order-store`, `fulfilment-store`, `shipment-store`, `document-archive-store`.
- No new entity contracts were introduced; report KPIs and exception lists are derived aggregations over existing records.
- Save/export actions remain UI placeholders and do not introduce additional persisted schema.

## Stage 12 fixture notes
- Admin fixture source: `src/data/fixtures/admin.ts`.
- Admin persisted state source: `src/store/admin-store.ts` (`erp-demo-admin-store` localStorage key).
- Stage 12 workflow behavior:
  - Role visibility overrides are persisted by role+route key and applied by global route-access checks.
  - Approval rule edits update helper text/approver preview on quote and sales order screens.
  - Integration actions cycle `Connected -> Degraded -> Disconnected` and append health log records.
