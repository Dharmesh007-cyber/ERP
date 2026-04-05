# Stage 10 – Post-Shipment Documents & Archive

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
Implement document pack management, approvals, distribution and archive search/audit.

## Routes in scope
- `/documents`
- `/documents/:shipmentId`
- `/archive`
- `/archive/:itemId`

## What to build
- Documents work queue grouped by shipment.
- Shipment document pack workspace with checklist, version cards and distribution panel.
- Archive search and item detail with hierarchy and audit timeline.

## Screen and module guidance
Module M11 – Post-Shipment Documentation & Distribution:
- Build **Post-Shipment Documents** at `/documents` with: Checklist summary cards; table grouped by shipment; quick status chips for pending docs. Primary actions: Open Pack, Upload Document, Approve Pack, Send Documents.
- Build **Shipment Document Pack** at `/documents/:shipmentId` with: Checklist left pane, document cards center, approval/distribution right rail. Primary actions: Upload New Version, Mark Ready for Approval, Approve, Send to Customer/Forwarder/Internal.
Module M12 – Record Keeping, Archival & Audit Trail:
- Build **Archive Search** at `/archive` with: Left filter rail, top search bar, results table, optional hierarchy breadcrumb preview. Primary actions: Open Item, Copy Reference, View Source Record.
- Build **Archive Item Detail** at `/archive/:itemId` with: Metadata summary + hierarchy breadcrumb + audit timeline + related links. Primary actions: Open Related Record, Download Placeholder, View Audit Trail.

## Additional notes
- Document pack should visualize missing vs ready documents at a glance.
- Archive item detail should deep-link back to the related live entity screen where available.

## Acceptance criteria
- Shipment screen deep-links into document pack.
- Archive search can find records by customer/reference and open audit trail.

## Update the docs before finishing
- `docs/implementation-log.md` with what was built, any shortcuts taken and open questions.
- `docs/route-map.md` if any route ownership or deep-link behavior changed.
- `docs/mock-data-schema.md` if any entity shape changed.
- `docs/component-registry.md` with any newly introduced shared component.
- `docs/demo-scenarios.md` if this stage unlocks or changes a walkthrough.