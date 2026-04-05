import type { Payment, SalesOrder } from "../types/domain";

export function salesOrderSubtotal(order: Pick<SalesOrder, "lineItems">) {
  return order.lineItems.reduce((sum, item) => sum + item.amount, 0);
}

export function salesOrderReleaseBlockers(order: SalesOrder, payment?: Payment) {
  if (order.status === "Released to Operations") {
    return [];
  }

  const blockers: string[] = [];

  const approvalComplete = order.approvalTrail.every((step) => step.status === "Approved");
  if (!approvalComplete || order.status !== "Approved") {
    blockers.push("Approval matrix is incomplete.");
  }
  if (order.complianceStatus !== "Cleared") {
    blockers.push("Compliance status is not cleared.");
  }
  if (order.riskFlags.length) {
    blockers.push("Unresolved risk flags are present.");
  }
  if (payment?.approvalRequired) {
    blockers.push("Linked payment still requires partial-payment approval.");
  }
  if (payment && (payment.reconciliationStatus === "Pending Approval" || payment.reconciliationStatus === "Exception")) {
    blockers.push("Linked payment reconciliation is unresolved.");
  }

  return blockers;
}
