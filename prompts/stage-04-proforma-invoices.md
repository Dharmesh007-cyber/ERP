# Stage 04 – Proforma Invoices

## Common instructions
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

## Stage objective
Implement PI generation from approved quote, charges, tracking and acceptance.

## Routes in scope
- `/proforma-invoices`
- `/proforma-invoices/new`
- `/proforma-invoices/:piId`

## What to build
- PI list with state, sent date and acceptance indicators.
- PI builder fed from approved quote summary.
- PI detail with status tracker, related records and acceptance path.

## Screen and module guidance
Module M04 – Proforma Invoice Management:
- Build **PI List** at `/proforma-invoices` with: KPI cards; table; filters; status timeline chips visible in each row. Primary actions: Create from Quote, Open Detail, Resend Email, Mark Accepted.
- Build **PI Builder** at `/proforma-invoices/new` with: Source quote summary at top; sections for line items, charges, packing/special instructions, export-ready preview. Primary actions: Save Draft, Submit for Approval, Preview PI, Send PI.
- Build **PI Detail** at `/proforma-invoices/:piId` with: Header summary with status tracker; tabs Overview, Activity, Acceptance, Related Records. Primary actions: Approve/Reject, Send PI, Mark Accepted, Create Payment Record, Create Sales Order.

## Additional notes
- PI should pull forward quote line items and show charge cards for taxes, freight and insurance.
- Accepted PI should unlock payment and order actions.

## Acceptance criteria
- Approved quotes can start the PI flow.
- PI status can move through Draft, Pending Approval, Approved, Sent and Accepted.

## Update the docs before finishing
- `docs/implementation-log.md` with what was built, any shortcuts taken and open questions.
- `docs/route-map.md` if any route ownership or deep-link behavior changed.
- `docs/mock-data-schema.md` if any entity shape changed.
- `docs/component-registry.md` with any newly introduced shared component.
- `docs/demo-scenarios.md` if this stage unlocks or changes a walkthrough.