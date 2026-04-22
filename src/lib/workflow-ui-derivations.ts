import type { Customer, QuoteLineItem, SalesOrder, Shipment } from "../types/domain";

export interface VendorPOLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface VendorPORow {
  id: string;
  poNo: string;
  orderId: string;
  orderNo: string;
  customerName: string;
  supplierName: string;
  packingType: "Bagged" | "Drum" | "Bulk";
  quantity: number;
  currency: "USD" | "INR" | "EUR";
  pol: string;
  pod: string;
  destination: string;
  orderPlacedDate: string;
  loadingPlant: string;
  tentativeLoadingDate: string;
  containerCount20Dc: number;
  ffwAgent: string;
  attachmentName: string;
  status: "Draft" | "Issued" | "Partially Received" | "Closed";
  updatedAt: string;
  lineItems: VendorPOLineItem[];
}

export interface VendorPaymentRow {
  id: string;
  paymentRef: string;
  vendorPoId: string;
  poNo: string;
  orderId: string;
  orderNo: string;
  supplierName: string;
  mode: "TT/SWIFT" | "LC" | "Advance";
  amount: number;
  currency: "USD" | "INR" | "EUR";
  status: "Draft" | "Pending Approval" | "Posted" | "Reconciled";
  paymentDate: string;
  confirmedDate: string;
  swiftRef: string;
  proofFile: string;
  lcNumber?: string;
  lcIssueDate?: string;
  lcExpiryDate?: string;
  lcSwiftRef?: string;
  remarks: string;
  updatedAt: string;
}

export interface CommercialInvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface CommercialInvoiceRow {
  id: string;
  invoiceNo: string;
  orderId: string;
  orderNo: string;
  shipmentId?: string;
  shipmentNo?: string;
  customerName: string;
  currency: "USD" | "INR" | "EUR";
  issueDate: string;
  dueDate: string;
  incoterm: "FOB" | "CIF" | "CFR" | "EXW";
  pol: string;
  pod: string;
  finalDestination: string;
  status: "Draft" | "Approved" | "Sent";
  lineItems: CommercialInvoiceLineItem[];
  totalAmount: number;
}

function numericSuffix(source: string) {
  const normalized = source.replace(/[^0-9]/g, "");
  const numeric = Number(normalized);
  if (Number.isNaN(numeric)) {
    return 0;
  }
  return numeric;
}

function byRecentDate<TItem extends { updatedAt: string }>(a: TItem, b: TItem) {
  if (a.updatedAt === b.updatedAt) {
    return 0;
  }
  return a.updatedAt < b.updatedAt ? 1 : -1;
}

function toVendorLineItem(item: QuoteLineItem): VendorPOLineItem {
  return {
    id: `vpo-li-${item.id}`,
    description: `${item.productName} (${item.uom})`,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    amount: item.amount,
  };
}

function toCommercialInvoiceLineItem(item: QuoteLineItem): CommercialInvoiceLineItem {
  return {
    id: `ci-li-${item.id}`,
    description: item.description || item.productName,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    amount: item.amount,
  };
}

function customerNameMap(customers: Customer[]) {
  return customers.reduce<Record<string, string>>((acc, customer) => {
    acc[customer.id] = customer.displayName;
    return acc;
  }, {});
}

function latestShipmentByOrderMap(shipments: Shipment[]) {
  return shipments.reduce<Record<string, Shipment>>((acc, shipment) => {
    const current = acc[shipment.orderId];
    if (!current || shipment.updatedAt > current.updatedAt) {
      acc[shipment.orderId] = shipment;
    }
    return acc;
  }, {});
}

export function deriveVendorPOs(orders: SalesOrder[], customers: Customer[]): VendorPORow[] {
  const suppliers = [
    "BlueRock Minerals LLC",
    "Helios Bulk Commodities",
    "Northstar Resource Partners",
    "Marina Trade Metals",
    "Zenith Industrial Inputs",
  ];
  const loadingPlants = [
    "Bandirma Mineral Plant",
    "Izmir Bulk Processing Unit",
    "Kocaeli Industrial Yard",
    "Mersin Coastal Depot",
    "Ankara Consolidation Hub",
  ];
  const pols = ["Mundra", "Nhava Sheva", "Kandla", "Chennai"];
  const pods = ["Jebel Ali", "Rotterdam", "Singapore", "Antwerp"];
  const ffwAgents = ["Global Freight Connect", "Harborline Logistics", "BlueWave Forwarders", "Summit Cargo Desk"];
  const packing: VendorPORow["packingType"][] = ["Bagged", "Drum", "Bulk"];
  const statuses: VendorPORow["status"][] = ["Draft", "Issued", "Partially Received", "Closed"];
  const customerById = customerNameMap(customers);

  return [...orders]
    .sort(byRecentDate)
    .map((order, index) => {
      const suffix = String(numericSuffix(order.orderNo) || index + 1).padStart(3, "0");
      const lineItems = order.lineItems.map(toVendorLineItem);
      const quantity = lineItems.reduce((sum, lineItem) => sum + lineItem.quantity, 0);
      const destination = order.kycProfile?.siteAddress || customerById[order.customerId] || "Destination Pending";
      const orderPlacedDate = order.updatedAt.slice(0, 10);
      const tentativeLoading = new Date(`${orderPlacedDate}T00:00:00`);
      tentativeLoading.setDate(tentativeLoading.getDate() + 9 + (index % 4));
      return {
        id: `vpo-${order.id}`,
        poNo: `VPO-2026-${suffix}`,
        orderId: order.id,
        orderNo: order.orderNo,
        customerName: destination,
        supplierName: suppliers[index % suppliers.length],
        packingType: packing[index % packing.length],
        quantity,
        currency: order.currency,
        pol: pols[index % pols.length],
        pod: pods[index % pods.length],
        destination,
        orderPlacedDate,
        loadingPlant: loadingPlants[index % loadingPlants.length],
        tentativeLoadingDate: tentativeLoading.toISOString().slice(0, 10),
        containerCount20Dc: Math.max(1, Math.ceil(quantity / 240)),
        ffwAgent: ffwAgents[index % ffwAgents.length],
        attachmentName: `vendor-po-${suffix}.pdf`,
        status: statuses[index % statuses.length],
        updatedAt: order.updatedAt,
        lineItems,
      };
    });
}

