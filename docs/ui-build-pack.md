# ERP Frontend UI Build Pack for Codex

**Objective:** Build a staged, clickable ERP frontend demo in **React** with **shadcn-inspired UI patterns**. The output should be polished enough for client demos, but intentionally **frontend-only** for now.

**Generated on:** 12 Mar 2026  
**Based on:** `RM - ERP_System_Requirements.pdf` and the derived BRD workbook.  
**Scope baseline:** 14 modules, 44 supported journeys, 120 feature capabilities, 35 routes and 13 staged implementation prompts.

---

## 1. What Codex is expected to produce

Codex should build a **navigation-complete, clickable prototype** that covers the ERP process end to end:

Lead -> Customer -> Quote -> Proforma Invoice -> Payment / LC -> Acknowledgement -> Sales Order -> Fulfilment -> Shipment -> Documents -> Archive -> Reports -> Admin.

The prototype must:
- feel like a real enterprise product, not a wireframe;
- support realistic record state transitions with mocked data;
- use reusable components and stable route names;
- be implemented in **small stages** so context-window issues are reduced;
- stay buildable and demoable after every stage;
- maintain project memory via lightweight docs files that Codex updates after each stage.

### Important delivery boundary
This phase is for **screens and clickable flows only**. Do **not** spend time on production backend, real integrations or audit-grade business logic.

## 2. Recommended frontend stack and engineering conventions

| Layer | Recommendation | Why |
| --- | --- | --- |
| Build Tool | Vite + React + TypeScript | Fastest setup for a frontend-only clickable prototype. |
| Routing | React Router | Simple, stable, route-driven demo flows. |
| Styling | Tailwind CSS | Pairs naturally with shadcn UI patterns and rapid UI iteration. |
| Component Patterns | shadcn/ui components or close visual equivalents | Gives polished enterprise primitives quickly. |
| Icons | lucide-react | Lightweight and consistent with shadcn ecosystems. |
| Tables | TanStack Table (or a light wrapper) | Needed for ERP-grade filterable tables. |
| Forms | React Hook Form + zod | Predictable form state and validation for multi-section screens. |
| Client State | Zustand with persist middleware | Lightweight local demo persistence without backend dependency. |
| Charts | Recharts | Sufficient for KPI charts and role dashboards. |
| Dates & Formatting | date-fns + Intl APIs | Simple formatting for dates, currency and time labels. |

### Conventions
- Default to **desktop-first responsive behavior** with solid tablet/mobile fallbacks.
- Use **route-driven pages** for important business objects and **drawers/modals** only for lighter create/edit actions.
- Keep all mock data in **typed fixtures** and expose them through a thin mock service layer.
- Persist demo edits in browser storage so flows survive refreshes during a client meeting.
- All simulated actions should either:
  - update local state,
  - append a timeline event,
  - move a status badge,
  - open a dialog/drawer,
  - or show a toast.
- Do not let any stage create dead-end screens. Every page should have at least one meaningful next step.

## 3. Context-management strategy for Codex

To reduce context-window issues, Codex should treat the following files as the project's living memory:

- `docs/ui-build-pack.md` – master product/UI spec.
- `docs/route-map.md` – canonical routes and which modules own them.
- `docs/mock-data-schema.md` – entity contracts and fixture expectations.
- `docs/component-registry.md` – shared reusable UI primitives.
- `docs/implementation-log.md` – stage-by-stage completion notes, open issues and refactor warnings.
- `docs/demo-scenarios.md` – client walkthrough scripts.

### Operating rule for every Codex session
1. Read the docs files above.
2. Implement **only one stage** unless explicitly told otherwise.
3. Do not rename stable routes or shared entity fields without updating the docs.
4. Reuse the shared components before creating new one-off patterns.
5. End each stage with build verification and docs updates.

## 4. Scope boundary

### In scope for this phase
- Clickable screens and realistic state transitions.
- Role-based navigation visibility.
- Mock approval flows, mock uploads, mock emails and mock integrations.
- Dashboards, tables, filters, detail pages, builders, drawers and modals.
- Seed data realistic enough to support client storytelling.

### Out of scope for this phase
- Real authentication, SSO, password flows or user provisioning.
- Live SMTP, FX, shipping, payment gateway, accounting or cloud-storage integrations.
- Server-side persistence, APIs, database schema or production security controls.
- True PDF generation, binary document storage or OCR.
- Production-grade audit/legal retention behavior and export/compliance rule engine.
- Mobile-native optimization beyond responsive web behavior.

## 5. Demo assumptions used to unblock ambiguous requirements

| Topic | Demo Assumption | Why this works for the prototype |
| --- | --- | --- |
| RM / RB | Treat RM and RB as business units / legal entities selected in quote and PI flows. RM locks commercial currency to USD; RB defaults to INR and can show FX conversion controls. | Allows UI to demonstrate source-required currency behavior without waiting for entity expansion. |
| Contract creation | Represent contract creation inside customer detail as month-wise commitment capture plus commercial terms. | Source mentions contract creation but does not define a separate lifecycle. |
| Compliance fields | Use a dynamic key-value or accordion section for region/country compliance fields. | Business can finalize the exact field set later without blocking screen design. |
| Approval thresholds | Use configurable demo thresholds in Admin > Approval Rules; show them as editable rules. | Source requires multi-level approvals but does not define exact bands. |
| Partial payment rules | Allow a toggle for partial payment and route it to Admin approval in the demo. | Captures exception flow while leaving exact business logic configurable. |
| LC terminology | Show Imp-Exp-B2B and PLC-CLC as labels/help text fields in LC detail. | Preserves source language without pretending the exact formulas are finalized. |
| Document generation | Use placeholder preview/download actions and metadata-driven file cards. | Supports clickable demo without implementing full document services. |
| Integrations | Represent integrations as status/configuration cards with mock health. | Makes the UI demoable before backend integration choices are finalized. |

## 6. Global UX and design guidance

The UI should feel like a **modern enterprise operations console**. Use shadcn patterns as the visual reference: restrained surfaces, crisp spacing, rounded cards, badges, tabs, drawers, simple charts and utility-first form layouts.

### Shared UX patterns
- **List Screens:** Use a repeatable pattern: PageHeader -> KPI strip -> FilterBar -> DataTable -> optional quick-view drawer. Every table row should open a detail page or drawer.
- **Detail Screens:** Use a summary header with badges and key facts, main content in tabs or stacked cards, and a right rail for activity, approvals, related records or actions.
- **Builder / Workspace Screens:** Complex create/edit flows such as Quote Builder, PI Builder, Sales Order and Fulfilment Workspace should use full pages with grouped sections rather than cramped modals.
- **Approval UX:** All approval-driven modules should reuse a shared ApprovalRail and create tasks that appear in the global Approval Inbox.
- **Document UX:** Represent documents as cards with type icon, version badge, approval status, preview/download placeholder and distribution metadata.
- **Charts & KPIs:** Use clean enterprise charts, not decorative infographics. Cards must support click-through into filtered list/report views.
- **Notifications:** Email, sync and reminder actions should be simulated with toasts and activity log entries.
- **Responsive Behavior:** Desktop-first. Sidebar collapses on smaller widths, tables scroll horizontally, drawers replace wide modals on tablet/mobile.

### Shared component registry
| Component | Responsibility |
| --- | --- |
| AppShell | Responsive sidebar, top bar, breadcrumb, role switcher and environment badge. |
| PageHeader | Title, subtitle, primary CTA, secondary actions, breadcrumb and status chips. |
| KpiCard | Metric card with label, value, delta and optional mini chart. |
| FilterBar | Search, date range, select filters, quick chips and clear filters action. |
| DataTable | Sortable table with sticky header, row selection, column visibility and empty state. |
| StatusBadge | Centralized visual mapping for all entity statuses. |
| SummaryPanel | Compact detail cards for key record metadata and health/risk indicators. |
| ActivityTimeline | Vertical timeline for interactions, approvals, emails, status changes and notes. |
| ApprovalRail | Stepper / vertical rail showing required approvers, current stage and history. |
| FormSection | Reusable card section with title, description and grouped form fields. |
| LineItemTable | Editable line-item grid for quote, PI and order detail screens. |
| DocumentCard | File-style card with type icon, version badge, status badge, preview and actions. |
| MilestoneTracker | Horizontal/vertical tracker for LC, shipment and approval states. |
| RightRail | Persistent side panel for quick facts, related records and recent actions. |
| CommandSearch | Global search / quick open modal for records and routes. |
| EmptyState | Illustrated blank state with helper text and CTA. |
| MockToastPattern | Consistent success/info/error toast behavior for simulated actions. |

