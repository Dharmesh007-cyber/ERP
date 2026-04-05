# ERP UI Route Map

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

## Stage 00 route readiness (2026-03-12)
- All routes listed above are registered in the router.
- `/dashboard` and `/approvals` are implemented with interactive UI and seeded data.
- Remaining routes intentionally render stage placeholders with role-based access checks so Stage 01+ can replace them incrementally without renaming paths.

## Stage 01 route readiness (2026-03-12)
- CRM routes are implemented with interactive stateful behavior:
  - `/crm/customers`
  - `/crm/customers/:customerId`
  - `/crm/leads`
  - `/crm/leads/:leadId`
- Lead-to-customer conversion now deep-links from lead detail into customer detail using persisted IDs.

## Stage 02 route readiness (2026-03-12)
- Product and pricing routes are implemented with persisted editing flows:
  - `/products/catalog`
  - `/products/pricing`
- Pricing resolver preview now returns deterministic matched-rule output for demo pricing validation.

## Stage 03 route readiness (2026-03-12)
- Quote routes are implemented with stateful workflow behavior:
  - `/quotes`
  - `/quotes/new`
  - `/quotes/:quoteId`
- Quote detail now supports revision, approval actions and send-to-client modal interactions with persisted status updates.

## Stage 04 route readiness (2026-03-12)
- PI routes are implemented with persisted state and status transitions:
  - `/proforma-invoices`
  - `/proforma-invoices/new`
  - `/proforma-invoices/:piId`
- PI builder now supports preselected quote context from quote detail (`/proforma-invoices/new?quoteId=...`).

## Stage 05 route readiness (2026-03-12)
- Payment routes are implemented with persisted workflow behavior:
  - `/payments`
  - `/payments/:paymentId`
- PI detail now deep-links into payment creation context (`/payments?piId=...`).

## Stage 06 route readiness (2026-03-12)
- LC and acknowledgement routes are implemented with persisted lifecycle workflows:
  - `/lc`
  - `/lc/:lcId`
  - `/acknowledgements`
  - `/acknowledgements/:ackId`
- Payment detail now deep-links into Stage 06 finance flows:
  - `/lc?paymentId=...`
  - `/acknowledgements?paymentId=...`

## Stage 07 route readiness (2026-03-12)
- Sales order routes are implemented with persisted review/release workflow behavior:
  - `/orders`
  - `/orders/new`
  - `/orders/:orderId`
- Order builder now supports PI/payment context prefill via query parameters:
  - `/orders/new?piId=...`
  - `/orders/new?piId=...&paymentId=...`
- `/approvals` is now a live aggregated inbox grouped by module and urgency across quote/PI/payment/acknowledgement/document/order tasks.

## Stage 08 route readiness (2026-03-12)
- Fulfilment routes are implemented with persisted queue/workspace behavior:
  - `/fulfilment`
  - `/fulfilment/:orderId`
- Released orders now sync into fulfilment tasks with reservation, production/packing request and ETA update actions.
- Sales order detail now deep-links into the fulfilment workspace:
  - `/orders/:orderId` -> `/fulfilment/:orderId`

## Stage 09 route readiness (2026-03-12)
- Shipment routes are implemented with persisted creation/list/detail behavior:
  - `/shipments`
  - `/shipments/new`
  - `/shipments/:shipmentId`
- Shipment builder now supports fulfilment-context prefill:
  - `/shipments/new?orderId=...`
- Fulfilment workspace now deep-links into shipment creation:
  - `/fulfilment/:orderId` -> `/shipments/new?orderId=...`

## Stage 10 route readiness (2026-03-12)
- Document and archive routes are implemented with persisted queue/workspace/audit behavior:
  - `/documents`
  - `/documents/:shipmentId`
  - `/archive`
  - `/archive/:itemId`
- Shipment detail now deep-links into active Stage 10 workflows:
  - `/shipments/:shipmentId` -> `/documents/:shipmentId`
  - `/shipments/:shipmentId` -> `/archive`

## Stage 11 route readiness (2026-03-12)
- Reporting routes are implemented with role-aware analytics behavior:
  - `/reports`
  - `/reports/customer-history`
- Dashboard route is now Stage 11-enhanced:
  - `/dashboard` supports role-prioritized focus tabs and KPI deep-links into source modules.
- Reports module now provides in-app drill-through routing:
  - `/reports` report cards open source routes (`/quotes`, `/payments`, `/lc`, `/shipments`, `/documents`, etc.).
  - `/reports/customer-history` transaction references deep-link to source records (`/quotes/:quoteId`, `/proforma-invoices/:piId`, `/payments/:paymentId`, `/orders/:orderId`, `/shipments/:shipmentId`, `/documents/:shipmentId`).

## Stage 12 route readiness (2026-03-12)
- Administration route is implemented with tabbed configuration workspaces:
  - `/admin`
- Route-access behavior is now dynamically overrideable from admin settings:
  - Per-role route visibility overrides are applied by `isRoleAllowed`.
  - Sidebar sections and command-search target visibility follow override state.
- Approval rule helper-text linkage is now active on quote/order routes:
  - `/quotes/new`
  - `/quotes/:quoteId`
  - `/orders/new`
  - `/orders/:orderId`
