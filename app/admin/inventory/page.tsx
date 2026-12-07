import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import { SaveForm } from "@/components/admin/forms";
import { Card, Field, PageHead, when } from "@/components/admin/ui";
import { saveIngredient, adjustStock } from "../actions";

export const dynamic = "force-dynamic";

export default async function Inventory() {
  await requirePage("SUPER_ADMIN", "MANAGER");
  const [items, moves] = await Promise.all([
    db.ingredient.findMany({ orderBy: { name: "asc" } }),
    db.stockMovement.findMany({ orderBy: { createdAt: "desc" }, take: 15, include: { ingredient: true } }),
  ]);
  return (
    <div className="max-w-5xl space-y-6">
      <PageHead title="Inventory" />
      <Card className="overflow-x-auto !p-2">
        {items.length === 0 ? <p className="p-4 text-sm text-cream/60">No ingredients yet. Add coffee beans, milk, cups and so on below.</p> : (
          <table className="tbl"><thead><tr><th>Ingredient</th><th>In stock</th><th>Alert at</th><th>Add / remove stock</th></tr></thead>
            <tbody>{items.map((i) => (
              <tr key={i.id}>
                <td><b>{i.name}</b></td>
                <td className={i.stock <= i.lowAt ? "font-bold text-red-700" : ""}>{i.stock} {i.unit}{i.stock <= i.lowAt ? " (low)" : ""}</td>
                <td>{i.lowAt} {i.unit}</td>
                <td><SaveForm action={adjustStock} className="flex flex-wrap items-center gap-2" resetOnOk submitLabel="Apply">
                  <input type="hidden" name="ingredientId" value={i.id} />
                  <input className="input !w-24 !py-1.5" name="delta" type="number" step="any" placeholder="+50 / -5" aria-label={`Change for ${i.name}`} required />
                  <select className="input !w-32 !py-1.5" name="reason" aria-label="Reason"><option>Purchase</option><option>Waste</option><option>Correction</option></select>
                </SaveForm></td>
              </tr>
            ))}</tbody></table>
        )}
      </Card>
      <Card>
        <h2 className="mb-3 font-display text-lg font-bold">Add ingredient</h2>
        <SaveForm action={saveIngredient} resetOnOk submitLabel="Add ingredient">
          <div className="grid gap-3 sm:grid-cols-5">
            <div className="sm:col-span-2"><Field label="Name"><input className="input" name="name" required placeholder="Coffee beans" /></Field></div>
            <Field label="Unit"><input className="input" name="unit" required placeholder="g, ml, pcs" /></Field>
            <Field label="Starting stock"><input className="input" name="stock" type="number" step="any" min={0} defaultValue={0} /></Field>
            <Field label="Alert at"><input className="input" name="lowAt" type="number" step="any" min={0} defaultValue={0} /></Field>
          </div>
        </SaveForm>
      </Card>
      <Card>
        <h2 className="mb-2 font-display text-lg font-bold">Recent stock history</h2>
        {moves.length === 0 ? <p className="text-sm text-cream/60">Nothing yet.</p> : (
          <ul className="space-y-1 text-sm">{moves.map((m) => <li key={m.id} className="flex justify-between gap-3"><span>{m.ingredient.name}: <b>{m.delta > 0 ? "+" : ""}{m.delta} {m.ingredient.unit}</b> · {m.reason}</span><span className="text-cream/50">{when(m.createdAt)}</span></li>)}</ul>
        )}
        <p className="mt-3 text-xs text-cream/50">Recipes (automatic deduction per drink) are the next phase: the deduction code is in place and runs when an order reaches Preparing, but there is no screen to enter recipes yet.</p>
      </Card>
    </div>
  );
}
