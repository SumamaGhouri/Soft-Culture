// Pure pricing rules (no database), so they can be unit tested. All money is whole PKR.
export class PricingError extends Error {}

export type OptionRow = { id: string; name: string; extraPrice: number; active: boolean };
export type GroupRow = { id: string; name: string; required: boolean; minSelect: number; maxSelect: number; active: boolean; options: OptionRow[] };
export type ProductRow = { id: string; name: string; basePrice: number; available: boolean; categoryId: string; groups: GroupRow[] };

export type PricedLine = {
  productId: string; categoryId: string; name: string; unitPrice: number; qty: number; lineTotal: number;
  options: { groupName: string; optionName: string; extraPrice: number }[];
};

/**
 * Prices one cart line from trusted product data. Customer-sent prices are never read.
 * Rejects: unavailable product, inactive option, missing required group, too few/many choices,
 * and any option id that does not belong to this product's groups.
 */
export function priceProduct(product: ProductRow, optionIds: string[], qty: number): PricedLine {
  if (!product.available) throw new PricingError(`${product.name} is not available`);
  if (!Number.isInteger(qty) || qty < 1 || qty > 50) throw new PricingError("Invalid quantity");
  const chosen = new Set(optionIds);
  const options: PricedLine["options"] = [];
  const used = new Set<string>();
  let extras = 0;

  for (const group of product.groups) {
    if (!group.active) continue;
    const picked = group.options.filter((o) => chosen.has(o.id));
    for (const o of picked) {
      if (!o.active) throw new PricingError(`${o.name} is not available`);
      used.add(o.id);
      extras += o.extraPrice;
      options.push({ groupName: group.name, optionName: o.name, extraPrice: o.extraPrice });
    }
    const min = group.required ? Math.max(1, group.minSelect) : group.minSelect;
    if (picked.length < min) throw new PricingError(`Please choose ${group.name} for ${product.name}`);
    if (picked.length > group.maxSelect) throw new PricingError(`Too many choices for ${group.name}`);
  }
  for (const id of chosen) if (!used.has(id)) throw new PricingError("Invalid customization");

  const unitPrice = product.basePrice + extras;
  return { productId: product.id, categoryId: product.categoryId, name: product.name, unitPrice, qty, lineTotal: unitPrice * qty, options };
}

export type CouponRow = {
  code: string; type: "PERCENT" | "FIXED"; value: number; minOrder: number; expiresAt: Date | null;
  usageLimit: number | null; usedCount: number; categoryId: string | null; productId: string | null; active: boolean;
};

/** Discount for a coupon. Category/product coupons only discount the matching lines. */
export function couponDiscount(c: CouponRow | null, lines: PricedLine[], now = new Date()): { discount: number; code?: string } {
  if (!c || !c.active) throw new PricingError("Invalid coupon");
  if (c.expiresAt && c.expiresAt < now) throw new PricingError("Coupon expired");
  if (c.usageLimit !== null && c.usedCount >= c.usageLimit) throw new PricingError("Coupon limit reached");
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  if (subtotal < c.minOrder) throw new PricingError(`Minimum order Rs ${c.minOrder} for this coupon`);
  const eligible = lines
    .filter((l) => (!c.productId || l.productId === c.productId) && (!c.categoryId || l.categoryId === c.categoryId))
    .reduce((s, l) => s + l.lineTotal, 0);
  if (eligible === 0) throw new PricingError("This coupon does not apply to the items in your cart");
  const raw = c.type === "PERCENT" ? Math.floor((eligible * c.value) / 100) : c.value;
  return { discount: Math.min(raw, eligible), code: c.code };
}

export type Totals = { subtotal: number; discount: number; deliveryFee: number; paymentFee: number; tax: number; total: number };

export function computeTotals(p: { subtotal: number; discount: number; deliveryFee: number; paymentFee: number; taxPercent?: number }): Totals {
  const taxable = Math.max(0, p.subtotal - p.discount);
  const tax = Math.round((taxable * (p.taxPercent ?? 0)) / 100);
  return { subtotal: p.subtotal, discount: p.discount, deliveryFee: p.deliveryFee, paymentFee: p.paymentFee, tax, total: taxable + p.deliveryFee + p.paymentFee + tax };
}

export function deliveryQuote(zone: { name: string; fee: number; freeAbove: number | null; minOrder: number; active: boolean; etaMinutes: number } | null, subtotal: number) {
  if (!zone || !zone.active) throw new PricingError("Delivery area unavailable");
  if (subtotal < zone.minOrder) throw new PricingError(`Minimum order for ${zone.name} is Rs ${zone.minOrder}`);
  const free = zone.freeAbove !== null && subtotal >= zone.freeAbove;
  return { fee: free ? 0 : zone.fee, etaMinutes: zone.etaMinutes };
}
