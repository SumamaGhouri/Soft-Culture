import Link from "next/link";
import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import { ActionButton } from "@/components/admin/forms";
import { Card, PageHead, money } from "@/components/admin/ui";
import { toggleProduct, deleteProduct } from "../actions";

export const dynamic = "force-dynamic";

export default async function Products() {
  await requirePage("SUPER_ADMIN", "MANAGER");
  const products = await db.product.findMany({ orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }], include: { category: true } });
  return (
    <div className="max-w-6xl">
      <PageHead title="Products"><Link href="/admin/products/new" className="btn-gold">Add product</Link></PageHead>
      <Card className="overflow-x-auto !p-2">
        {products.length === 0 ? <p className="p-4 text-sm text-cream/60">No products yet. Add your first one.</p> : (
          <table className="tbl"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Flags</th><th>On menu</th><th /></tr></thead>
            <tbody>{products.map((p) => (
              <tr key={p.id}>
                <td><b>{p.name}</b></td><td>{p.category.name}</td><td>{money(p.basePrice)}</td>
                <td className="text-xs">{[p.featured && "Featured", p.bestSeller && "Best seller"].filter(Boolean).join(", ") || "-"}</td>
                <td><ActionButton action={toggleProduct} data={{ id: p.id }} label={p.available ? "Available" : "Hidden"} className={`chip !py-1 ${""}`} /></td>
                <td className="whitespace-nowrap text-right">
                  <Link className="btn-ghost !px-4 !py-1.5" href={`/admin/products/${p.id}`}>Edit</Link>{" "}
                  <ActionButton action={deleteProduct} data={{ id: p.id }} label="Delete" confirm={`Delete ${p.name}? Past orders keep their details.`} className="btn-ghost !px-4 !py-1.5" />
                </td>
              </tr>
            ))}</tbody></table>
        )}
      </Card>
    </div>
  );
}
