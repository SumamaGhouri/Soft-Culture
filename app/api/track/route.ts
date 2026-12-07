import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const digits = (s: string) => s.replace(/\D/g, "").slice(-10);

// Customers look up an order with its number AND the phone used at checkout. Nothing is returned otherwise.
export async function GET(req: Request) {
  if (!rateLimit(`track:${clientIp(req)}`, 20, 60_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const u = new URL(req.url);
  const number = Number(u.searchParams.get("n"));
  const phone = digits(u.searchParams.get("p") ?? "");
  if (!Number.isInteger(number) || number < 1 || phone.length < 10) return NextResponse.json({ error: "Enter your order number and phone" }, { status: 400 });
  const o = await db.order.findUnique({ where: { number }, include: { items: { include: { options: true } }, payments: { include: { method: true } } } });
  if (!o || digits(o.phone) !== phone) return NextResponse.json({ error: "We could not find that order" }, { status: 404 });
  return NextResponse.json({
    number: o.number, status: o.status, type: o.type, total: o.total, createdAt: o.createdAt,
    items: o.items.map((i) => ({ name: i.name, qty: i.qty, options: i.options.map((x) => x.optionName) })),
    payment: o.payments[0] ? { method: o.payments[0].method.name, status: o.payments[0].status } : null,
  });
}
