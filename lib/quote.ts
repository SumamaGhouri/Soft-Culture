import { db } from "./db";
import { CartLineInput, priceLine, applyCoupon, deliveryFor, computeTotals, PricingError, type PricedLine, type Totals } from "./pricing";

export type QuoteInput = {
  type: "DELIVERY" | "PICKUP" | "TAKEAWAY" | "DINE_IN";
  items: CartLineInput[];
  zoneId?: string;
  couponCode?: string;
  paymentMethodId?: string;
};

export type Quote = {
  lines: PricedLine[]; totals: Totals; couponCode?: string; couponError?: string; zoneId?: string; etaMinutes?: number;
  method?: { id: string; type: string; requiresProof: boolean; isCard: boolean; encryptedConfig: string | null; feeFlat: number };
};

/**
 * The ONE place totals are calculated. The cart preview (/api/quote) and the real order (/api/checkout)
 * both call it, so what the customer sees is what the server charges.
 * With softCoupon a bad coupon is reported but does not fail the quote (used while typing a code).
 */
export async function buildQuote(b: QuoteInput, opts: { softCoupon?: boolean } = {}): Promise<Quote> {
  const lines: PricedLine[] = [];
  for (const it of b.items) lines.push(await priceLine(it));
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);

  let deliveryFee = 0, zoneId: string | undefined, etaMinutes: number | undefined;
  if (b.type === "DELIVERY") {
    const d = await deliveryFor(b.zoneId, subtotal);
    deliveryFee = d.fee; zoneId = d.zoneId; etaMinutes = d.etaMinutes;
  }

  let discount = 0, couponCode: string | undefined, couponError: string | undefined;
  try {
    const c = await applyCoupon(b.couponCode, lines);
    discount = c.discount; couponCode = c.code;
  } catch (e) {
    if (opts.softCoupon && e instanceof PricingError) couponError = e.message; else throw e;
  }

  let method: Quote["method"];
  if (b.paymentMethodId) {
    const m = await db.paymentMethod.findUnique({ where: { id: b.paymentMethodId } });
    if (!m || !m.enabled) throw new PricingError("Payment method unavailable");
    method = { id: m.id, type: m.type, requiresProof: m.requiresProof, isCard: m.isCard, encryptedConfig: m.encryptedConfig, feeFlat: m.feeFlat };
  }
  const row = await db.siteSetting.findUnique({ where: { key: "store" } });
  const taxPercent = Number((row?.value as any)?.taxPercent ?? 0) || 0;
  const totals = computeTotals({ subtotal, discount, deliveryFee, paymentFee: method?.feeFlat ?? 0, taxPercent });
  return { lines, totals, couponCode, couponError, zoneId, etaMinutes, method };
}
