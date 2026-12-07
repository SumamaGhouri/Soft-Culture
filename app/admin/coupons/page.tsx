import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import { ActionButton, SaveForm } from "@/components/admin/forms";
import { Card, Check, Field, PageHead } from "@/components/admin/ui";
import { saveCoupon, deleteCoupon } from "../actions";

export const dynamic = "force-dynamic";

type C = { id: string; code: string; type: string; value: number; minOrder: number; expiresAt: Date | null; usageLimit: number | null; usedCount: number; categoryId: string | null; productId: string | null; active: boolean };

export default async function Coupons() {
  await requirePage("SUPER_ADMIN", "MANAGER");
  const [coupons, cats, products] = await Promise.all([db.coupon.findMany({ orderBy: { code: "asc" } }), db.category.findMany({ orderBy: { name: "asc" } }), db.product.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } })]);
  const form = (c?: C) => (
    <SaveForm action={saveCoupon} resetOnOk={!c} submitLabel={c ? "Save coupon" : "Create coupon"}>
      <input type="hidden" name="id" value={c?.id ?? ""} />
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="Code"><input className="input uppercase" name="code" required defaultValue={c?.code} /></Field>
        <Field label="Type"><select className="input" name="type" defaultValue={c?.type ?? "PERCENT"}><option value="PERCENT">Percent off</option><option value="FIXED">Fixed Rs off</option></select></Field>
        <Field label="Value"><input className="input" name="value" type="number" min={1} required defaultValue={c?.value ?? 10} /></Field>
        <Field label="Min order (Rs)"><input className="input" name="minOrder" type="number" min={0} defaultValue={c?.minOrder ?? 0} /></Field>
        <Field label="Expires"><input className="input" name="expiresAt" type="date" defaultValue={c?.expiresAt?.toISOString().slice(0, 10) ?? ""} /></Field>
        <Field label="Usage limit" hint="Blank = unlimited"><input className="input" name="usageLimit" type="number" min={1} defaultValue={c?.usageLimit ?? ""} /></Field>
        <Field label="Only this category"><select className="input" name="categoryId" defaultValue={c?.categoryId ?? ""}><option value="">Any</option>{cats.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <Field label="Only this product"><select className="input" name="productId" defaultValue={c?.productId ?? ""}><option value="">Any</option>{products.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
      </div>
      <Check name="active" label="Active" defaultChecked={c?.active ?? true} />
    </SaveForm>
  );
  return (
    <div className="max-w-4xl">
      <PageHead title="Coupons" />
      <div className="space-y-5">
        {coupons.map((c) => (
          <Card key={c.id}><p className="mb-3 text-xs text-cream/50">Used {c.usedCount} time(s)</p>{form(c)}
            <div className="mt-3"><ActionButton action={deleteCoupon} data={{ id: c.id }} label="Delete" confirm={`Delete ${c.code}?`} /></div></Card>
        ))}
        <Card><h2 className="mb-3 font-display text-lg font-bold">New coupon</h2>{form()}</Card>
      </div>
    </div>
  );
}
