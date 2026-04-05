# Stage 06 – Letter of Credit & Receipt Acknowledgements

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
Implement LC case management plus payment acknowledgement generation and dispatch.

## Routes in scope
- `/lc`
- `/lc/:lcId`
- `/acknowledgements`
- `/acknowledgements/:ackId`

## What to build
- LC case list and detail with milestones, checklist, amendments and alerts.
- Acknowledgement list and detail with preview, approval and ledger sync cards.
- Cross-links from payment detail to LC and acknowledgement flows.

## Screen and module guidance
Module M06 – Letter of Credit Handling:
- Build **LC Case List** at `/lc` with: KPI strip; alert cards for expiring LCs; table with utilization/milestone chips. Primary actions: Create LC Case, Open Detail, Add Amendment, Generate LC Pack.
- Build **LC Detail** at `/lc/:lcId` with: Header summary; tabs Overview, Milestones, Documents, Amendments, Alerts; right rail with linked PI/order/shipment. Primary actions: Update Milestone, Add Amendment, Mark Checklist Item Ready, Trigger Reminder.
Module M07 – Payment Receipt Acknowledgement:
- Build **Acknowledgement List** at `/acknowledgements` with: Compact KPI cards + table; filter bar; row actions for approve/email/open. Primary actions: Generate Acknowledgement, Open Detail, Approve, Email Receipt.
- Build **Acknowledgement Detail** at `/acknowledgements/:ackId` with: Receipt preview panel + approval rail + dispatch card + ledger status card. Primary actions: Approve, Email to Customer, Mark Ledger Synced, Download Placeholder.

## Additional notes
- LC detail should show milestone progression, document checklist and amendment history in tabs.
- Acknowledgement generation should be reachable from payment detail.

## Acceptance criteria
- LC detail shows milestone progression and expiring alerts.
- Payment can generate an acknowledgement and move it through email/sync states.

## Update the docs before finishing
- `docs/implementation-log.md` with what was built, any shortcuts taken and open questions.
- `docs/route-map.md` if any route ownership or deep-link behavior changed.
- `docs/mock-data-schema.md` if any entity shape changed.
- `docs/component-registry.md` with any newly introduced shared component.
- `docs/demo-scenarios.md` if this stage unlocks or changes a walkthrough.