### Status vocabulary
| Entity | Suggested statuses |
| --- | --- |
| Lead | New, Assigned, Contacted, Follow-up Due, Qualified, Converted, Dormant |
| Customer | Draft, Active, On Hold, Compliance Review |
| Quote | Draft, Pending Sales Head, Pending Finance, Approved, Sent, Revised, Expired |
| Proforma Invoice | Draft, Pending Approval, Approved, Sent, Accepted, Cancelled |
| Payment | Draft, Pending Approval, Posted, Partial, Reconciled, Exception |
| LC | LC Received, Docs Required, Negotiation, Realization, Amended, Expiring Soon, Closed |
| Acknowledgement | Draft, Pending Finance Approval, Approved, Emailed, Ledger Synced |
| Sales Order | Draft, Pending Review, Approved, Released to Operations, On Hold, Rejected |
| Fulfilment | Awaiting Allocation, Reserved, Production Requested, Packing Requested, Ready to Dispatch |
| Shipment | Packed, Dispatched, In Transit, Delivered, Closed |
| Document | Draft, Pending Approval, Approved, Distributed, Superseded |

## 7. Role model and navigation design

### Role-based behavior
| Role | Default Landing | Visible Modules | Notes |
| --- | --- | --- | --- |
| Sales Manager | Sales dashboard | Dashboard, Approvals, CRM, Products & Pricing, Quotes, Proforma Invoices, Orders, Documents (view), Reports (sales) | Owns customer-facing commercial flow from lead through quote/PI and monitors downstream execution. |
| Sales Head | Executive / sales dashboard | Dashboard, Approvals, CRM (view/oversight), Products & Pricing (view), Quotes, Orders, Reports | Approves commercial documents and monitors pipeline, conversion and performance. |
| Finance Team | Finance dashboard | Dashboard, Approvals, Products & Pricing, Proforma Invoices, Payments, LC, Acknowledgements, Orders, Documents, Reports | Controls pricing, PI review, payments, LC handling, acknowledgements and financial approvals. |
| Documentation / Logistics Team | Logistics dashboard | Dashboard, Shipments, Documents, Archive, LC (view/work with docs), Reports (ops/logistics) | Creates shipments, manages shipment-linked documents and coordinates distribution. |
| Operations / Order Fulfilment Team | Operations dashboard | Dashboard, Fulfilment, Shipments, Reports | Checks availability, reserves stock, raises packing/production requests and supports dispatch readiness. |
| Admin / Super Admin | System overview | All modules, Admin, Approvals, Archive, Reports | Manages users, permissions, workflows, integrations and demo assumptions. |

### Sidebar information architecture
Recommended sidebar grouping:
- **Home:** Dashboard, Approval Inbox
- **Sales & Commercial:** Customers, Leads, Products, Pricing, Quotations, Proforma Invoices
- **Finance & Payments:** Payments, Letter of Credit, Acknowledgements, Sales Orders
- **Execution:** Fulfilment, Shipments
- **Documentation & Compliance:** Post-Shipment Documents, Archive
- **Insights:** Reports & Dashboards
- **Administration:** Admin

### Canonical route map
| Route | Screen | Roles | Notes |
| --- | --- | --- | --- |
| /dashboard | Dashboard | All | Role-aware landing screen with KPIs, tasks and recent activity. |
| /approvals | Approval Inbox | Sales Head, Finance, Admin | Cross-module pending approvals and history. |
| /crm/customers | Customers | Sales Manager, Sales Head, Admin | Customer list and create/edit access. |
| /crm/customers/:customerId | Customer Detail | Sales Manager, Sales Head, Admin | Overview, commercial terms, compliance, commitments and interactions. |
| /crm/leads | Leads | Sales Manager, Sales Head | List + pipeline board with ownership and follow-ups. |
| /crm/leads/:leadId | Lead Detail | Sales Manager, Sales Head | Timeline, notes, conversion and owner management. |
| /products/catalog | Product Catalog | Sales, Finance, Admin | SKU master and product maintenance. |
| /products/pricing | Pricing Rules | Finance, Admin, Sales Head (view) | Tier, customer and currency pricing rules. |
| /quotes | Quotations | Sales, Sales Head, Finance | Quote list with status and versioning. |
| /quotes/new | New Quote | Sales Manager | Builder for quote creation and revision. |
| /quotes/:quoteId | Quote Detail | Sales, Sales Head, Finance | Header summary, line items, versions, approvals, send action. |
| /proforma-invoices | Proforma Invoices | Sales, Finance | PI list and status tracking. |
| /proforma-invoices/new | New Proforma Invoice | Sales, Finance | Create PI from approved quote. |
| /proforma-invoices/:piId | PI Detail | Sales, Finance | Charges, status flow, dispatch and acceptance. |
| /payments | Payments | Finance, Admin | Payment register, proof and reconciliation. |
| /payments/:paymentId | Payment Detail | Finance, Admin | Instrument, amount, currency, proofs and reconciliation. |
| /lc | Letter of Credit | Finance, Logistics, Admin | LC case list and monitoring. |
| /lc/:lcId | LC Detail | Finance, Logistics, Admin | Tabs for overview, milestones, docs, amendments and alerts. |
| /acknowledgements | Receipt Acknowledgements | Finance | Acknowledgement list with approval and dispatch status. |
| /acknowledgements/:ackId | Acknowledgement Detail | Finance | Generate, approve, email and mark ledger sync. |
| /orders | Sales Orders | Sales, Sales Head, Finance, Operations | Order list with review and release status. |
| /orders/new | New Sales Order | Sales, Finance | Create order from accepted PI and payment/LC. |
| /orders/:orderId | Sales Order Detail | Sales, Sales Head, Finance, Operations | Risk checks, approvals and release-to-operations. |
| /fulfilment | Fulfilment Queue | Operations, Admin | Orders awaiting allocation / packing / production. |
| /fulfilment/:orderId | Fulfilment Workspace | Operations, Admin | Availability, reserve stock, requests and ETA. |
| /shipments | Shipments | Logistics, Operations, Admin | Shipment list for partial/full movements. |
| /shipments/new | New Shipment | Logistics, Operations, Admin | Create shipment from approved/released order. |
| /shipments/:shipmentId | Shipment Detail | Logistics, Operations, Admin | Partner, identifiers, timeline and closure. |
| /documents | Post-Shipment Documents | Logistics, Finance, Sales (view), Admin | Shipment document checklist and repository. |
| /documents/:shipmentId | Shipment Document Pack | Logistics, Finance, Sales (view), Admin | Document versions, approvals and distribution. |
| /archive | Archive & Audit | Logistics, Finance, Sales, Admin | Search across archived records and show audit trail. |
| /archive/:itemId | Archive Item Detail | Logistics, Finance, Sales, Admin | Hierarchy path, metadata and change history. |
| /reports | Reports & Dashboards | Sales Head, Finance, Operations, Admin, Sales Manager | Role tabs, report cards, KPI charts and download placeholders. |
| /reports/customer-history | Customer Sales History | Sales, Sales Head, Finance | Historical account performance and trend view. |
| /admin | Administration | Admin | Users, roles, approvals, integrations and system health. |

## 8. Mock data model that Codex should use

The clickable prototype needs stable entity shapes early, otherwise later stages will keep re-interpreting records and break each other. These are the minimum entities to seed and persist.

