# Stage 00 – Foundation, App Shell & Demo Infrastructure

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
Bootstrap the React frontend, create the app shell, routing skeleton, shared UI primitives, mock data layer, role switcher and living docs.

## Routes in scope
- `/dashboard`
- `/approvals`

## What to build
- Vite + React + TypeScript + Tailwind + shadcn-style component setup.
- Responsive AppShell with sidebar, top bar, breadcrumbs, role switcher and command search.
- Shared components: PageHeader, KpiCard, FilterBar, StatusBadge, DataTable placeholder, EmptyState, ActivityTimeline shell.
- Mock data architecture using local JSON/TS fixtures and a service layer; use localStorage or Zustand persist for demo state.
- Initial dashboard with placeholder KPI cards and recent activity.
- Create docs files: route-map.md, mock-data-schema.md, component-registry.md, implementation-log.md, demo-scenarios.md.

## Screen and module guidance
Create the routing skeleton, shell, dashboard placeholder, role switcher, shared UI tokens and mock-service architecture.

## Additional notes
- Create a placeholder route component for every canonical route even if content will be filled later.
- Set up a shared `StatusBadge` map and a central mock store structure from day one.
- Use a `Demo Role Switcher` in the header instead of auth.

## Acceptance criteria
- App builds and runs with all top-level routes registered.
- Sidebar navigation is clickable even if later pages are placeholders.
- Role switcher changes visible navigation options and dashboard content.

## Update the docs before finishing
- `docs/implementation-log.md` with what was built, any shortcuts taken and open questions.
- `docs/route-map.md` if any route ownership or deep-link behavior changed.
- `docs/mock-data-schema.md` if any entity shape changed.
- `docs/component-registry.md` with any newly introduced shared component.
- `docs/demo-scenarios.md` if this stage unlocks or changes a walkthrough.