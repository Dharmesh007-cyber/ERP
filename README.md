# ERP UI Demo (Stage 12)

Frontend-only ERP prototype scaffold built with React + TypeScript + Vite + Tailwind.

## Run

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Run with Docker

Build image:

```bash
docker build -t raremines-ui /data/raremines
```

Run container:

```bash
docker run --rm -p 8080:80 --name raremines-ui raremines-ui
```

Or with Compose:

```bash
cd /data/raremines
docker compose up -d --build
```

Stop Compose:

```bash
docker compose down
```

Open:

```text
http://localhost:8080
```

## Scope delivered

- Role-aware app shell with grouped sidebar and top bar role switcher.
- Global command route search (`Ctrl+K`).
- Canonical route registration for all routes in `docs/route-map.md`.
- Working `/dashboard` and `/approvals` pages.
- Working reports pages:
  - `/reports`
  - `/reports/customer-history`
- Working administration page:
  - `/admin`
- Working CRM pages:
  - `/crm/customers`
  - `/crm/customers/:customerId`
  - `/crm/leads`
  - `/crm/leads/:leadId`
- Working product/pricing pages:
  - `/products/catalog`
  - `/products/pricing`
- Working quote pages:
  - `/quotes`
  - `/quotes/new`
  - `/quotes/:quoteId`
- Working proforma invoice pages:
  - `/proforma-invoices`
  - `/proforma-invoices/new`
  - `/proforma-invoices/:piId`
- Working payment pages:
  - `/payments`
  - `/payments/:paymentId`
- Working LC pages:
  - `/lc`
  - `/lc/:lcId`
- Working acknowledgement pages:
  - `/acknowledgements`
  - `/acknowledgements/:ackId`
- Working sales order pages:
  - `/orders`
  - `/orders/new`
  - `/orders/:orderId`
- Working fulfilment pages:
  - `/fulfilment`
  - `/fulfilment/:orderId`
- Working shipment pages:
  - `/shipments`
  - `/shipments/new`
  - `/shipments/:shipmentId`
- Working post-shipment documents pages:
  - `/documents`
  - `/documents/:shipmentId`
- Working archive pages:
  - `/archive`
  - `/archive/:itemId`
- All canonical routes in `docs/route-map.md` are now implemented.
- Shared primitives:
  - `PageHeader`
  - `KpiCard`
  - `FilterBar`
  - `StatusBadge`
  - `DataTable`
  - `EmptyState`
  - `ActivityTimeline`
  - `CommandSearch`
  - `SummaryPanel`
  - `RightRail`
  - `SlidePanel`
  - `PricePreviewWidget`
  - `LineItemTable`
  - `ApprovalRail`
  - `MilestoneTracker`
  - `DocumentCard`

See `docs/implementation-log.md` for stage details and next assumptions.