| Entity | Core Fields | Relations | Notes |
| --- | --- | --- | --- |
| User | id, name, email, role, avatar, status, lastLogin | Referenced by owner/approver fields across all records | Use demo role switcher instead of real auth in phase 1. |
| Customer | id, code, legalName, displayName, country, contactInfo, kycStatus, paymentTerms, rebateApplicable, portsOfDelivery, commitmentsByMonth, complianceFields, ownerId, status | Can have many leads, quotes, PIs, orders and archive items | Treat contract creation as commitment/commercial data capture until business rules are clarified. |
| Lead | id, companyName, leadType, source, ownerId, stage, country, nextFollowUp, lastInteractionAt, notes, convertedCustomerId | May convert to a customer/opportunity and preserve interaction history | Support list and pipeline board views. |
| Interaction | id, entityType, entityId, interactionType, summary, timestamp, actorId, nextActionDate | Attached to lead or customer | Reuse timeline component for multiple modules. |
| Product | id, sku, name, category, specSummary, uom, baseCurrency, active | Referenced by quote, PI and order line items | Catalog is authoritative for demo commercial documents. |
| PriceRule | id, productId, customerIdOrTier, currency, unitPrice, effectiveFrom, effectiveTo, fxMode, status | Resolved during quote/PI line-item pricing | Support customer-specific and tier-based rules. |
| Quote | id, quoteNo, customerId, businessUnit, currency, fxMode, fxRate, validityDate, status, versionNo, lineItems, totals, approvalTrail, sentAt | Can create many revisions and one or more linked PIs | RM and RB drive currency behavior. |
| ProformaInvoice | id, piNo, quoteId, customerId, currency, lineItems, charges, packingInstructions, specialInstructions, status, acceptanceState, emailLog | Links to quote, payment records and sales orders | Provide PDF-preview placeholder and charge summary. |
| Payment | id, paymentRef, piId, instrumentType, amount, currency, fxRate, partialPayment, approvalRequired, proofFiles, reconciliationStatus, postedAt | May generate one acknowledgement and optionally an LC case | Persist proof metadata locally for demo. |
| LCCase | id, lcNo, paymentRef, issuingBank, amount, expiryDate, terms, utilization, availableBalance, milestone, amendments, checklistItems, alerts | Links to PI, order, shipment and document pack | Keep unresolved business terms configurable as labels/help text. |
| Acknowledgement | id, ackNo, paymentRef, customerId, status, receiptDate, approverId, emailedAt, ledgerSyncStatus | Generated from payment and linked back to customer / PI | Action flow is Generate -> Approve -> Email -> Mark Synced. |
| SalesOrder | id, orderNo, piId, customerId, amount, currency, riskFlags, taxAmount, complianceStatus, approvalTrail, status, releasedAt | Feeds fulfilment, shipment and archive | Should show approval matrix and release gate. |
| FulfilmentTask | id, orderId, availabilityStatus, reservedQty, productionRequired, packingRequired, dispatchEta, priority | One active fulfilment workspace per order | Can be derived from order lines for demo. |
| Shipment | id, shipmentNo, orderId, partialOrFull, partner, mode, containerNo, awbNo, blNo, etd, eta, status, milestoneLog, liveTrackingEnabled | Has many shipment documents and one archive branch | Use timeline visualization for status changes. |
| ShipmentDocument | id, shipmentId, docType, version, approvalStatus, uploadedBy, uploadedAt, recipients, distributionStatus, fileName | Grouped by shipment and optionally by LC presentation pack | Actual binary upload is mocked; metadata and preview card are enough. |
| ArchiveItem | id, entityType, entityId, customer, year, orderNo, shipmentNo, searchableRefs, path, updatedBy, updatedAt | Can deep-link back to source screens | Supports customer/year/order/shipment hierarchy and audit evidence. |
| DashboardMetric | id, metricKey, label, value, delta, trendData, roleScope | Used by dashboard/report cards | Keep a separate fixture file for Sales, Finance, Operations and Executive views. |

### Suggested seed volume
- Users: 8–10 demo users across all roles
- Customers: 10–15
- Leads: 12–20
- Products: 20–30
- Price rules: 25–40
- Quotes: 8–12
- Proforma invoices: 6–10
- Payments: 8–12
- LC cases: 4–6
- Acknowledgements: 4–8
- Sales orders: 6–10
- Fulfilment tasks: 6–10
- Shipments: 6–10
- Shipment documents: 20–40
- Archive items: 20+

## 9. Staged delivery plan

Build the UI in the following order. The sequence is designed to keep each Codex run focused and to ensure downstream screens always inherit stable upstream records.

| Stage | Name | Scope | Routes | Exit Criteria |
| --- | --- | --- | --- | --- |
| 00 | Foundation, App Shell & Demo Infrastructure | Bootstrap the React frontend, create the app shell, routing skeleton, shared UI primitives, mock data layer, role switcher and living docs. | /dashboard, /approvals | App builds and runs with all top-level routes registered.; Sidebar navigation is clickable even if later pages are placeholders.; Role switcher changes visible navigation options and dashboard content. |
| 01 | CRM: Customers, Leads & Interactions | Build customer and lead management flows, including timeline logging and lead conversion. | /crm/customers, /crm/customers/:customerId, /crm/leads, /crm/leads/:leadId | User can create a customer and see it in list/detail view.; User can create a lead, move it through stages and convert it into a customer. |
| 02 | Product Catalog & Pricing Rules | Build the product master and pricing rules interfaces used by quotes and PIs. | /products/catalog, /products/pricing | Catalog and pricing rules are editable in-browser and persist locally.; Resolved price preview works from seeded rules. |
| 03 | Sales Quotations | Implement quote list, builder, detail, versioning and approval flow visuals. | /quotes, /quotes/new, /quotes/:quoteId | User can create a new quote from a customer and product selection.; Versioning and approval states are visible and update locally. |
| 04 | Proforma Invoices | Implement PI generation from approved quote, charges, tracking and acceptance. | /proforma-invoices, /proforma-invoices/new, /proforma-invoices/:piId | Approved quotes can start the PI flow.; PI status can move through Draft, Pending Approval, Approved, Sent and Accepted. |
| 05 | Payments Register & Reconciliation | Implement payment recording, proof management and reconciliation workspace. | /payments, /payments/:paymentId | User can post a payment linked to a PI.; Partial payment visibly creates an approval-needed state and residual balance updates. |
| 06 | Letter of Credit & Receipt Acknowledgements | Implement LC case management plus payment acknowledgement generation and dispatch. | /lc, /lc/:lcId, /acknowledgements, /acknowledgements/:ackId | LC detail shows milestone progression and expiring alerts.; Payment can generate an acknowledgement and move it through email/sync states. |
| 07 | Sales Orders & Approval Inbox | Implement order creation/review screens plus a central approval inbox shared by quotes, payments, PIs and orders. | /orders, /orders/new, /orders/:orderId, /approvals | Accepted PI/payment context can create an order.; Approval inbox shows pending actions from earlier modules. |
| 08 | Fulfilment & Stock Allocation | Implement the operations queue and order-level fulfilment workspace. | /fulfilment, /fulfilment/:orderId | Released orders appear in fulfilment queue.; Reservation and ETA actions update the order state. |
| 09 | Shipments | Implement shipment creation, partner assignment, tracking identifiers and movement timeline. | /shipments, /shipments/new, /shipments/:shipmentId | A fulfilment-ready order can create a shipment.; Shipment detail shows partner, identifiers and timeline updates. |
| 10 | Post-Shipment Documents & Archive | Implement document pack management, approvals, distribution and archive search/audit. | /documents, /documents/:shipmentId, /archive, /archive/:itemId | Shipment screen deep-links into document pack.; Archive search can find records by customer/reference and open audit trail. |
| 11 | Dashboards & Reports | Implement role-aware dashboards, report cards and customer sales history. | /reports, /reports/customer-history, /dashboard | Role switcher updates dashboard tab priority and visible cards.; KPI cards deep-link into filtered list screens or report drawers. |
| 12 | Administration, Workflow Config & Demo Polish | Implement admin workspace, finalize role-based navigation, responsive polish and demo walkthrough readiness. | /admin | Admin can modify a demo approval rule and see helper text update on dependent screens.; All core routes show polished empty/loading states and can be demoed end to end. |

## 10. Detailed module specifications

### Module catalogue

