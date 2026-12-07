import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import { SaveForm, ImageField } from "@/components/admin/forms";
import { Card, Field, Check, PageHead } from "@/components/admin/ui";
import { saveProduct } from "../../actions";

export const dynamic = "force-dynamic";

export default async function ProductForm({ params }: { params: { id: string } }) {
  await requirePage("SUPER_ADMIN", "MANAGER");
  const isNew = params.id === "new";
  const [p, cats, groups] = await Promise.all([
    isNew ? null : db.product.findUnique({ where: { id: params.id }, include: { groups: true } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    db.customizationGroup.findMany({ orderBy: { name: "asc" }, include: { options: { orderBy: { sortOrder: "asc" } } } }),
  ]);
  if (!isNew && !p) notFound();
  const assigned = new Set(p?.groups.map((g) => g.groupId));
  const calories = (p?.nutrition as { calories?: number } | null)?.calories;

  return (
    <div className="max-w-3xl">
      <PageHead title={isNew ? "Add product" : `Edit ${p!.name}`} />
      {cats.length === 0 ? <Card>Create a category first.</Card> : (
        <SaveForm action={saveProduct} redirectTo="/admin/products" submitLabel={isNew ? "Create product" : "Save changes"}>
          <input type="hidden" name="id" value={p?.id ?? ""} />
          <Card className="space-y-4">
            <Field label="Name"><input className="input" name="name" required defaultValue={p?.name} /></Field>
            <Field label="Description"><textarea className="input" name="description" rows={3} defaultValue={p?.description} /></Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Category"><select className="input" name="categoryId" defaultValue={p?.categoryId ?? cats[0].id}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <Field label="Base price (Rs)"><input className="input" name="basePrice" type="number" min={0} required defaultValue={p?.basePrice ?? ""} /></Field>
              <Field label="Prep time (min)"><input className="input" name="prepMinutes" type="number" min={1} defaultValue={p?.prepMinutes ?? 5} /></Field>
            </div>
            <Field label="Image"><ImageField name="imageUrl" defaultValue={p?.imageUrl ?? ""} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Allergens" hint="Comma separated, e.g. milk, nuts"><input className="input" name="allergens" defaultValue={p?.allergens.join(", ")} /></Field>
              <Field label="Calories (optional)"><input className="input" name="calories" type="number" min={0} defaultValue={calories ?? ""} /></Field>
            </div>
            <div className="flex flex-wrap gap-6"><Check name="available" label="Available on the menu" defaultChecked={p?.available ?? true} /><Check name="featured" label="Featured" defaultChecked={p?.featured} /><Check name="bestSeller" label="Best seller" defaultChecked={p?.bestSeller} /></div>
          </Card>
          <Card>
            <h2 className="font-display text-lg font-bold">Customizations</h2>
            <p className="mb-3 text-xs text-cream/60">Choose which option groups customers see for this product. Create or edit groups under Customizations.</p>
            {groups.length === 0 ? <p className="text-sm text-cream/60">No groups yet.</p> : (
              <div className="grid gap-2 sm:grid-cols-2">
                {groups.map((g) => (
                  <label key={g.id} className="flex items-start gap-2 rounded-xl border border-gold/30 p-3 text-sm">
                    <input type="checkbox" name="groupIds" value={g.id} defaultChecked={assigned.has(g.id)} className="mt-1 h-4 w-4 accent-[#91742b]" />
                    <span><b>{g.name}</b>{g.required ? " (required)" : ""}<br /><span className="text-xs text-cream/60">{g.options.map((o) => o.name).join(", ")}</span></span>
                  </label>
                ))}
              </div>
            )}
          </Card>
        </SaveForm>
      )}
    </div>
  );
}
