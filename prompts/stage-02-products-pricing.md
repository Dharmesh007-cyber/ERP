# Stage 02 – Product Catalog & Pricing Rules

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
Build the product master and pricing rules interfaces used by quotes and PIs.

## Routes in scope
- `/products/catalog`
- `/products/pricing`

## What to build
- Product catalog table with create/edit drawer.
- Pricing rules table with create/edit flow.
- Price preview/resolver widget for product + customer/tier + currency.
- Seed fixtures that will be reused by quote and PI stages.

## Screen and module guidance
Module M02 – Product & Pricing Management:
- Build **Product Catalog** at `/products/catalog` with: Header with catalog stats; table; create/edit drawer for product maintenance. Primary actions: Add Product, Edit Product, Activate/Deactivate, Duplicate Product.
- Build **Pricing Rules** at `/products/pricing` with: Split view: rules table on left, rule drawer/editor on right or modal; include price preview widget. Primary actions: New Rule, Edit Rule, Disable Rule, Preview Resolved Price.

## Additional notes
- Do not overbuild pricing logic; a deterministic resolver function is enough for the demo.
- Expose a visible badge showing whether a rule is customer-specific, tier-based or currency-specific.

## Acceptance criteria
- Catalog and pricing rules are editable in-browser and persist locally.
- Resolved price preview works from seeded rules.

## Update the docs before finishing
- `docs/implementation-log.md` with what was built, any shortcuts taken and open questions.
- `docs/route-map.md` if any route ownership or deep-link behavior changed.
- `docs/mock-data-schema.md` if any entity shape changed.
- `docs/component-registry.md` with any newly introduced shared component.
- `docs/demo-scenarios.md` if this stage unlocks or changes a walkthrough.