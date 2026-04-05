# Stage 01 – CRM: Customers, Leads & Interactions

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
Build customer and lead management flows, including timeline logging and lead conversion.

## Routes in scope
- `/crm/customers`
- `/crm/customers/:customerId`
- `/crm/leads`
- `/crm/leads/:leadId`

## What to build
- Customer list and detail screens with tabs for overview, commercial terms, compliance, commitments and interactions.
- Lead registry with table/kanban toggle, lead detail page and interaction timeline.
- Create/edit drawers or pages for customers and leads.
- Lead conversion action that creates/links a customer and preserves activity history.

## Screen and module guidance
Module M01 – Customer, Contract & Lead Management:
- Build **Customer List** at `/crm/customers` with: Header with KPI strip; filter bar; customer table; optional quick-view drawer. Primary actions: New Customer, Open Detail, Add Interaction, Set On Hold, Export List.
- Build **Customer Detail** at `/crm/customers/:customerId` with: Top summary card + status badge; tabbed content: Overview, Commercial Terms, Compliance, Commitments, Interactions; right rail with recent activity and related quotes/PIs. Primary actions: Edit Customer, Add Contact, Log Interaction, Create Quote, Duplicate Profile.
- Build **Lead Registry / Pipeline** at `/crm/leads` with: Toggle between table and kanban board; filter bar; side panel with next follow-ups. Primary actions: New Lead, Assign Owner, Log Contact, Convert Lead, Move Stage.
- Build **Lead Detail** at `/crm/leads/:leadId` with: Header summary; tabs for Overview, Timeline, Notes, Conversion; right rail with quick actions. Primary actions: Reassign, Add Follow-up, Mark Qualified, Convert to Customer/Opportunity.

## Additional notes
- Customer detail should expose a quick action to create a quote later.
- Lead conversion must carry over owner and interaction history.

## Acceptance criteria
- User can create a customer and see it in list/detail view.
- User can create a lead, move it through stages and convert it into a customer.

## Update the docs before finishing
- `docs/implementation-log.md` with what was built, any shortcuts taken and open questions.
- `docs/route-map.md` if any route ownership or deep-link behavior changed.
- `docs/mock-data-schema.md` if any entity shape changed.
- `docs/component-registry.md` with any newly introduced shared component.
- `docs/demo-scenarios.md` if this stage unlocks or changes a walkthrough.