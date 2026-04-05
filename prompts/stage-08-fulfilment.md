# Stage 08 – Fulfilment & Stock Allocation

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
Implement the operations queue and order-level fulfilment workspace.

## Routes in scope
- `/fulfilment`
- `/fulfilment/:orderId`

## What to build
- Fulfilment queue with priority filters.
- Fulfilment workspace with stock reservation, production request, packing request and dispatch ETA.
- Mock shortage/reservation behavior.

## Screen and module guidance
Module M09 – Order Fulfilment & Stock Allocation:
- Build **Fulfilment Queue** at `/fulfilment` with: Queue table plus KPI strip and priority filters; selecting a row opens workspace. Primary actions: Open Workspace, Reserve Stock, Create Production Request, Create Packing Request.
- Build **Fulfilment Workspace** at `/fulfilment/:orderId` with: Top order summary; sections for line availability, stock reservation, production request, packing request and dispatch ETA. Primary actions: Reserve Selected, Raise Production Request, Raise Packing Request, Update ETA.

## Additional notes
- If stock is insufficient, show a shortage alert and keep the task in queue.
- Use a compact line-item allocation grid in the workspace.

## Acceptance criteria
- Released orders appear in fulfilment queue.
- Reservation and ETA actions update the order state.

## Update the docs before finishing
- `docs/implementation-log.md` with what was built, any shortcuts taken and open questions.
- `docs/route-map.md` if any route ownership or deep-link behavior changed.
- `docs/mock-data-schema.md` if any entity shape changed.
- `docs/component-registry.md` with any newly introduced shared component.
- `docs/demo-scenarios.md` if this stage unlocks or changes a walkthrough.