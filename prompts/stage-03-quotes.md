# Stage 03 – Sales Quotations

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
Implement quote list, builder, detail, versioning and approval flow visuals.

## Routes in scope
- `/quotes`
- `/quotes/new`
- `/quotes/:quoteId`

## What to build
- Quote list with status badges and version info.
- Quote builder with business unit logic (RM/RB), line-item grid, totals and validity controls.
- Quote detail with approval rail, version tab and activity log.
- Mock send-to-client modal and revise-version flow.

## Screen and module guidance
Module M03 – Sales Quotation Management:
- Build **Quote List** at `/quotes` with: KPI strip + filter bar + table; badges for entity/currency/approval state; row opens detail. Primary actions: New Quote, Duplicate, Revise, Open Detail, Send Reminder.
- Build **Quote Builder** at `/quotes/new` with: 4-step page or card sections: Context, Line Items, Commercial Controls, Review & Submit. Primary actions: Save Draft, Submit for Approval, Create New Version, Preview PDF, Cancel.
- Build **Quote Detail** at `/quotes/:quoteId` with: Header summary; tabs for Overview, Versions, Approvals, Activity; right rail for customer quick facts. Primary actions: Approve/Reject, Send to Client, Revise Quote, Convert to PI.

## Additional notes
- Business unit RM must lock quote currency to USD.
- Business unit RB must default to INR and optionally show an FX conversion block.
- Approved quotes should expose a CTA to create a PI.

## Acceptance criteria
- User can create a new quote from a customer and product selection.
- Versioning and approval states are visible and update locally.

## Update the docs before finishing
- `docs/implementation-log.md` with what was built, any shortcuts taken and open questions.
- `docs/route-map.md` if any route ownership or deep-link behavior changed.
- `docs/mock-data-schema.md` if any entity shape changed.
- `docs/component-registry.md` with any newly introduced shared component.
- `docs/demo-scenarios.md` if this stage unlocks or changes a walkthrough.