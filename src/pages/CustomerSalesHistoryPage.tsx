import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ActivityTimeline } from "../components/shared/ActivityTimeline";
import { DataTable, type DataColumn } from "../components/shared/DataTable";
import { EmptyState } from "../components/shared/EmptyState";
import { PageHeader } from "../components/shared/PageHeader";
import { StatusBadge } from "../components/shared/StatusBadge";
import { SummaryPanel } from "../components/shared/SummaryPanel";
import { useDocumentArchiveStore } from "../store/document-archive-store";
import { useCrmStore } from "../store/crm-store";
import { usePaymentStore } from "../store/payment-store";
import { useProformaInvoiceStore } from "../store/proforma-invoice-store";
import { useQuoteStore } from "../store/quote-store";
import { useSalesOrderStore } from "../store/order-store";
import { useShipmentStore } from "../store/shipment-store";
import type { TimelineEvent } from "../types/domain";

interface HistoryTransaction {
  id: string;
  date: string;
  type: string;
  reference: string;
  value: string;
  status: string;
  route: string;
  actorId?: string;
}

function monthKey(dateValue: string) {
  return dateValue.slice(0, 7);
}

function monthSeries(months: string[], values: Record<string, number>) {
  return months.map((month) => values[month] ?? 0);
}

function SimpleTrend({ title, labels, values }: { title: string; labels: string[]; values: number[] }) {
  const max = Math.max(...values, 1);
  return (
    <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">{title}</h3>
      <div className="mt-4 flex items-end gap-3">
        {values.map((value, index) => (
          <div key={`${labels[index]}-${value}`} className="flex flex-1 flex-col items-center gap-1">
            <div className="text-[10px] text-slate-500">{Math.round(value).toLocaleString()}</div>
            <div className="flex h-24 w-full items-end rounded bg-slate-100 p-1">
              <div className="w-full rounded bg-slate-800" style={{ height: `${Math.max(8, (value / max) * 100)}%` }} />
            </div>
            <div className="text-[10px] text-slate-500">{labels[index].slice(5)}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function CustomerSalesHistoryPage() {
  const navigate = useNavigate();

  const customers = useCrmStore((state) => state.customers);
  const users = useCrmStore((state) => state.users);
  const { quotes } = useQuoteStore((state) => ({ quotes: state.quotes }));
  const { proformaInvoices } = useProformaInvoiceStore((state) => ({ proformaInvoices: state.proformaInvoices }));
  const { payments } = usePaymentStore((state) => ({ payments: state.payments }));
  const { salesOrders } = useSalesOrderStore((state) => ({ salesOrders: state.salesOrders }));
  const { shipments } = useShipmentStore((state) => ({ shipments: state.shipments }));
  const { shipmentDocuments } = useDocumentArchiveStore((state) => ({ shipmentDocuments: state.shipmentDocuments }));

  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [dateRange, setDateRange] = useState("180");
  const [message, setMessage] = useState("");

  const selectedCustomer = customers.find((customer) => customer.id === customerId);
  const selectedCustomerId = selectedCustomer?.id ?? "";

  const piById = useMemo(
    () => proformaInvoices.reduce<Record<string, (typeof proformaInvoices)[number]>>((acc, pi) => ({ ...acc, [pi.id]: pi }), {}),
    [proformaInvoices],
  );
  const shipmentsByOrder = useMemo(
    () =>
      shipments.reduce<Record<string, (typeof shipments)[number][]>>((acc, shipment) => {
        acc[shipment.orderId] = [...(acc[shipment.orderId] ?? []), shipment];
        return acc;
      }, {}),
    [shipments],
  );
  const docsByShipment = useMemo(
    () =>
      shipmentDocuments.reduce<Record<string, (typeof shipmentDocuments)[number][]>>((acc, document) => {
        acc[document.shipmentId] = [...(acc[document.shipmentId] ?? []), document];
        return acc;
      }, {}),
    [shipmentDocuments],
  );

  const customerQuotes = quotes.filter((quote) => quote.customerId === selectedCustomerId);
  const customerPIs = proformaInvoices.filter((pi) => pi.customerId === selectedCustomerId);
  const customerOrders = salesOrders.filter((order) => order.customerId === selectedCustomerId);
  const customerPayments = payments.filter((payment) => {
    const pi = piById[payment.piId];
    return pi?.customerId === selectedCustomerId;
  });
  const customerShipments = customerOrders.flatMap((order) => shipmentsByOrder[order.id] ?? []);

  const transactions = useMemo<HistoryTransaction[]>(() => {
    const list: HistoryTransaction[] = [];

    customerQuotes.forEach((quote) => {
      list.push({
        id: `tx-q-${quote.id}`,
        date: quote.updatedAt,
        type: "Quote",
        reference: quote.quoteNo,
        value: `${quote.currency} ${quote.totals.grandTotal.toLocaleString()}`,
        status: quote.status,
        route: `/quotes/${quote.id}`,
        actorId: quote.createdBy,
      });
    });

    customerPIs.forEach((pi) => {
      const piValue = pi.lineItems.reduce((sum, line) => sum + line.amount, 0) + pi.charges.freight + pi.charges.insurance + pi.charges.taxes + pi.charges.other;
      list.push({
        id: `tx-pi-${pi.id}`,
        date: pi.updatedAt,
        type: "Proforma Invoice",
        reference: pi.piNo,
        value: `${pi.currency} ${piValue.toLocaleString()}`,
        status: pi.status,
        route: `/proforma-invoices/${pi.id}`,
        actorId: pi.createdBy,
      });
    });

    customerPayments.forEach((payment) => {
      list.push({
        id: `tx-pay-${payment.id}`,
        date: payment.updatedAt,
        type: "Payment",
        reference: payment.paymentRef,
        value: `${payment.currency} ${payment.amount.toLocaleString()}`,
        status: payment.reconciliationStatus,
        route: `/payments/${payment.id}`,
        actorId: payment.createdBy,
      });
    });

    customerOrders.forEach((order) => {
      list.push({
        id: `tx-so-${order.id}`,
        date: order.updatedAt,
        type: "Order",
        reference: order.orderNo,
        value: `${order.currency} ${order.amount.toLocaleString()}`,
        status: order.status,
        route: `/orders/${order.id}`,
        actorId: order.createdBy,
      });
    });

    customerShipments.forEach((shipment) => {
      list.push({
        id: `tx-shp-${shipment.id}`,
        date: shipment.updatedAt,
        type: "Shipment",
        reference: shipment.shipmentNo,
        value: `${shipment.mode} / Qty ${shipment.shipmentQty}`,
        status: shipment.status,
        route: `/shipments/${shipment.id}`,
        actorId: shipment.createdBy,
      });

      (docsByShipment[shipment.id] ?? []).forEach((document) => {
        list.push({
          id: `tx-doc-${document.id}`,
          date: document.uploadedAt,
          type: "Shipment Document",
          reference: `${document.docType} v${document.version}`,
          value: document.fileName,
          status: document.approvalStatus,
          route: `/documents/${shipment.id}`,
          actorId: document.uploadedBy,
        });
      });
    });

    return list.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [customerOrders, customerPIs, customerPayments, customerQuotes, customerShipments, docsByShipment]);

  const rangeDays = Number(dateRange);
  const earliest = new Date();
  earliest.setDate(earliest.getDate() - rangeDays);
  const filteredTransactions = transactions.filter((transaction) => {
    const txDate = new Date(transaction.date.replace(" ", "T"));
    return txDate >= earliest;
  });

  const months = useMemo(() => {
    const arr: string[] = [];
    const cursor = new Date();
    for (let index = 5; index >= 0; index -= 1) {
      const month = new Date(cursor.getFullYear(), cursor.getMonth() - index, 1);
      arr.push(month.toISOString().slice(0, 7));
    }
    return arr;
  }, []);

  const quoteTrend = useMemo(() => {
    const totals: Record<string, number> = {};
    customerQuotes.forEach((quote) => {
      const key = monthKey(quote.updatedAt);
      totals[key] = (totals[key] ?? 0) + quote.totals.grandTotal;
    });
    return monthSeries(months, totals);
  }, [customerQuotes, months]);

  const orderTrend = useMemo(() => {
    const totals: Record<string, number> = {};
    customerOrders.forEach((order) => {
      const key = monthKey(order.updatedAt);
      totals[key] = (totals[key] ?? 0) + order.amount;
    });
    return monthSeries(months, totals);
  }, [customerOrders, months]);

  const paymentTrend = useMemo(() => {
    const totals: Record<string, number> = {};
    customerPayments.forEach((payment) => {
      const key = monthKey(payment.updatedAt);
      totals[key] = (totals[key] ?? 0) + payment.amount;
    });
    return monthSeries(months, totals);
  }, [customerPayments, months]);

  const timelineEvents = useMemo<TimelineEvent[]>(
    () =>
      filteredTransactions.slice(0, 12).map((transaction) => ({
        id: `tl-${transaction.id}`,
        title: `${transaction.type} - ${transaction.reference}`,
        description: `${transaction.value} (${transaction.status})`,
        timestamp: transaction.date,
        actor: users.find((user) => user.id === transaction.actorId)?.name ?? "System",
        route: transaction.route,
        visibleTo: ["sales_manager", "sales_head", "finance_team", "admin", "logistics_team", "operations_team"],
      })),
    [filteredTransactions, users],
  );

  const transactionColumns: DataColumn<HistoryTransaction>[] = [
    { key: "date", header: "Date", render: (tx) => tx.date },
    { key: "type", header: "Document Type", render: (tx) => tx.type },
    {
      key: "reference",
      header: "Reference",
      render: (tx) => (
        <button className="font-medium text-indigo-700 hover:underline" onClick={() => navigate(tx.route)}>
          {tx.reference}
        </button>
      ),
    },
    { key: "value", header: "Value", render: (tx) => tx.value },
    { key: "status", header: "Status", render: (tx) => <StatusBadge status={tx.status} /> },
  ];

  const relatedQuoteColumns: DataColumn<(typeof customerQuotes)[number]>[] = [
    {
      key: "quoteNo",
      header: "Quote",
      render: (quote) => (
        <button className="font-medium text-indigo-700 hover:underline" onClick={() => navigate(`/quotes/${quote.id}`)}>
          {quote.quoteNo}
        </button>
      ),
    },
    { key: "value", header: "Value", render: (quote) => `${quote.currency} ${quote.totals.grandTotal.toLocaleString()}` },
    { key: "status", header: "Status", render: (quote) => <StatusBadge status={quote.status} /> },
  ];

  const relatedOrderColumns: DataColumn<(typeof customerOrders)[number]>[] = [
    {
      key: "orderNo",
      header: "Order",
      render: (order) => (
        <button className="font-medium text-indigo-700 hover:underline" onClick={() => navigate(`/orders/${order.id}`)}>
          {order.orderNo}
        </button>
      ),
    },
    { key: "value", header: "Value", render: (order) => `${order.currency} ${order.amount.toLocaleString()}` },
    { key: "status", header: "Status", render: (order) => <StatusBadge status={order.status} /> },
  ];

  if (!selectedCustomer) {
    return (
      <EmptyState
        title="No customer context"
        description="Create customer records first to view sales history."
        cta={
          <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white" onClick={() => navigate("/crm/customers")}>
            Open Customers
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customer Sales History"
        subtitle="Account-level trend, transaction timeline and source-record drillbacks."
        primaryAction={
          <button
            className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white"
            onClick={() => setMessage("Customer history export placeholder triggered.")}
          >
            Export Placeholder
          </button>
        }
      />

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
        <div className="grid gap-3 md:grid-cols-3">
          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Customer</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
            >
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.displayName}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Date Range</span>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={dateRange}
              onChange={(event) => setDateRange(event.target.value)}
            >
              <option value="90">Last 90 Days</option>
              <option value="180">Last 180 Days</option>
              <option value="365">Last 365 Days</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Geography</span>
            <input
              readOnly
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
              value={selectedCustomer.country}
            />
          </label>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <section className="grid gap-4 md:grid-cols-3">
            <SimpleTrend title="Quote Trend" labels={months} values={quoteTrend} />
            <SimpleTrend title="Order Trend" labels={months} values={orderTrend} />
            <SimpleTrend title="Collection Trend" labels={months} values={paymentTrend} />
          </section>

          <DataTable columns={transactionColumns} rows={filteredTransactions} rowKey={(tx) => tx.id} />
          <ActivityTimeline events={timelineEvents} />
        </div>

        <div className="space-y-4">
          <SummaryPanel
            title="Customer Snapshot"
            items={[
              { label: "Customer", value: selectedCustomer.displayName },
              { label: "Country", value: selectedCustomer.country },
              { label: "Payment Terms", value: selectedCustomer.paymentTerms },
              { label: "Transactions", value: String(filteredTransactions.length) },
              { label: "Quotes", value: String(customerQuotes.length) },
              { label: "Orders", value: String(customerOrders.length) },
              { label: "Shipments", value: String(customerShipments.length) },
            ]}
          />

          <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Related Quotes</h3>
            <div className="mt-3">
              <DataTable columns={relatedQuoteColumns} rows={customerQuotes.slice(0, 5)} rowKey={(quote) => quote.id} />
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-panel">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Related Orders</h3>
            <div className="mt-3">
              <DataTable columns={relatedOrderColumns} rows={customerOrders.slice(0, 5)} rowKey={(order) => order.id} />
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}



