import type { Payment, ProformaInvoice } from "../types/domain";

export function getPITotal(pi: ProformaInvoice) {
  const lines = pi.lineItems.reduce((sum, item) => sum + item.amount, 0);
  const charges = pi.charges.freight + pi.charges.insurance + pi.charges.taxes + pi.charges.other;
  return lines + charges;
}

export function getPIPaidAmount(piId: string, payments: Payment[]) {
  return payments
    .filter((payment) => payment.piId === piId)
    .reduce((sum, payment) => sum + payment.amount, 0);
}

export function getPIOutstanding(pi: ProformaInvoice, payments: Payment[]) {
  const total = getPITotal(pi);
  const paid = getPIPaidAmount(pi.id, payments);
  return Math.max(total - paid, 0);
}
