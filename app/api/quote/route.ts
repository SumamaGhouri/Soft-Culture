import { NextResponse } from "next/server";
import { z } from "zod";
import { CartLineInput, PricingError } from "@/lib/pricing";
import { buildQuote } from "@/lib/quote";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const Body = z.object({
  type: z.enum(["DELIVERY", "PICKUP", "TAKEAWAY", "DINE_IN"]),
  items: z.array(CartLineInput).min(1).max(40),
  zoneId: z.string().optional(),
  couponCode: z.string().max(30).optional(),
  paymentMethodId: z.string().optional(),
});

// Trusted totals for the cart/checkout screen. Prices come from the database only.
export async function POST(req: Request) {
  if (!rateLimit(`quote:${clientIp(req)}`, 60, 60_000)) return NextResponse.json({ ok: false, error: "Too many requests" }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ ok: false, error: "Invalid cart" }, { status: 400 });
  try {
    const q = await buildQuote(p.data, { softCoupon: true });
    return NextResponse.json({ ok: true, lines: q.lines, totals: q.totals, couponCode: q.couponCode, couponError: q.couponError, etaMinutes: q.etaMinutes });
  } catch (e) {
    if (e instanceof PricingError) return NextResponse.json({ ok: false, error: e.message }, { status: 200 });
    console.error(e);
    return NextResponse.json({ ok: false, error: "Could not price your cart" }, { status: 500 });
  }
}