| Module | Group | Primary Users | Objective | Journeys | Features | Source |
| --- | --- | --- | --- | --- | --- | --- |
| M01 – Customer, Contract & Lead Management | Sales & Commercial | Sales Manager; Sales Head; Admin / Super Admin | Create and maintain customer/prospect records, commercial terms and engagement history so qualified leads can be converted into quote-ready accounts. | 4 | 14 | p.2, p.4 |
| M02 – Product & Pricing Management | Sales & Commercial | Sales Manager; Finance Team; Admin / Super Admin | Maintain product catalog and apply customer/tier/currency pricing rules used in quotations and invoices. | 3 | 6 | p.5 |
| M03 – Sales Quotation Management | Sales & Commercial | Sales Manager; Sales Head; Finance Team | Prepare, revise, approve and issue sales quotations with entity-specific currency rules and controlled validity. | 4 | 7 | p.6 |
| M04 – Proforma Invoice Management | Sales & Commercial | Sales Manager; Finance Team | Convert approved quotes into export-compliant proforma invoices and track them through approval, dispatch and acceptance. | 3 | 10 | p.7-p.8 |
| M05 – Payment Instruments & Recording | Finance & Payments | Finance Team; Admin / Super Admin | Capture payment method selection, received funds, proofs and PI reconciliation across currencies. | 3 | 10 | p.9-p.10 |
| M06 – Letter of Credit Handling | Finance & Payments | Finance Team; Documentation / Logistics Team; Sales Manager | Manage LC-specific lifecycle, milestones, amendments, utilization and presentation documents. | 4 | 10 | p.11 |
| M07 – Payment Receipt Acknowledgement | Finance & Payments | Finance Team | Generate finance-approved customer acknowledgements and update ledgers once funds receipt is confirmed. | 2 | 5 | p.12 |
| M08 – Sales Order Management & Approvals | Order Execution | Sales Manager; Sales Head; Finance Team; Operations / Order Fulfilment Team | Create sales orders from PI plus payment/LC, validate exposure, apply approvals and release to operations. | 4 | 10 | p.13-p.14 |
| M09 – Order Fulfilment & Stock Allocation | Order Execution | Operations / Order Fulfilment Team | Support RB-side internal fulfilment tasks including availability checks, stock reservation, packing/production triggers and dispatch commitments. | 2 | 5 | p.15 |
| M10 – Logistics & Shipment Tracking | Order Execution | Documentation / Logistics Team; Operations / Order Fulfilment Team | Create shipments, assign logistics partners and track movement from packing through delivery closure. | 3 | 6 | p.16 |
| M11 – Post-Shipment Documentation & Distribution | Documentation & Compliance | Documentation / Logistics Team; Finance Team; Sales Manager | Prepare, version, approve and distribute post-shipment documents linked to each shipment. | 3 | 11 | p.17-p.18 |
| M12 – Record Keeping, Archival & Audit Trail | Documentation & Compliance | Documentation / Logistics Team; Finance Team; Sales Manager; Admin / Super Admin | Store records in a secure hierarchy, support search and retain immutable audit evidence across transactions and documents. | 3 | 3 | p.19, p.2 |
| M13 – Reporting & Dashboards | Analytics & Insights | Sales Head; Finance Team; Operations / Order Fulfilment Team; Admin / Super Admin | Provide pipeline, payment, shipment, documentation and sales performance visibility through standard reports and KPIs. | 3 | 7 | p.20 |
| M14 – Administration, Security & Integrations | Platform, Security & Integration | Admin / Super Admin; Finance Team; Sales Head | Provide platform configuration, RBAC, integrations, security, performance, uptime and backup controls required for operation. | 3 | 16 | p.21-p.23 |

### M01. Customer, Contract & Lead Management

**Module group:** Sales & Commercial  
**Business objective:** Create and maintain customer/prospect records, commercial terms and engagement history so qualified leads can be converted into quote-ready accounts.  
**Primary users:** Sales Manager; Sales Head; Admin / Super Admin  
**Source reference:** p.2, p.4

#### Supported user journeys
- Onboard or update customer master
- Register and assign a lead
- Record customer engagement and follow-up history
- Convert a qualified lead into an active customer/opportunity

#### Must-have UI capabilities
- Customer master creation and maintenance
- Basic customer profile fields
- KYC data capture
- Customer payment terms
- Month-wise contract commitment capture
- Rebate applicability capture
- Port of delivery mapping
- Region/country-specific compliance fields
- Lead registry
- Lead type classification
- Lead assignment to sales reps
- Communication touchpoint log
- Interaction stage capture
- Lead-to-opportunity/customer conversion traceability

#### Proposed screens and behavior
| Screen | Route | Purpose | Layout / Content | Filters / Columns | Primary Actions |
| --- | --- | --- | --- | --- | --- |
| Customer List | /crm/customers | Browse, filter and create customer master records that feed quotation, PI and order flows. | Header with KPI strip; filter bar; customer table; optional quick-view drawer. | **Filters:** Search, country, owner, KYC status, payment terms, rebate applicable, active/on-hold state.<br>**Columns / content:** Customer Code, Customer Name, Country, Owner, KYC Status, Payment Terms, Rebate, Port Count, Last Activity, Status. | New Customer, Open Detail, Add Interaction, Set On Hold, Export List. |
| Customer Detail | /crm/customers/:customerId | Show customer summary plus editable commercial, compliance and relationship context. | Top summary card + status badge; tabbed content: Overview, Commercial Terms, Compliance, Commitments, Interactions; right rail with recent activity and related quotes/PIs. | **Filters:** Tabs instead of list filters.<br>**Columns / content:** Commitment grid columns by month; interaction timeline. | Edit Customer, Add Contact, Log Interaction, Create Quote, Duplicate Profile. |
| Lead Registry / Pipeline | /crm/leads | Manage inbound/outreach leads, ownership and follow-up visibility. | Toggle between table and kanban board; filter bar; side panel with next follow-ups. | **Filters:** Search, lead type, owner, stage, country, next follow-up date.<br>**Columns / content:** Lead ID, Company, Lead Type, Owner, Stage, Last Interaction, Next Follow-up, Conversion State. | New Lead, Assign Owner, Log Contact, Convert Lead, Move Stage. |
| Lead Detail | /crm/leads/:leadId | Preserve full engagement history and support clean lead-to-customer conversion. | Header summary; tabs for Overview, Timeline, Notes, Conversion; right rail with quick actions. | **Filters:** N/A<br>**Columns / content:** Timeline entries shown as activity log. | Reassign, Add Follow-up, Mark Qualified, Convert to Customer/Opportunity. |

#### Form / workspace sections
- Customer form groups: Basic Info, Primary Contacts, KYC & Compliance, Commercial Terms, Rebate & Commitments, Ports of Delivery, Notes.
- Lead form groups: Company/Contact, Lead Type & Source, Owner, Stage, Follow-up, Notes.

#### Demo interactions that must work
- Create customer from blank state, save locally and show toast confirmation.
- Convert a lead into a customer and deep-link to the newly created customer detail page.
- Add interactions to a timeline without leaving the detail screen.

#### UI assumptions for this module
- Contract creation is represented as commitment and commercial-term capture inside customer detail because the source document does not define a standalone contract workflow.

### M02. Product & Pricing Management

**Module group:** Sales & Commercial  
**Business objective:** Maintain product catalog and apply customer/tier/currency pricing rules used in quotations and invoices.  
**Primary users:** Sales Manager; Finance Team; Admin / Super Admin  
**Source reference:** p.5

#### Supported user journeys
- Maintain product catalog and SKU master
- Configure pricing rules by tier, customer and currency
- Retrieve applicable products and prices during quote/PI creation

#### Must-have UI capabilities
- Product catalog with SKU
- Product specs and unit of measure
- Tier-based pricing
- Customer-specific pricing
- Currency-specific pricing rules
- Price retrieval during quoting/PI

#### Proposed screens and behavior
| Screen | Route | Purpose | Layout / Content | Filters / Columns | Primary Actions |
| --- | --- | --- | --- | --- | --- |
| Product Catalog | /products/catalog | Maintain SKU-based product master data used by quote, PI and order line items. | Header with catalog stats; table; create/edit drawer for product maintenance. | **Filters:** Search, category, UOM, active/inactive, base currency.<br>**Columns / content:** SKU, Product Name, Category, Spec Summary, UOM, Base Currency, Active, Last Updated. | Add Product, Edit Product, Activate/Deactivate, Duplicate Product. |
| Pricing Rules | /products/pricing | Configure tier-based, customer-specific and currency-specific pricing. | Split view: rules table on left, rule drawer/editor on right or modal; include price preview widget. | **Filters:** Search, product, customer/tier, currency, effective date, active/inactive.<br>**Columns / content:** Rule ID, Product/SKU, Customer or Tier, Currency, Unit Price, FX Mode, Effective Dates, Status. | New Rule, Edit Rule, Disable Rule, Preview Resolved Price. |

