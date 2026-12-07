import type { Metadata } from "next";
import { db } from "@/lib/db";
import MenuClient from "@/components/MenuClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Menu" };

export default async function MenuPage() {
  const cats = await db.category.findMany({
    where: { active: true }, orderBy: { sortOrder: "asc" },
    include: {
      products: {
        where: { available: true }, orderBy: { createdAt: "asc" },
        include: { groups: { orderBy: { sortOrder: "asc" }, include: { group: { include: { options: { where: { active: true }, orderBy: { sortOrder: "asc" } } } } } } },
      },
    },
  });
  const data = cats.map((c) => ({
    id: c.id, name: c.name,
    products: c.products.map((p) => ({
      id: p.id, name: p.name, description: p.description, basePrice: p.basePrice, imageUrl: p.imageUrl, prepMinutes: p.prepMinutes,
      allergens: p.allergens, bestSeller: p.bestSeller, featured: p.featured,
      groups: p.groups.filter((g) => g.group.active && g.group.options.length).map((g) => ({
        id: g.group.id, name: g.group.name, required: g.group.required,
        min: g.group.required ? Math.max(1, g.group.minSelect) : g.group.minSelect, max: g.group.maxSelect,
        options: g.group.options.map((o) => ({ id: o.id, name: o.name, extra: o.extraPrice, isDefault: o.isDefault })),
      })),
    })),
  }));
  return <MenuClient categories={data} />;
}
