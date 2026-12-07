import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import { ActionButton, SaveForm } from "@/components/admin/forms";
import { Card, Check, Field, PageHead } from "@/components/admin/ui";
import { saveZone, deleteZone } from "../actions";

export const dynamic = "force-dynamic";

type Z = { id: string; name: string; fee: number; freeAbove: number | null; minOrder: number; etaMinutes: number; active: boolean };

export default async function Delivery() {
  await requirePage("SUPER_ADMIN", "MANAGER");
  const zones = await db.deliveryZone.findMany({ orderBy: { name: "asc" } });
  const form = (z?: Z) => (
    <SaveForm action={saveZone} resetOnOk={!z} submitLabel={z ? "Save area" : "Add area"}>
      <input type="hidden" name="id" value={z?.id ?? ""} />
      <div className="grid gap-3 sm:grid-cols-5">
        <div className="sm:col-span-2"><Field label="Area name"><input className="input" name="name" required defaultValue={z?.name} /></Field></div>
        <Field label="Fee (Rs)"><input className="input" name="fee" type="number" min={0} defaultValue={z?.fee ?? 150} /></Field>
        <Field label="Free above (Rs)" hint="Blank = never free"><input className="input" name="freeAbove" type="number" min={0} defaultValue={z?.freeAbove ?? ""} /></Field>
        <Field label="Min order (Rs)"><input className="input" name="minOrder" type="number" min={0} defaultValue={z?.minOrder ?? 0} /></Field>
        <Field label="Delivery time (min)"><input className="input" name="etaMinutes" type="number" min={5} defaultValue={z?.etaMinutes ?? 45} /></Field>
      </div>
      <Check name="active" label="Delivering to this area" defaultChecked={z?.active ?? true} />
    </SaveForm>
  );
  return (
    <div className="max-w-4xl">
      <PageHead title="Delivery areas" />
      <p className="-mt-4 mb-6 text-sm text-cream/60">Opening hours and online ordering on/off are under Brand & settings.</p>
      <div className="space-y-5">
        {zones.map((z) => <Card key={z.id}>{form(z)}<div className="mt-3"><ActionButton action={deleteZone} data={{ id: z.id }} label="Delete" confirm={`Delete ${z.name}?`} /></div></Card>)}
        <Card><h2 className="mb-3 font-display text-lg font-bold">Add delivery area</h2>{form()}</Card>
      </div>
    </div>
  );
}