#### Form / workspace sections
- Product form groups: Identity, Specs, UOM, Currency, Lifecycle Status.
- Pricing rule form groups: Target Product, Customer/Tier Scope, Currency, Price, Effective Dates, Notes.

#### Demo interactions that must work
- Selecting a customer and product in the price preview widget should resolve a visible demo price.
- Quote and PI builder screens should reuse the same pricing rule resolver.

#### UI assumptions for this module
- Actual FX API is not integrated in the prototype; resolved FX values can come from seeded fixtures plus a mock 'refresh FX' action.

### M03. Sales Quotation Management

**Module group:** Sales & Commercial  
**Business objective:** Prepare, revise, approve and issue sales quotations with entity-specific currency rules and controlled validity.  
**Primary users:** Sales Manager; Sales Head; Finance Team  
**Source reference:** p.6

#### Supported user journeys
- Prepare a multi-line sales quotation
- Apply commercial currency rules and validity controls
- Obtain approvals and issue quote to customer
- Revise and version quotations

#### Must-have UI capabilities
- Multi-line quotation creation
- RM fixed currency = USD rule
- RB fixed currency = INR with auto/manual FX conversion
- Validity period management
- Quote approval workflow SM -> SH -> Finance
- Client trigger / issue from system
- Revised quote versioning

#### Proposed screens and behavior
| Screen | Route | Purpose | Layout / Content | Filters / Columns | Primary Actions |
| --- | --- | --- | --- | --- | --- |
| Quote List | /quotes | Track all quotations, approval states, versions and expiries. | KPI strip + filter bar + table; badges for entity/currency/approval state; row opens detail. | **Filters:** Search, customer, owner, business unit (RM/RB), currency, approval status, validity date.<br>**Columns / content:** Quote No, Customer, Version, Business Unit, Currency, Total, Valid Till, Approval Status, Owner, Last Updated. | New Quote, Duplicate, Revise, Open Detail, Send Reminder. |
| Quote Builder | /quotes/new | Create or revise a multi-line quote using pricing rules, FX logic and approval-ready metadata. | 4-step page or card sections: Context, Line Items, Commercial Controls, Review & Submit. | **Filters:** N/A<br>**Columns / content:** Line item grid columns: SKU, Description, Qty, UOM, Unit Price, Discount, Line Total. | Save Draft, Submit for Approval, Create New Version, Preview PDF, Cancel. |
| Quote Detail | /quotes/:quoteId | Show quote summary, line items, versions, approval rail and send-to-client actions. | Header summary; tabs for Overview, Versions, Approvals, Activity; right rail for customer quick facts. | **Filters:** Tabs and version selector.<br>**Columns / content:** Version table columns: Version, Created By, Date, Reason, Current Flag. | Approve/Reject, Send to Client, Revise Quote, Convert to PI. |

#### Form / workspace sections
- Quote builder must show customer selector, business unit selector (RM/RB), currency panel, validity date, line-item grid and totals summary.
- Currency rules: RM locks currency to USD; RB defaults to INR and exposes auto/manual FX control when conversion is needed.

#### Demo interactions that must work
- Approving the quote should advance the approval rail from Sales Head to Finance.
- Creating a new version should copy the latest version into the builder with a visible version number increment.
- Send to Client should open a mock email modal and append an activity entry.

#### UI assumptions for this module
- Approval flow is fixed as Sales Manager -> Sales Head -> Finance for demo purposes.
- PDF preview can be a styled on-screen preview card rather than a generated file.

### M04. Proforma Invoice Management

**Module group:** Sales & Commercial  
**Business objective:** Convert approved quotes into export-compliant proforma invoices and track them through approval, dispatch and acceptance.  
**Primary users:** Sales Manager; Finance Team  
**Source reference:** p.7-p.8

#### Supported user journeys
- Convert an approved quote into a proforma invoice
- Calculate PI charges and prepare export-compliant output
- Manage PI approvals, dispatch and customer acceptance

#### Must-have UI capabilities
- Quote-to-PI conversion
- Auto-calculate taxes
- Auto-calculate additional freight
- Auto-calculate insurance
- Packing list / special instruction support
- Multiple currency support
- Export-compliant PDF format
- PI lifecycle status management
- Send PI by email from system
- Customer acceptance tracking

#### Proposed screens and behavior
| Screen | Route | Purpose | Layout / Content | Filters / Columns | Primary Actions |
| --- | --- | --- | --- | --- | --- |
| PI List | /proforma-invoices | Monitor PI creation, approval, dispatch and customer acceptance. | KPI cards; table; filters; status timeline chips visible in each row. | **Filters:** Search, customer, quote ref, currency, status, acceptance state, sent date.<br>**Columns / content:** PI No, Quote Ref, Customer, Currency, Total, Status, Sent Date, Acceptance, Owner. | Create from Quote, Open Detail, Resend Email, Mark Accepted. |
| PI Builder | /proforma-invoices/new | Create a proforma invoice from an approved quote and enrich it with charges and instructions. | Source quote summary at top; sections for line items, charges, packing/special instructions, export-ready preview. | **Filters:** N/A<br>**Columns / content:** Charge table: Taxes, Freight, Insurance, Other Charges, Grand Total. | Save Draft, Submit for Approval, Preview PI, Send PI. |
| PI Detail | /proforma-invoices/:piId | Track lifecycle from draft to accepted and expose downstream payment/order actions. | Header summary with status tracker; tabs Overview, Activity, Acceptance, Related Records. | **Filters:** N/A<br>**Columns / content:** Related records table for quote, payments, sales orders. | Approve/Reject, Send PI, Mark Accepted, Create Payment Record, Create Sales Order. |

#### Form / workspace sections
- PI builder groups: Source Quote Snapshot, Line Items, Charges, Packing Instructions, RM/RB Special Instructions, Currency & Totals, Preview & Dispatch.

#### Demo interactions that must work
- Only approved quotes should show the 'Create PI' CTA.
- Mark Accepted should unlock the 'Record Payment' and 'Create Sales Order' paths in the right rail.

#### UI assumptions for this module
- Export-compliant formatting is represented via a preview panel and a downloadable placeholder action.

### M05. Payment Instruments & Recording

**Module group:** Finance & Payments  
**Business objective:** Capture payment method selection, received funds, proofs and PI reconciliation across currencies.  
**Primary users:** Finance Team; Admin / Super Admin  
**Source reference:** p.9-p.10

#### Supported user journeys
- Select and register payment instrument for a PI
- Record funds received against the PI
- Reconcile received amounts and maintain supporting proof

#### Must-have UI capabilities
- Payment instrument catalog
- PI-to-payment linking
- Partial payment support with admin approval
- Multi-currency payment capture
- FX rate capture on payment
- Upload payment proof - SWIFT
- Upload payment proof - remittance
- Upload payment proof - LC scans
- Auto-reconciliation against PI outstanding
- Outstanding balance visibility

#### Proposed screens and behavior
| Screen | Route | Purpose | Layout / Content | Filters / Columns | Primary Actions |
| --- | --- | --- | --- | --- | --- |
| Payment Register | /payments | Register payment instrument selection, received funds and reconciliation progress against PIs. | Summary cards + table; filter bar; exception banner for partial payments needing approval. | **Filters:** Search, PI ref, instrument type, currency, reconciliation status, approval-needed flag.<br>**Columns / content:** Payment Ref, PI Ref, Customer, Instrument, Amount, Currency, FX Rate, Partial, Proof Status, Reconciliation Status. | New Payment, Open Detail, Request Approval, Generate Acknowledgement. |
| Payment Detail | /payments/:paymentId | Capture payment details, proofs and reconciliation evidence. | Top summary + tabs Overview, Proofs, Reconciliation, Activity; right rail with linked PI and outstanding balance. | **Filters:** N/A<br>**Columns / content:** Proof list columns: File Name, Proof Type, Uploaded By, Uploaded At. | Edit Payment, Upload Proof, Reconcile Amount, Request Partial Payment Approval. |

#### Form / workspace sections
- Payment form groups: Linked PI, Instrument Selection, Amount/Currency/FX, Partial Payment Justification, Proof Upload Metadata, Reconciliation Notes.

#### Demo interactions that must work
- Selecting an instrument should update contextual helper text and available fields.
- Partial payment should surface an approval-needed banner and create a pending item in the approval inbox.
- Reconciliation should compare amount received vs PI outstanding and show residual balance.

