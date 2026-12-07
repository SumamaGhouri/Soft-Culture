import Link from "next/link";
import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import { Card, PageHead, money, when, STATUS_LABEL, PAY_LABEL } from "@/components/admin/ui";
import type { OrderStatus, Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";
const STATUSES = Object.keys(STATUS_LABEL) as OrderStatus[];

export default async function Orders({ searchParams }: { searchParams: { status?: string; q?: string } }) {
  await requirePage("SUPER_ADMIN", "MANAGER", "CASHIER");
  const status = STATUSES.includes(searchParams.status as OrderStatus) ? (searchParams.status as OrderStatus) : undefined;
  const q = (searchParams.q ?? "").trim().slice(0, 40);
  const where: Prisma.OrderWhereInput = { ...(status ? { status } : {}) };
  if (q) {
    const num = /^#?\d{1,9}$/.test(q) ? Number(q.replace("#", "")) : null;
    where.OR = [{ customerName: { contains: q, mode: "insensitive" } }, { phone: { contains: q.replace(/\s/g, "") } }, ...(num ? [{ number: num }] : [])];
  }
  const orders = await db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, include: { payments: { include: { method: true } } } });

  return (
    <div className="max-w-6xl">
      <PageHead title="Orders" />
      <form className="mb-5 flex flex-wrap gap-2" role="search">
        <input className="input !w-64" name="q" defaultValue={q} placeholder="Search name, phone or #number" aria-label="Search orders" />
        <select className="input !w-48" name="status" defaultValue={status ?? ""} aria-label="Filter by status">
          <option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <button className="btn-gold !py-2">Filter</button>
      </form>
      <Card className="overflow-x-auto !p-2">
        {orders.length === 0 ? <p className="p-4 text-sm text-cream/60">No orders match.</p> : (
          <table className="tbl"><thead><tr><th>#</th><th>Customer</th><th>Type</th><th>Total</th><th>Status</th><th>Payment</th><th>Placed</th></tr></thead>
            <tbody>{orders.map((o) => (
              <tr key={o.id}><td><Link className="font-semibold underline" href={`/admin/orders/${o.id}`}>#{o.number}</Link></td><td>{o.customerName}<br /><span className="text-xs text-cream/50">{o.phone}</span></td>
                <td>{o.type}</td><td>{money(o.total)}</td><td><span className="badge">{STATUS_LABEL[o.status]}</span></td>
                <td>{o.payments[0] ? `${o.payments[0].method.name}: ${PAY_LABEL[o.payments[0].status]}` : "-"}</td><td>{when(o.createdAt)}</td></tr>
            ))}</tbody></table>
        )}
      </Card>
      {orders.length === 100 && <p className="mt-3 text-xs text-cream/50">Showing the latest 100. Use search to narrow down.</p>}
    </div>
  );
}
