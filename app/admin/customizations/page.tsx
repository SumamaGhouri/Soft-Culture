import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import { ActionButton, SaveForm } from "@/components/admin/forms";
import { Card, Check, Field, PageHead } from "@/components/admin/ui";
import { saveGroup, deleteGroup } from "../actions";

export const dynamic = "force-dynamic";

function Group({ g }: { g?: { id: string; name: string; required: boolean; minSelect: number; maxSelect: number; active: boolean; options: { name: string; extraPrice: number; isDefault: boolean; active: boolean }[]; _n?: number } }) {
  const text = g?.options.map((o) => [o.name, o.extraPrice, o.isDefault ? "default" : "", o.active ? "" : "off"].join(" | ").replace(/( \| )+$/, "")).join("\n") ?? "";
  return (
    <SaveForm action={saveGroup} resetOnOk={!g} submitLabel={g ? "Save group" : "Create group"}>
      <input type="hidden" name="id" value={g?.id ?? ""} />
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2"><Field label="Group name"><input className="input" name="name" required defaultValue={g?.name} placeholder="e.g. Milk" /></Field></div>
        <Field label="Min choices"><input className="input" name="minSelect" type="number" min={0} defaultValue={g?.minSelect ?? 0} /></Field>
        <Field label="Max choices"><input className="input" name="maxSelect" type="number" min={1} defaultValue={g?.maxSelect ?? 1} /></Field>
      </div>
      <div className="flex gap-6"><Check name="required" label="Required" defaultChecked={g?.required} /><Check name="active" label="Active" defaultChecked={g?.active ?? true} /></div>
      <Field label="Options" hint="One per line: Name | extra price | default | off.  Example: Oat Milk | 150   or   Regular Milk | 0 | default">
        <textarea className="input font-mono text-sm" name="options" rows={6} required defaultValue={text} />
      </Field>
    </SaveForm>
  );
}

export default async function Customizations() {
  await requirePage("SUPER_ADMIN", "MANAGER");
  const groups = await db.customizationGroup.findMany({ orderBy: { name: "asc" }, include: { options: { orderBy: { sortOrder: "asc" } }, _count: { select: { products: true } } } });
  return (
    <div className="max-w-3xl">
      <PageHead title="Customizations" />
      <p className="-mt-4 mb-6 text-sm text-cream/60">Groups such as Milk, Size, Extras, Sweetness or Temperature. One group can be reused on many products (assign them on the product page).</p>
      <div className="space-y-5">
        {groups.map((g) => (
          <Card key={g.id}>
            <p className="mb-3 text-xs text-cream/50">Used on {g._count.products} product(s)</p>
            <Group g={g} />
            <div className="mt-3"><ActionButton action={deleteGroup} data={{ id: g.id }} label="Delete group" confirm={`Delete ${g.name}? It will be removed from all products.`} /></div>
          </Card>
        ))}
        <Card><h2 className="mb-3 font-display text-lg font-bold">New group</h2><Group /></Card>
      </div>
    </div>
  );
}