#### UI assumptions for this module
- Actual bank integrations are not in scope; proof upload is metadata-only with sample file names.

### M06. Letter of Credit Handling

**Module group:** Finance & Payments  
**Business objective:** Manage LC-specific lifecycle, milestones, amendments, utilization and presentation documents.  
**Primary users:** Finance Team; Documentation / Logistics Team; Sales Manager  
**Source reference:** p.11

#### Supported user journeys
- Create and maintain LC case details
- Track LC utilization, balance and milestone progression
- Validate LC documentation and auto-generate the LC document pack
- Manage LC amendments and deadline alerts

#### Must-have UI capabilities
- LC master data capture
- LC amendment capture
- LC utilization monitoring
- LC balance availability monitoring (Imp - Exp - B2B)
- LC milestone tracking
- LC document checklist validation
- Auto-generation of LC document pack
- Amendment management accuracy with PLC - CLC references
- Link LC to export orders, shipment and invoicing
- Auto alerts for expiry/amendment deadlines

#### Proposed screens and behavior
| Screen | Route | Purpose | Layout / Content | Filters / Columns | Primary Actions |
| --- | --- | --- | --- | --- | --- |
| LC Case List | /lc | Provide a portfolio view of all LC-driven transactions, milestones and risk alerts. | KPI strip; alert cards for expiring LCs; table with utilization/milestone chips. | **Filters:** Search, issuing bank, milestone, expiry range, alert status, customer.<br>**Columns / content:** LC No, Customer, Bank, Amount, Expiry, Utilization, Available Balance, Milestone, Alert. | Create LC Case, Open Detail, Add Amendment, Generate LC Pack. |
| LC Detail | /lc/:lcId | Manage one LC case across overview, milestones, document checklist and amendment history. | Header summary; tabs Overview, Milestones, Documents, Amendments, Alerts; right rail with linked PI/order/shipment. | **Filters:** Checklist filter by status; amendment history date filter.<br>**Columns / content:** Checklist rows: Document, Required, Available, Version, Status, Remarks. | Update Milestone, Add Amendment, Mark Checklist Item Ready, Trigger Reminder. |

#### Form / workspace sections
- Overview groups: Bank & Terms, Exposure, Linked Transaction, Expiry/Alert Controls.
- Amendment form groups: Amendment Date, Reference, Before/After Values, Notes.

#### Demo interactions that must work
- Milestone tracker should visually progress through LC Received -> Docs Required -> Negotiation -> Realization.
- Expiring Soon alert should appear automatically from seeded dates.
- Generate LC Pack should compile linked document cards from the checklist tab.

#### UI assumptions for this module
- Imp-Exp-B2B and PLC-CLC terminology remain visible labels/configurable help text because exact business logic is not yet defined.

### M07. Payment Receipt Acknowledgement

**Module group:** Finance & Payments  
**Business objective:** Generate finance-approved customer acknowledgements and update ledgers once funds receipt is confirmed.  
**Primary users:** Finance Team  
**Source reference:** p.12

#### Supported user journeys
- Generate payment receipt acknowledgement after bank confirmation
- Approve, distribute and ledger-post the acknowledgement

#### Must-have UI capabilities
- Upload bank payment receipt
- Auto-generate payment acknowledgement receipt
- Finance approval workflow for acknowledgement
- Email acknowledgement to customer
- Auto-update accounting and customer ledger

#### Proposed screens and behavior
| Screen | Route | Purpose | Layout / Content | Filters / Columns | Primary Actions |
| --- | --- | --- | --- | --- | --- |
| Acknowledgement List | /acknowledgements | Track payment receipt acknowledgements from draft through finance approval and ledger sync. | Compact KPI cards + table; filter bar; row actions for approve/email/open. | **Filters:** Search, payment ref, customer, status, emailed state, ledger sync state.<br>**Columns / content:** Ack No, Payment Ref, Customer, Amount, Status, Approver, Emailed At, Ledger Sync. | Generate Acknowledgement, Open Detail, Approve, Email Receipt. |
| Acknowledgement Detail | /acknowledgements/:ackId | Review the generated acknowledgement, approve it and simulate dispatch / accounting sync. | Receipt preview panel + approval rail + dispatch card + ledger status card. | **Filters:** N/A<br>**Columns / content:** History entries rather than tables. | Approve, Email to Customer, Mark Ledger Synced, Download Placeholder. |

#### Form / workspace sections
- Detail page cards: Linked Payment Summary, Receipt Preview, Approval History, Dispatch Log, Ledger Sync Status.

#### Demo interactions that must work
- Generate acknowledgement from payment detail should prefill customer and amount.
- Email action should log a timestamp and change status to Emailed.

#### UI assumptions for this module
- Accounting sync is simulated by status update only.

### M08. Sales Order Management & Approvals

**Module group:** Order Execution  
**Business objective:** Create sales orders from PI plus payment/LC, validate exposure, apply approvals and release to operations.  
**Primary users:** Sales Manager; Sales Head; Finance Team; Operations / Order Fulfilment Team  
**Source reference:** p.13-p.14

#### Supported user journeys
- Convert accepted PI and payment/LC into a sales order
- Validate financial and compliance readiness before approval
- Route order through multi-level approval logic
- Release approved order to operations

#### Must-have UI capabilities
- PI + payment to sales order conversion
- Sales order status lifecycle
- Credit exposure validation for LC/SBLC/DP
- Multi-currency order handling
- Tax auto-calculation
- Compliance auto-calculation/check
- Approval rules by order value
- Approval rules by customer credit risk
- Approval rules by geography
- Release order to operations

#### Proposed screens and behavior
| Screen | Route | Purpose | Layout / Content | Filters / Columns | Primary Actions |
| --- | --- | --- | --- | --- | --- |
| Sales Order List | /orders | Monitor sales order creation, review, approval and release to operations. | Header KPIs; filter bar; table; alerts for risk/compliance holds. | **Filters:** Search, PI ref, customer, currency, approval state, release status, risk level.<br>**Columns / content:** Order No, PI Ref, Customer, Amount, Currency, Risk Flag, Approval Status, Release Status, Updated At. | Create Order, Open Detail, Submit for Review, Release to Operations. |
| Sales Order Builder / Detail | /orders/new or /orders/:orderId | Create or review orders linked to PI and payment/LC readiness, then route them for approval. | Multi-section page: Source PI & Payment, Order Lines, Risk & Compliance, Approval Matrix, Operations Handoff. | **Filters:** N/A<br>**Columns / content:** Approval matrix rows: Rule, Condition, Required Approver, Current State. | Save Draft, Submit for Review, Approve/Reject, Release to Operations. |

#### Form / workspace sections
- Order builder groups: Source Record Snapshot, Multi-currency Context, Credit Exposure Check, Tax & Compliance Summary, Approval Preview.

#### Demo interactions that must work
- Order cannot be released until approval state becomes Approved.
- High-risk orders should show a highlighted risk card and add Admin as an approver in the rail.

#### UI assumptions for this module
- Exact approval thresholds are not defined in source; use configurable demo rules stored in Admin > Workflows.

### M09. Order Fulfilment & Stock Allocation

**Module group:** Order Execution  
**Business objective:** Support RB-side internal fulfilment tasks including availability checks, stock reservation, packing/production triggers and dispatch commitments.  
**Primary users:** Operations / Order Fulfilment Team  
**Source reference:** p.15

#### Supported user journeys
- Check availability and reserve stock for an order
- Trigger production/packing and estimate dispatch

#### Must-have UI capabilities
- Item availability check
- Stock reservation
- Production request generation
- Packing request generation
- Estimated dispatch date calculation/publishing

#### Proposed screens and behavior
| Screen | Route | Purpose | Layout / Content | Filters / Columns | Primary Actions |
| --- | --- | --- | --- | --- | --- |
| Fulfilment Queue | /fulfilment | Show released orders awaiting allocation, production, packing or dispatch confirmation. | Queue table plus KPI strip and priority filters; selecting a row opens workspace. | **Filters:** Search, availability status, priority, dispatch ETA window, production required, packing required.<br>**Columns / content:** Order No, Customer, Availability, Reserved %, Production Required, Packing Required, Dispatch ETA, Priority. | Open Workspace, Reserve Stock, Create Production Request, Create Packing Request. |
| Fulfilment Workspace | /fulfilment/:orderId | Perform allocation and internal execution tasks for a single order. | Top order summary; sections for line availability, stock reservation, production request, packing request and dispatch ETA. | **Filters:** N/A<br>**Columns / content:** Line availability grid: SKU, Ordered Qty, Available Qty, Reserve Qty, Status. | Reserve Selected, Raise Production Request, Raise Packing Request, Update ETA. |

