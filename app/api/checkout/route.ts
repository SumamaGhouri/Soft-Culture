import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { isOpen } from "@/lib/hours";
import { getSettings } from "@/lib/settings";
import { CartLineInput, PricingError } from "@/lib/pricing";
import { buildQuote } from "@/lib/quote";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const Body = z.object({
  idempotencyKey: z.string().min(8).max(80),
  type: z.enum(["DELIVERY", "PICKUP", "TAKEAWAY", "DINE_IN"]),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[0-9+\-\s]{10,16}$/),
  address: z.string().trim().max(300).optional(),
  note: z.string().trim().max(300).optional(),
  zoneId: z.string().optional(),
  couponCode: z.string().max(30).optional(),
  paymentMethodId: z.string(),
  txnRef: z.string().trim().max(60).optional(),
  senderNumber: z.string().trim().max(20).optional(),
  items: z.array(CartLineInput).min(1).max(40),
});

export async function POST(req: Request) {
  if (!rateLimit(`checkout:${clientIp(req)}`, 8, 60_000)) return NextResponse.json({ error: "Too many attempts. Please wait a minute." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check your details" }, { status: 400 });
  const b = parsed.data;

  // Duplicate-request protection: the same key returns the original order instead of creating another.
  const dup = await db.order.findUnique({ where: { idempotencyKey: b.idempotencyKey } });
  if (dup) return NextResponse.json({ orderId: dup.id, number: dup.number, total: dup.total, duplicate: true });

  const { hours } = await getSettings();
  if (!isOpen(hours)) return NextResponse.json({ error: `We take orders ${hours.open} to ${hours.close} (Pakistan time).` }, { status: 409 });

  try {
    const q = await buildQuote(b, { softCoupon: false });
    const m = q.method!;
    // Card methods only work once a gateway is connected. There is no fake card success path.
    if (m.isCard && !m.encryptedConfig) throw new PricingError("Card payments are not available yet");
    if (m.type === "CASH_ON_DELIVERY" && b.type !== "DELIVERY") throw new PricingError("Cash on delivery is for delivery orders");
    if (m.type === "CASH_AT_PICKUP" && b.type === "DELIVERY") throw new PricingError("Cash at pickup is for pickup orders");
    if (m.requiresProof && !b.txnRef) throw new PricingError("Enter your transaction ID");
    if (b.type === "DELIVERY" && !b.address) throw new PricingError("Delivery address required");
    const t = q.totals;

    const order = await db.$transaction(async (tx) => {
      const customer = await tx.customer.upsert({ where: { phone: b.phone.replace(/\s|-/g, "") }, update: { name: b.name }, create: { name: b.name, phone: b.phone.replace(/\s|-/g, "") } });
      const o = await tx.order.create({
        data: {
          type: b.type, customerId: customer.id, customerName: b.name, phone: b.phone.replace(/\s|-/g, ""), address: b.address, note: b.note, zoneId: q.zoneId,
          subtotal: t.subtotal, discount: t.discount, deliveryFee: t.deliveryFee, paymentFee: t.paymentFee, tax: t.tax, total: t.total,
          couponCode: q.couponCode, idempotencyKey: b.idempotencyKey,
          items: { create: q.lines.map((l) => ({ productId: l.productId, name: l.name, unitPrice: l.unitPrice, qty: l.qty, lineTotal: l.lineTotal, options: { create: l.options } })) },
        },
      });
      await tx.payment.create({
        data: {
          orderId: o.id, methodId: m.id, amount: t.total, txnRef: b.txnRef, senderNumber: b.senderNumber,
          // Never auto-PAID: manual methods wait for staff to verify; cash is confirmed when collected.
          status: m.requiresProof ? "AWAITING_VERIFICATION" : "PENDING",
        },
      });
      if (q.couponCode) {
        // Re-check the usage limit inside the transaction so two orders cannot both use the last redemption.
        const c = await tx.coupon.findUnique({ where: { code: q.couponCode } });
        if (!c || (c.usageLimit !== null && c.usedCount >= c.usageLimit)) throw new PricingError("Coupon limit reached");
        await tx.coupon.update({ where: { code: q.couponCode }, data: { usedCount: { increment: 1 } } });
      }
      return o;
    });
    return NextResponse.json({ orderId: order.id, number: order.number, total: order.total });
  } catch (e: any) {
    if (e instanceof PricingError) return NextResponse.json({ error: e.message }, { status: 400 });
    if (e?.code === "P2002") {
      const again = await db.order.findUnique({ where: { idempotencyKey: b.idempotencyKey } });
      if (again) return NextResponse.json({ orderId: again.id, number: again.number, total: again.total, duplicate: true });
      return NextResponse.json({ error: "That transaction ID was already used" }, { status: 409 });
    }
    console.error(e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
