# ERP UI Demo Scenarios

## Stage 00 Smoke Walkthrough

1. Open `/dashboard` and verify KPI cards and activity timeline render.
2. Use the top bar role switcher to change between Sales Manager, Finance Team and Admin and confirm dashboard metrics change by role.
3. Open command search (`Ctrl+K`) and navigate to `/approvals`.
4. In `/approvals`, test search and status filters, then open an approval row deep link.
5. Confirm unresolved modules open as registered placeholder routes rather than dead links.

## Stage 01 CRM Smoke Walkthrough

1. Open `/crm/customers`, create a customer from the `New Customer` panel, and confirm it appears in the table.
2. Open that customer detail page and add an interaction from the header action.
3. Open `/crm/leads`, create a new lead, and move it through at least one stage.
4. Convert the lead from lead detail and confirm the conversion tab shows the linked customer.
5. Follow the conversion deep-link to `/crm/customers/:customerId` and verify copied lead-history interactions are visible.

## Stage 02 Product & Pricing Smoke Walkthrough

1. Open `/products/catalog`, add a new product, and confirm it appears in the table.
2. Edit that product and toggle active/inactive status.
3. Open `/products/pricing`, create a customer-specific rule for a seeded customer.
4. Use the resolver widget to preview price resolution with matching product/customer/currency.
5. Disable the rule and re-run preview to validate fallback behavior.

## Stage 03 Quote Smoke Walkthrough

1. Open `/quotes/new`, select a customer, set business unit, and add/edit line items.
2. Save as draft and verify the new quote appears in `/quotes`.
3. Submit a draft for approval and open `/quotes/:quoteId`.
4. Switch roles to Sales Head and Finance to approve the quote in sequence.
5. Use `Send to Client` on an approved quote and confirm activity/version status updates in detail tabs.

## Stage 04 PI Smoke Walkthrough

1. Open an approved quote detail and use `Convert to PI`.
2. In `/proforma-invoices/new`, verify quote line items are prefilled and adjust charges/instructions.
3. Submit the PI for approval and open `/proforma-invoices/:piId`.
4. Approve and send the PI, then review acceptance and email log tabs.
5. Mark PI as accepted and confirm payment/order actions become enabled.

## Stage 05 Payment Smoke Walkthrough

1. Open an accepted PI and use `Create Payment Record` (should open `/payments?piId=...`).
2. In `/payments`, post a payment and verify PI outstanding values plus partial-payment hint behavior.
3. Open `/payments/:paymentId`, upload proof metadata and verify entry appears in the Proofs tab.
4. Trigger `Request Partial Approval`, then approve it as Finance/Admin and confirm status chip updates.
5. Run `Reconcile Amount` and validate reconciliation status and activity timeline updates.

## Stage 06 LC & Acknowledgement Smoke Walkthrough

1. From a payment detail page, open `/lc?paymentId=...` and create an LC case linked to that payment.
2. Open `/lc/:lcId`, update milestone, mark one checklist item ready and add an amendment.
3. Trigger an LC reminder and confirm the Alerts tab shows the new alert entry.
4. From payment detail or `/acknowledgements`, generate a new acknowledgement and open `/acknowledgements/:ackId`.
5. Approve the acknowledgement, email it to customer and mark ledger synced; verify status chips and activity timeline update.

## Stage 07 Orders & Approval Inbox Smoke Walkthrough

1. Open an accepted PI or payment detail and navigate to `/orders/new` via context deep-link.
2. In the order builder, confirm PI/payment prefill, adjust risk/compliance fields and submit for review.
3. Open `/orders/:orderId`, approve through sales-head and finance steps, then clear blockers if needed.
4. Trigger `Release to Operations` and verify status becomes `Released to Operations`.
5. Open `/approvals` and validate module + urgency grouping with tasks pulled from quotes, payments, PI, acknowledgements, documents and orders.

## Stage 08 Fulfilment Smoke Walkthrough