#### Form / workspace sections
- Workspace cards: Inventory Snapshot, Reservation Panel, Production Request Panel, Packing Panel, Dispatch Commitment.

#### Demo interactions that must work
- Reserve stock should immediately update reserved percentage and status.
- If a line is short, surface a shortage banner and keep the order in queue.

#### UI assumptions for this module
- Inventory is mocked; no warehouse system integration exists in phase 1.

### M10. Logistics & Shipment Tracking

**Module group:** Order Execution  
**Business objective:** Create shipments, assign logistics partners and track movement from packing through delivery closure.  
**Primary users:** Documentation / Logistics Team; Operations / Order Fulfilment Team  
**Source reference:** p.16

#### Supported user journeys
- Create shipment and assign logistics partner
- Capture shipment identifiers and update movement status
- Consume live tracking integrations where available

#### Must-have UI capabilities
- Full shipment creation
- Partial shipment creation
- Freight forwarder / shipping line assignment
- Container/AWB/BL tracking
- Shipment status lifecycle
- Live tracking API hooks

#### Proposed screens and behavior
| Screen | Route | Purpose | Layout / Content | Filters / Columns | Primary Actions |
| --- | --- | --- | --- | --- | --- |
| Shipment List | /shipments | Track shipments from creation through delivery closure, including partial shipments. | KPI strip; table; quick filters for status and logistics partner; timeline preview on row hover or drawer. | **Filters:** Search, order no, partner, shipment type (partial/full), status, mode, ETD/ETA range.<br>**Columns / content:** Shipment No, Order No, Customer, Partner, Type, Mode, Tracking IDs, Status, ETD, ETA. | Create Shipment, Open Detail, Update Status, Add Tracking IDs. |
| Shipment Detail | /shipments/:shipmentId | Capture partner assignment, shipment identifiers and movement timeline. | Header with shipment summary; tabs Overview, Tracking, Timeline, Related Documents; right rail with order summary. | **Filters:** N/A<br>**Columns / content:** Tracking cards for container/AWB/BL rather than table. | Edit Shipment, Update Milestone, Enable Live Tracking, Close Shipment. |

#### Form / workspace sections
- Shipment creation groups: Order Reference, Partial/Full Toggle, Partner Assignment, Tracking Identifiers, ETD/ETA, Notes.

#### Demo interactions that must work
- Partial shipment creation must retain reference to the parent sales order and show remaining quantity summary.
- Live tracking is a toggle that reveals a mock 'last synced' timestamp.

#### UI assumptions for this module
- Carrier APIs remain mocked. Use seeded timeline events and a refresh button.

### M11. Post-Shipment Documentation & Distribution

**Module group:** Documentation & Compliance  
**Business objective:** Prepare, version, approve and distribute post-shipment documents linked to each shipment.  
**Primary users:** Documentation / Logistics Team; Finance Team; Sales Manager  
**Source reference:** p.17-p.18

#### Supported user journeys
- Define shipment document requirements and checklist
- Upload, version and approve shipment documents
- Distribute post-shipment documents to stakeholders

#### Must-have UI capabilities
- Commercial invoice management
- Packing list management
- BL / AWB document handling
- COO / insurance / inspection document handling
- Fumigation / phytosanitary document handling
- Export declaration (EXIM) handling
- Bank covering letters for LC bill presentations
- PDF upload and link to shipment
- Document versioning
- Supervisory approval workflow
- Auto-email to customer / forwarder / internal teams

#### Proposed screens and behavior
| Screen | Route | Purpose | Layout / Content | Filters / Columns | Primary Actions |
| --- | --- | --- | --- | --- | --- |
| Post-Shipment Documents | /documents | Provide a work queue of shipments that need document preparation, approval or distribution. | Checklist summary cards; table grouped by shipment; quick status chips for pending docs. | **Filters:** Search, shipment no, customer, doc type, approval status, distribution status, payment mode.<br>**Columns / content:** Shipment No, Customer, Required Docs, Missing Docs, Latest Version Count, Approval Status, Distribution Status. | Open Pack, Upload Document, Approve Pack, Send Documents. |
| Shipment Document Pack | /documents/:shipmentId | Manage required documents, versions, approvals and stakeholder distribution for one shipment. | Checklist left pane, document cards center, approval/distribution right rail. | **Filters:** Filter checklist by required/optional/ready/pending.<br>**Columns / content:** Document card metadata: Doc Type, Version, Status, Uploaded By, Uploaded At. | Upload New Version, Mark Ready for Approval, Approve, Send to Customer/Forwarder/Internal. |

#### Form / workspace sections
- Checklist should include commercial invoice, packing list, BL/AWB, COO, insurance, inspection, fumigation, phytosanitary, EXIM declaration and bank covering letter where applicable.

#### Demo interactions that must work
- Each required document type should show at least one sample card in seed data.
- Approving a document pack should enable distribution actions and append timeline events.

#### UI assumptions for this module
- Real file preview can be a generic PDF thumbnail with metadata; actual document generation is out of scope for the demo.

### M12. Record Keeping, Archival & Audit Trail

**Module group:** Documentation & Compliance  
**Business objective:** Store records in a secure hierarchy, support search and retain immutable audit evidence across transactions and documents.  
**Primary users:** Documentation / Logistics Team; Finance Team; Sales Manager; Admin / Super Admin  
**Source reference:** p.19, p.2

#### Supported user journeys
- Archive records under a secure business hierarchy
- Search and retrieve archived records
- Maintain comprehensive audit trails

#### Must-have UI capabilities
- Secure folder structure Customer -> Year -> Order -> Shipment
- Search by customer, PI, SO, invoice, BL, SKU
- Audit trail with timestamp and user on every change

#### Proposed screens and behavior
| Screen | Route | Purpose | Layout / Content | Filters / Columns | Primary Actions |
| --- | --- | --- | --- | --- | --- |
| Archive Search | /archive | Search archived records and documents by commercial and shipment references. | Left filter rail, top search bar, results table, optional hierarchy breadcrumb preview. | **Filters:** Search, customer, year, PI, SO, invoice, BL, SKU, entity type.<br>**Columns / content:** Entity Type, Reference, Customer, Year, Order, Shipment, Path, Updated By, Updated At. | Open Item, Copy Reference, View Source Record. |
| Archive Item Detail | /archive/:itemId | Show secure hierarchy path, metadata and end-to-end audit history for a stored item. | Metadata summary + hierarchy breadcrumb + audit timeline + related links. | **Filters:** N/A<br>**Columns / content:** Audit entries shown in timeline format. | Open Related Record, Download Placeholder, View Audit Trail. |

#### Form / workspace sections
- Archive search must visually emphasize the hierarchy Customer -> Year -> Order -> Shipment.

#### Demo interactions that must work
- Global search should be able to deep-link into archive results.
- Audit timeline should show create/update/approve/email events seeded from upstream modules.

#### UI assumptions for this module
- Retention/legal hold logic is not implemented in phase 1; only the hierarchy and audit visibility are shown.

### M13. Reporting & Dashboards

**Module group:** Analytics & Insights  
**Business objective:** Provide pipeline, payment, shipment, documentation and sales performance visibility through standard reports and KPIs.  
**Primary users:** Sales Head; Finance Team; Operations / Order Fulfilment Team; Admin / Super Admin  
**Source reference:** p.20

#### Supported user journeys
- Run standard operational reports
- Monitor real-time KPIs and performance widgets
- Review customer-wise sales history

#### Must-have UI capabilities
- Standard pipeline report
- PI conversion report
- Payments and outstanding report
- Shipment in-progress / documentation pending report
- Customer-wise sales history
- Real-time KPIs for Sales, Finance and Operations
- Custom dashboard widgets

