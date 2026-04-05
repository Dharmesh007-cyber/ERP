# Stage 12 – Administration, Workflow Config & Demo Polish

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
Implement admin workspace, finalize role-based navigation, responsive polish and demo walkthrough readiness.

## Routes in scope
- `/admin`

## What to build
- Admin tabs for Users & Roles, Approval Rules, Integrations and System Health.
- Sidebar visibility matrix driven by role config.
- Responsive cleanup, placeholder error/empty/loading states and walkthrough seed data alignment.

## Screen and module guidance
Module M14 – Administration, Security & Integrations:
- Build **Administration** at `/admin` with: Tabbed admin page: Users & Roles, Approval Rules, Integrations, System Health; each tab with cards and tables. Primary actions: Create User, Edit Role Access, Add Approval Rule, Toggle Integration, View Health Logs.

## Additional notes
- Admin > Approval Rules should feed helper text or approval preview widgets on quote/order pages.
- Finish with coherent loading, empty and error states on all major routes.

## Acceptance criteria
- Admin can modify a demo approval rule and see helper text update on dependent screens.
- All core routes show polished empty/loading states and can be demoed end to end.

## Update the docs before finishing
- `docs/implementation-log.md` with what was built, any shortcuts taken and open questions.
- `docs/route-map.md` if any route ownership or deep-link behavior changed.
- `docs/mock-data-schema.md` if any entity shape changed.
- `docs/component-registry.md` with any newly introduced shared component.
- `docs/demo-scenarios.md` if this stage unlocks or changes a walkthrough.