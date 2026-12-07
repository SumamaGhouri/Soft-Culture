import { z } from "zod";
import { db } from "./db";
import { priceProduct, couponDiscount, deliveryQuote, PricingError, type PricedLine, type ProductRow } from "./pricing-core";

export * from "./pricing-core";

export const CartLineInput = z.object({
  productId: z.string().min(1),
  qty: z.number().int().min(1).max(50),
  optionIds: z.array(z.string()).max(40).default([]),
});
export type CartLineInput = z.infer<typeof CartLineInput>;

/** Loads the product from the database and prices the line. */
export async function priceLine(input: CartLineInput): Promise<PricedLine> {
  const p = await db.product.findUnique({
    where: { id: input.productId },
    include: { groups: { orderBy: { sortOrder: "asc" }, include: { group: { include: { options: true } } } } },
  });
  if (!p) throw new PricingError("An item in your cart is no longer on the menu");
  const row: ProductRow = {
    id: p.id, name: p.name, basePrice: p.basePrice, available: p.available, categoryId: p.categoryId,
    groups: p.groups.map(({ group }) => ({
      id: group.id, name: group.name, required: group.required, minSelect: group.minSelect, maxSelect: group.maxSelect, active: group.active,
      options: group.options.map((o) => ({ id: o.id, name: o.name, extraPrice: o.extraPrice, active: o.active })),
    })),
  };
  return priceProduct(row, [...new Set(input.optionIds)], input.qty);
}

export async function applyCoupon(code: string | undefined, lines: PricedLine[]) {
  if (!code?.trim()) return { discount: 0 as number, code: undefined as string | undefined };
  const c = await db.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  return couponDiscount(c, lines);
}

export async function deliveryFor(zoneId: string | undefined, subtotal: number) {
  if (!zoneId) throw new PricingError("Choose a delivery area");
  const zone = await db.deliveryZone.findUnique({ where: { id: zoneId } });
  return { ...deliveryQuote(zone, subtotal), zoneId };
}