export function deriveVendorPayments(vendorPOs: VendorPORow[]): VendorPaymentRow[] {
  const modes: VendorPaymentRow["mode"][] = ["TT/SWIFT", "LC", "Advance"];
  const statuses: VendorPaymentRow["status"][] = ["Draft", "Pending Approval", "Posted", "Reconciled"];
  return vendorPOs.map((vendorPO, index) => {
    const suffix = String(numericSuffix(vendorPO.poNo) || index + 1).padStart(3, "0");
    const poValue = vendorPO.lineItems.reduce((sum, lineItem) => sum + lineItem.amount, 0);
    const amount = Math.round(poValue * (0.6 + (index % 3) * 0.15));
    const paymentDateObj = new Date(`${vendorPO.orderPlacedDate}T00:00:00`);
    paymentDateObj.setDate(paymentDateObj.getDate() + 3 + (index % 5));
    const confirmedDateObj = new Date(paymentDateObj);
    confirmedDateObj.setDate(confirmedDateObj.getDate() + 1);
    const paymentDate = paymentDateObj.toISOString().slice(0, 10);
    const confirmedDate = confirmedDateObj.toISOString().slice(0, 10);
    const lcMode = modes[index % modes.length] === "LC";
    const lcExpiryDateObj = new Date(`${paymentDate}T00:00:00`);
    lcExpiryDateObj.setDate(lcExpiryDateObj.getDate() + 45);
    return {
      id: `vpay-${vendorPO.id}`,
      paymentRef: `VPAY-2026-${suffix}`,
      vendorPoId: vendorPO.id,
      poNo: vendorPO.poNo,
      orderId: vendorPO.orderId,
      orderNo: vendorPO.orderNo,
      supplierName: vendorPO.supplierName,
      mode: modes[index % modes.length],
      amount,
      currency: vendorPO.currency,
      status: statuses[index % statuses.length],
      paymentDate,
      confirmedDate,
      swiftRef: `SWF${suffix}${String(index + 17).padStart(2, "0")}`,
      proofFile: `vendor-payment-${suffix}.pdf`,
      lcNumber: lcMode ? `LC/2026/VP-${suffix}` : undefined,
      lcIssueDate: lcMode ? paymentDate : undefined,
      lcExpiryDate: lcMode ? lcExpiryDateObj.toISOString().slice(0, 10) : undefined,
      lcSwiftRef: lcMode ? `MT700-VP-${suffix}` : undefined,
      remarks: lcMode ? "LC advice shared with supplier bank." : "Remittance advice shared with supplier.",
      updatedAt: vendorPO.updatedAt,
    };
  });
}

export function deriveCommercialInvoices(
  orders: SalesOrder[],
  shipments: Shipment[],
  customers: Customer[],
): CommercialInvoiceRow[] {
  const incoterms: CommercialInvoiceRow["incoterm"][] = ["FOB", "CIF", "CFR", "EXW"];
  const pols = ["Mundra", "Nhava Sheva", "Kandla", "Chennai"];
  const pods = ["Jebel Ali", "Rotterdam", "Singapore", "Antwerp"];
  const statuses: CommercialInvoiceRow["status"][] = ["Draft", "Approved", "Sent"];
  const customerById = customerNameMap(customers);
  const shipmentByOrderId = latestShipmentByOrderMap(shipments);

  return [...orders]
    .sort(byRecentDate)
    .map((order, index) => {
      const suffix = String(numericSuffix(order.orderNo) || index + 1).padStart(3, "0");
      const lineItems = order.lineItems.map(toCommercialInvoiceLineItem);
      const shipment = shipmentByOrderId[order.id];
      const totalAmount = lineItems.reduce((sum, lineItem) => sum + lineItem.amount, 0) + order.taxAmount;
      const issueDate = order.updatedAt.slice(0, 10);
      const dueDate = new Date(`${issueDate}T00:00:00`);
      dueDate.setDate(dueDate.getDate() + 21);

      return {
        id: `cinv-${order.id}`,
        invoiceNo: `CI-2026-${suffix}`,
        orderId: order.id,
        orderNo: order.orderNo,
        shipmentId: shipment?.id,
        shipmentNo: shipment?.shipmentNo,
        customerName: customerById[order.customerId] ?? "Unknown Customer",
        currency: order.currency,
        issueDate,
        dueDate: dueDate.toISOString().slice(0, 10),
        incoterm: incoterms[index % incoterms.length],
        pol: pols[index % pols.length],
        pod: pods[index % pods.length],
        finalDestination: customerById[order.customerId] ?? "Destination Pending",
        status: statuses[index % statuses.length],
        lineItems,
        totalAmount,
      };
    });
}