#### Proposed screens and behavior
| Screen | Route | Purpose | Layout / Content | Filters / Columns | Primary Actions |
| --- | --- | --- | --- | --- | --- |
| Reports & Dashboards | /reports | Provide role-aware KPI dashboards, standard reports and customer history entry points. | Tabs for Executive, Sales, Finance and Operations; KPI cards; charts; report library cards; recent exceptions panel. | **Filters:** Date range, business unit, customer, region, product, payment mode.<br>**Columns / content:** Report tables vary by card; base cards should include pipeline, PI conversion, outstanding, shipments in progress and documentation pending. | Open Report, Apply Filters, Save View (demo only), Export Placeholder. |
| Customer Sales History | /reports/customer-history | Allow account-level review of historical business and document progression. | Customer selector + trend charts + transaction timeline + related quote/order list. | **Filters:** Customer, date range, product, geography.<br>**Columns / content:** Transaction list: Date, Document Type, Reference, Value, Status. | Change Customer, Open Related Record, Export Placeholder. |

#### Form / workspace sections
- Executive tab: topline KPIs, collections vs target, delays, contribution by product.
- Sales tab: lead pipeline, quote conversion, customer history shortcuts.
- Finance tab: PI aging, payments, LC alerts, acknowledgements pending.
- Operations tab: fulfilment queue, shipments in progress, docs pending.

#### Demo interactions that must work
- Charts should react to filter changes using seeded datasets.
- KPI cards should deep-link into filtered lists where possible.

#### UI assumptions for this module
- All analytics use mocked data derived from seed fixtures; no data warehouse/report engine integration is required.

### M14. Administration, Security & Integrations

**Module group:** Platform, Security & Integration  
**Business objective:** Provide platform configuration, RBAC, integrations, security, performance, uptime and backup controls required for operation.  
**Primary users:** Admin / Super Admin; Finance Team; Sales Head  
**Source reference:** p.21-p.23

#### Supported user journeys
- Manage users, roles and permissions
- Configure integrations and platform services
- Maintain security, performance, availability and recovery controls

#### Must-have UI capabilities
- Web-based, mobile-responsive UI
- Modular microservice architecture (preferred)
- REST APIs
- Role-based access control
- SMTP integration
- FX Rate API integration
- Document storage integration (Azure/AWS S3/on-prem)
- Shipping API integrations (FedEx/DHL/Maersk)
- Accounting integration (Tally/SAP/QuickBooks)
- Payment gateway integrations
- Encryption at rest and in transit
- Page load performance under 2 seconds
- 99.5% uptime target
- Scalability for order/document growth
- GDPR and export-import compliance
- Daily backups and disaster recovery plan

#### Proposed screens and behavior
| Screen | Route | Purpose | Layout / Content | Filters / Columns | Primary Actions |
| --- | --- | --- | --- | --- | --- |
| Administration | /admin | Configure users, roles, workflows, integrations and system health from one admin workspace. | Tabbed admin page: Users & Roles, Approval Rules, Integrations, System Health; each tab with cards and tables. | **Filters:** Tab-specific filters such as role, active status or integration type.<br>**Columns / content:** Users tab columns: Name, Email, Role, Status, Last Login. Approval Rules tab columns: Rule, Applies To, Conditions, Approvers, Status. Integrations tab columns: Service, Type, Environment, Status, Last Sync. | Create User, Edit Role Access, Add Approval Rule, Toggle Integration, View Health Logs. |

#### Form / workspace sections
- Users & Roles: user profile, role assignment, module visibility matrix.
- Approval Rules: module, threshold, geography, risk band, approver chain.
- Integrations: service settings, environment badges, status indicators.
- System Health: uptime card, backup status, document storage status, performance notes.

#### Demo interactions that must work
- Changing approval rules should update helper text in order/quote detail screens using shared config.
- Role visibility changes should update the sidebar when the demo role switcher is changed.

#### UI assumptions for this module
- Real security, encryption and uptime are not implemented in the UI demo; surface them as configuration/health cards only.

## 10. How to use this pack with Codex

Do **not** ask Codex to build the full UI in one run. Use the staged prompt files included with this package.

### Recommended workflow
1. Put the contents of this pack into the repo's `docs/` folder.
2. Start with **Stage 00** and complete only that stage.
3. After each stage, verify the build, click through all touched routes, and update the implementation log.
4. Only then move to the next stage.

### Files Codex should always read first
- `docs/ui-build-pack.md`
- `docs/route-map.md`
- `docs/mock-data-schema.md`
- `docs/component-registry.md`
- `docs/implementation-log.md`
- `docs/demo-scenarios.md`

### Companion prompt files
- `prompts/common-codex-instructions.md`
- `prompts/stage-00-foundation.md`
- `prompts/stage-01-crm.md`
- `prompts/stage-02-products-pricing.md`
- `prompts/stage-03-quotes.md`
- `prompts/stage-04-proforma-invoices.md`
- `prompts/stage-05-payments.md`
- `prompts/stage-06-lc-and-acknowledgements.md`
- `prompts/stage-07-orders-and-approvals.md`
- `prompts/stage-08-fulfilment.md`
- `prompts/stage-09-shipments.md`
- `prompts/stage-10-documents-and-archive.md`
- `prompts/stage-11-reports.md`
- `prompts/stage-12-admin-and-polish.md`

### Common instruction block
You are extending an existing frontend-only ERP demo built in React + TypeScript. The goal is not production backend behavior; the goal is a polished, clickable client demo with realistic state transitions, seeded data and clean information architecture.

Before coding:
1. Read `docs/ui-build-pack.md`, `docs/route-map.md`, `docs/mock-data-schema.md`, `docs/component-registry.md`, `docs/implementation-log.md` and `docs/demo-scenarios.md`.
2. Do not refactor unrelated completed modules unless a change is required for route consistency or shared component reuse.
3. Keep all work frontend-only. Use mock services, local fixtures and persisted in-browser demo state. No real backend, auth, SMTP, FX, shipping, storage or accounting integrations.
4. Use the established stack and patterns: React + TypeScript, React Router, Tailwind, shadcn-inspired components, reusable cards/tables/forms, accessible labels and responsive desktop-first layouts.
5. Preserve stable route names and stable mock entity contracts so later stages do not break.
6. Every action should be demo-friendly: either navigate, open a modal/drawer, update local state, append timeline activity, or show a toast.
7. At the end, update `docs/route-map.md`, `docs/component-registry.md`, `docs/mock-data-schema.md` (if schema changed), `docs/implementation-log.md` and `docs/demo-scenarios.md` with what was completed.
8. Ensure the app still builds and every touched route works.

General UI expectations:
- Sidebar + top bar shell already exists and must be reused.
- Detail pages should have a summary header, main content area and a right rail for activity/related records when appropriate.
- Use consistent status badges, KPI cards, filter bars and empty/loading/error states.
- Prefer drawers/modals for lightweight create/edit flows and full pages for complex builders/workspaces.
- Keep the ERP tone professional, data-dense and clean; avoid marketing-style visuals.

## 11. Demo walkthrough scenarios

### Lead to Quote
1. Switch to Sales Manager role and land on dashboard.
2. Create a new inbound lead, assign owner and log first contact.
3. Convert the lead into a customer from the lead detail page.
4. Open Quote Builder, select the customer, add products and submit a quote for approval.
5. Switch to Sales Head, approve the quote, then switch to Finance and approve it.
6. Return to Sales Manager, open the approved quote and trigger 'Send to Client'.

### Quote to PI to Payment
1. From an approved quote, create a Proforma Invoice.
2. Add freight, insurance and taxes, submit PI for approval and mark it as Sent.
3. Mark PI as Accepted and open the payment register.
4. Record a payment against the PI, upload proof metadata and reconcile the amount.
5. Generate a receipt acknowledgement, approve it as Finance and email it to the customer.

### Order to Shipment to Documents
1. Create a Sales Order from the accepted PI/payment context.
2. Route it through approval and release it to Operations.
3. Reserve stock in Fulfilment, set a dispatch ETA and create a shipment.
4. Update shipment milestones through In Transit and open the linked document pack.
5. Approve and distribute the shipment document pack, then view the archive item and audit trail.

### Management Review
1. Open Reports & Dashboards as Sales Head, Finance and Operations via the role switcher.
2. Use KPI cards and report filters to show pipeline, outstanding payments, active shipments and documentation pending.
3. Open Customer Sales History and drill back into an underlying quote/order.

### Admin Configuration
1. Switch to Admin and open the Administration workspace.
2. Review role visibility, update a demo approval rule and inspect integrations/system health cards.
3. Switch back to Sales or Finance to confirm navigation and helper text reflect the updated config.