import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import { ActionButton, SaveForm } from "@/components/admin/forms";
import { Card, Check, Field, PageHead } from "@/components/admin/ui";
import { saveCategory, deleteCategory } from "../actions";

export const dynamic = "force-dynamic";

export default async function Categories() {
  await requirePage("SUPER_ADMIN", "MANAGER");
  const cats = await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <div className="max-w-3xl">
      <PageHead title="Categories" />
      <div className="space-y-4">
        {cats.map((c) => (
          <Card key={c.id}>
            <SaveForm action={saveCategory} className="space-y-3">
              <input type="hidden" name="id" value={c.id} />
              <div className="grid gap-3 sm:grid-cols-[1fr_6rem]">
                <Field label={`Name (${c._count.products} products)`}><input className="input" name="name" defaultValue={c.name} required /></Field>
                <Field label="Order"><input className="input" name="sortOrder" type="number" defaultValue={c.sortOrder} /></Field>
              </div>
              <Check name="active" label="Show on the menu" defaultChecked={c.active} />
            </SaveForm>
            <div className="mt-3"><ActionButton action={deleteCategory} data={{ id: c.id }} label="Delete category" confirm={`Delete ${c.name}?`} /></div>
          </Card>
        ))}
        <Card>
          <h2 className="mb-3 font-display text-lg font-bold">Add a category</h2>
          <SaveForm action={saveCategory} resetOnOk submitLabel="Add category">
            <div className="grid gap-3 sm:grid-cols-[1fr_6rem]"><Field label="Name"><input className="input" name="name" required /></Field><Field label="Order"><input className="input" name="sortOrder" type="number" defaultValue={cats.length} /></Field></div>
            <input type="hidden" name="active" value="on" />
          </SaveForm>
        </Card>
      </div>
    </div>
  );
}
