import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import { PageHead } from "@/components/admin/ui";
import KitchenBoard from "@/components/admin/KitchenBoard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kitchen" };

export default async function Kitchen() {
  await requirePage("SUPER_ADMIN", "MANAGER", "CASHIER", "KITCHEN");
  const orders = await db.order.findMany({
    where: { status: { in: ["RECEIVED", "CONFIRMED", "PREPARING", "READY"] } }, orderBy: { createdAt: "asc" },
    include: { items: { include: { options: true } } },
  });
  const prepFor = await db.product.findMany({ where: { id: { in: orders.flatMap((o) => o.items.map((i) => i.productId).filter(Boolean) as string[]) } }, select: { id: true, prepMinutes: true } });
  const prep = new Map(prepFor.map((p) => [p.id, p.prepMinutes]));
  return (
    <div className="max-w-7xl">
      <PageHead title="Kitchen" />
      <KitchenBoard orders={orders.map((o) => ({
        id: o.id, number: o.number, status: o.status, type: o.type, note: o.note, createdAt: o.createdAt.toISOString(),
        prep: Math.max(5, ...o.items.map((i) => (i.productId ? prep.get(i.productId) ?? 5 : 5))),
        items: o.items.map((i) => ({ id: i.id, qty: i.qty, name: i.name, options: i.options.map((x) => x.optionName) })),
      }))} />
    </div>
  );
}
