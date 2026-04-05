# ERP UI Component Registry

| Component | Responsibility |
| --- | --- |
| AppShell | Responsive sidebar, top bar, role switcher, command search trigger and demo environment badge. |
| PageHeader | Standard title/subtitle strip with chips and action slots. |
| KpiCard | Metric card with label, value and trend delta styles. |
| FilterBar | Shared search + select filter bar for list/work queue pages. |
| DataTable | Reusable table shell with custom cell renderers and integrated empty state. |
| StatusBadge | Centralized visual mapping for cross-module status values. |
| ActivityTimeline | Vertical event list for recent record activity and workflow changes. |
| CommandSearch | Global route search modal (`Ctrl+K`) filtered by active role visibility. |
| EmptyState | Unified blank/error/placeholder state pattern with optional CTA. |
| PricePreviewWidget | Deterministic resolver sandbox for product + scope + currency pricing preview. |
| SummaryPanel | Compact key-value summary cards used in CRM detail tabs. |
| RightRail | Persistent side panel for related records, quick actions and follow-up context. |
| SlidePanel | Reusable right-side overlay panel for lightweight create/edit workflows. |
| ApprovalRail | Vertical approval progression rail used in quote approval tabs. |
| FormSection | Planned reusable card wrapper for grouped forms in builders/workspaces. |
| LineItemTable | Editable quote line-item grid with product selection, quantity, pricing and amount totals. |
| DocumentCard | Metadata card for shipment documents with version, approval/distribution status and recipients. |
| MilestoneTracker | Reusable lifecycle chip tracker used for PI status progression (and extensible to LC/shipment milestones). |
| MockToastPattern | Planned toast conventions for simulated backend actions. |

## Stage 00 implementation note
- Components delivered as foundational shadcn-inspired primitives; advanced variants (column controls, sortable headers, steppers, and document cards) are intentionally deferred to later module stages.

## Stage 01 implementation note
- CRM screens now actively use `SummaryPanel`, `RightRail`, and `SlidePanel` patterns with shared Tailwind styling contracts.

## Stage 02 implementation note
- Product and pricing modules now use `PricePreviewWidget` and shared table/filter/panel primitives for editable catalog and pricing workflows.

## Stage 03 implementation note
- Quote workflows now use `LineItemTable` and `ApprovalRail` as reusable building blocks for document builders and approval-driven detail pages.

## Stage 04 implementation note
- PI workflows now use `MilestoneTracker` for status/lifecycle visibility across list rows and detail headers.

## Stage 05 implementation note
- Payment workflows reused existing shared primitives (`KpiCard`, `FilterBar`, `DataTable`, `SlidePanel`, `SummaryPanel`, `RightRail`, `ActivityTimeline`) with no new shared component introduced in this stage.

## Stage 06 implementation note
- LC and acknowledgement workflows reused existing shared primitives (`MilestoneTracker`, `ApprovalRail`, `SummaryPanel`, `ActivityTimeline`, `RightRail`, `SlidePanel`, `FilterBar`, `DataTable`) with no new shared component introduced in this stage.

## Stage 07 implementation note
- Sales order and approval-inbox workflows reused `ApprovalRail`, `LineItemTable`, `SummaryPanel`, `ActivityTimeline`, `RightRail`, `FilterBar` and `DataTable` with no new shared component introduced in this stage.

## Stage 08 implementation note
- Fulfilment queue and workspace workflows reused `PageHeader`, `KpiCard`, `FilterBar`, `DataTable`, `StatusBadge`, `SummaryPanel`, `ActivityTimeline`, `RightRail` and `EmptyState` with no new shared component introduced in this stage.

## Stage 09 implementation note
- Shipment list/builder/detail workflows reused `PageHeader`, `KpiCard`, `FilterBar`, `DataTable`, `SlidePanel`, `StatusBadge`, `SummaryPanel`, `RightRail`, `ActivityTimeline` and `EmptyState` with no new shared component introduced in this stage.

## Stage 10 implementation note
- Documents and archive workflows introduced `DocumentCard` and reused `PageHeader`, `KpiCard`, `FilterBar`, `DataTable`, `StatusBadge`, `SummaryPanel`, `RightRail`, `ActivityTimeline` and `EmptyState` for queue, pack and audit screens.

## Stage 11 implementation note
- Dashboards/reports workflows updated `KpiCard` with optional click-through behavior and reused `PageHeader`, `FilterBar`, `StatusBadge`, `DataTable`, `SummaryPanel`, `SlidePanel`, `ActivityTimeline` and `EmptyState` with no new shared component introduced in this stage.

## Stage 12 implementation note
- Administration workflows reused `PageHeader`, `FilterBar`, `DataTable`, `SummaryPanel`, `SlidePanel`, `StatusBadge` and `EmptyState` with no new shared component introduced in this stage.