1. Open `/orders` and ensure at least one sales order is in `Released to Operations`.
2. Open `/fulfilment` and verify released orders appear in queue with KPI counts and shortage alert behavior.
3. Use queue row actions to `Reserve`, `Production` and `Packing`, then confirm status/percentage updates.
4. Open `/fulfilment/:orderId`, adjust line-level reserve quantities and click `Reserve Selected`.
5. Update dispatch ETA and verify activity timeline plus order/PI quick links in the right rail.

## Stage 09 Shipment Smoke Walkthrough

1. From `/fulfilment/:orderId`, use `Create Shipment` to open `/shipments/new?orderId=...`.
2. In shipment builder, select partial/full mode, verify ordered/reserved/remaining quantity context and create shipment.
3. Open `/shipments` and validate status + partner filters, KPI counts and timeline preview drawer.
4. Use row actions to update milestone status and add tracking identifiers.
5. Open `/shipments/:shipmentId`, verify Overview/Tracking/Timeline/Related Documents tabs, toggle live tracking and run `Sync Now`.

## Stage 10 Documents & Archive Smoke Walkthrough

1. Open `/documents` and validate shipment-grouped queue rows, missing-doc counts and approval/distribution filters.
2. Use row actions to upload one missing document and approve/send the pack.
3. Open `/documents/:shipmentId`, review checklist states, upload a new version and send approved docs to customer/forwarder.
4. Open `/archive` and search by shipment/order reference to find the archived pack.
5. Open `/archive/:itemId`, verify hierarchy breadcrumb, audit timeline and source-record deep-links.

## Stage 11 Dashboards & Reports Smoke Walkthrough

1. Open `/dashboard`, switch roles, and confirm focus-tab ordering changes by active role.
2. Click KPI cards from each focus tab and validate deep-links open the expected source modules.
3. Open `/reports`, change role tabs and filter values, and verify KPI/report-card/exception content updates.
4. Open any report card using `Open Report`, review slide-panel detail rows, and drill to source records with `Open Record` or `Open Source`.
5. Open `/reports/customer-history`, switch customer/date range, and confirm trend cards, transaction table and timeline align with the selected account.

## Stage 12 Administration & Polish Smoke Walkthrough

1. Switch to Admin role and open `/admin`; verify all four tabs render (Users & Roles, Approval Rules, Integrations, System Health).
2. In Users & Roles, update one user's role and toggle one route visibility override in the matrix; switch to that role and confirm sidebar visibility changes.
3. In Approval Rules, edit helper text for the active Sales Orders rule and save.
4. Open `/orders/new` or `/orders/:orderId` and verify the approval helper section reflects the updated rule text.
5. In Integrations, toggle one service status and confirm System Health logs show the new event with updated severity.

## Lead to Quote

1. Switch to Sales Manager role and land on dashboard.
2. Create a new inbound lead, assign owner and log first contact.
3. Convert the lead into a customer from the lead detail page.
4. Open Quote Builder, select the customer, add products and submit a quote for approval.
5. Switch to Sales Head, approve the quote, then switch to Finance and approve it.
6. Return to Sales Manager, open the approved quote and trigger 'Send to Client'.

## Quote to PI to Payment

1. From an approved quote, create a Proforma Invoice.
2. Add freight, insurance and taxes, submit PI for approval and mark it as Sent.
3. Mark PI as Accepted and open the payment register.
4. Record a payment against the PI, upload proof metadata and reconcile the amount.
5. Generate a receipt acknowledgement, approve it as Finance and email it to the customer.

## Order to Shipment to Documents

1. Create a Sales Order from the accepted PI/payment context.
2. Route it through approval and release it to Operations.
3. Reserve stock in Fulfilment, set a dispatch ETA and create a shipment.
4. Update shipment milestones through In Transit and open the linked document pack.
5. Approve and distribute the shipment document pack, then view the archive item and audit trail.

## Management Review

1. Open Reports & Dashboards as Sales Head, Finance and Operations via the role switcher.
2. Use KPI cards and report filters to show pipeline, outstanding payments, active shipments and documentation pending.
3. Open Customer Sales History and drill back into an underlying quote/order.

## Admin Configuration

1. Switch to Admin and open the Administration workspace.
2. Review role visibility, update a demo approval rule and inspect integrations/system health cards.
3. Switch back to Sales or Finance to confirm navigation and helper text reflect the updated config.
