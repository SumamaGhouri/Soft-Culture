import Link from "next/link";
import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import { redirect } from "next/navigation";
import { Card, PageHead, money, when, STATUS_LABEL, PAY_LABEL } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
const TZ = process.env.STORE_TIMEZONE ?? "Asia/Karachi";
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);

export default async function AdminHome() {
  const s = await requirePage("SUPER_ADMIN", "MANAGER", "CASHIER", "KITCHEN");
  if (s.role === "KITCHEN") redirect("/admin/kitchen");

  const since = new Date(Date.now() - 31 * 864e5);
  const [recentOrders, all, byStatus, top, awaiting, recent, ingredients] = await Promise.all([
    db.order.findMany({ where: { createdAt: { gte: since }, status: { not: "CANCELLED" } }, select: { createdAt: true, total: true } }),
    db.order.aggregate({ where: { status: { not: "CANCELLED" } }, _sum: { total: true }, _count: true }),
    db.order.groupBy({ by: ["status"], _count: true }),
    db.orderItem.groupBy({ by: ["name"], where: { order: { status: { not: "CANCELLED" } } }, _sum: { qty: true }, orderBy: { _sum: { qty: "desc" } }, take: 5 }),
    db.payment.count({ where: { status: "AWAITING_VERIFICATION" } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { payments: { include: { method: true } } } }),
    db.ingredient.findMany(),
  ]);

  const days = Array.from({ length: 30 }, (_, i) => dayKey(new Date(Date.now() - (29 - i) * 864e5)));
  const sums = new Map<string, number>(days.map((k) => [k, 0]));
  for (const o of recentOrders) { const k = dayKey(o.createdAt); if (sums.has(k)) sums.set(k, sums.get(k)! + o.total); }
  const today = sums.get(days[29]) ?? 0;
  const week = days.slice(23).reduce((a, k) => a + (sums.get(k) ?? 0), 0);
  const month = days.reduce((a, k) => a + (sums.get(k) ?? 0), 0);
  const last7 = days.slice(23).map((k) => ({ k, v: sums.get(k) ?? 0 }));
  const max = Math.max(1, ...last7.map((d) => d.v));
  const count = (st: string[]) => byStatus.filter((b) => st.includes(b.status)).reduce((a, b) => a + b._count, 0);
  const low = ingredients.filter((i) => i.stock <= i.lowAt);
  const avg = all._count ? Math.round((all._sum.total ?? 0) / all._count) : 0;

  const stat = (label: string, value: string, sub?: string) => (
    <Card><p className="eyebrow">{label}</p><p className="mt-2 font-display text-3xl font-black">{value}</p>{sub && <p className="text-sm text-cream/60">{sub}</p>}</Card>
  );
  return (
    <div className="max-w-6xl">
      <PageHead title="Dashboard"><Link href="/admin/orders" className="btn-gold">Orders</Link></PageHead>
      <p className="-mt-4 mb-6 text-xs text-cream/50">Revenue counts all non-cancelled orders, including ones whose payment is still to be verified.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stat("Today", money(today))}{stat("Last 7 days", money(week))}{stat("Last 30 days", money(month))}{stat("Total revenue", money(all._sum.total ?? 0), `${all._count} orders`)}
        {stat("Pending orders", String(count(["RECEIVED", "CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY"])))}
        {stat("Completed", String(count(["DELIVERED"])))}{stat("Cancelled", String(count(["CANCELLED"])))}
        {stat("Average order", money(avg), awaiting ? `${awaiting} payment(s) to verify` : undefined)}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="font-display text-lg font-bold">Revenue, last 7 days</h2>
          <div className="mt-4 flex h-40 items-end gap-3" role="img" aria-label="Bar chart of revenue for the last 7 days">
            {last7.map((d) => (
              <div key={d.k} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[10px] text-cream/60">{d.v ? Math.round(d.v / 100) / 10 + "k" : ""}</span>
                <div className="w-full rounded-t-lg bg-gradient-to-t from-gold-dark to-gold-light" style={{ height: `${Math.max(2, (d.v / max) * 100)}%` }} />
                <span className="text-[10px] text-cream/60">{d.k.slice(5)}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg font-bold">Top sellers</h2>
          {top.length === 0 ? <p className="mt-3 text-sm text-cream/60">No sales yet.</p> : (
            <ol className="mt-3 space-y-2 text-sm">{top.map((t) => <li key={t.name} className="flex justify-between"><span>{t.name}</span><b>{t._sum.qty}</b></li>)}</ol>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="font-display text-lg font-bold">Recent orders</h2>
          {recent.length === 0 ? <p className="mt-3 text-sm text-cream/60">No orders yet.</p> : (
            <div className="mt-2 overflow-x-auto">
              <table className="tbl"><thead><tr><th>#</th><th>Customer</th><th>Total</th><th>Status</th><th>Payment</th><th>Placed</th></tr></thead>
                <tbody>{recent.map((o) => (
                  <tr key={o.id}><td><Link className="underline" href={`/admin/orders/${o.id}`}>#{o.number}</Link></td><td>{o.customerName}</td><td>{money(o.total)}</td>
                    <td><span className="badge">{STATUS_LABEL[o.status]}</span></td><td>{o.payments[0] ? `${o.payments[0].method.name}: ${PAY_LABEL[o.payments[0].status]}` : "-"}</td><td>{when(o.createdAt)}</td></tr>
                ))}</tbody></table>
            </div>
          )}
        </Card>
        <Card>
          <h2 className="font-display text-lg font-bold">Low stock</h2>
          {ingredients.length === 0 ? <p className="mt-3 text-sm text-cream/60">No ingredients tracked yet. <Link className="underline" href="/admin/inventory">Add some</Link>.</p>
            : low.length === 0 ? <p className="mt-3 text-sm text-cream/60">Everything is above its alert level.</p>
            : <ul className="mt-3 space-y-2 text-sm">{low.map((i) => <li key={i.id} className="flex justify-between"><span>{i.name}</span><b>{i.stock} {i.unit}</b></li>)}</ul>}
        </Card>
      </div>
    </div>
  );
}
