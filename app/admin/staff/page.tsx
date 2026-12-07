import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import { ROLE_LABEL } from "@/lib/permissions";
import { SaveForm } from "@/components/admin/forms";
import { Card, Check, Field, PageHead, when } from "@/components/admin/ui";
import { createStaff, updateStaff } from "../actions";

export const dynamic = "force-dynamic";
const ROLES = Object.keys(ROLE_LABEL) as (keyof typeof ROLE_LABEL)[];

export default async function Staff() {
  const me = await requirePage("SUPER_ADMIN");
  const users = await db.user.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, username: true, name: true, role: true, active: true, createdAt: true } });
  return (
    <div className="max-w-3xl">
      <PageHead title="Staff" />
      <p className="-mt-4 mb-6 text-sm text-cream/60">Super Admin: everything. Manager: everything except brand settings and staff. Cashier: orders and payments. Kitchen: the kitchen screen only.</p>
      <div className="space-y-4">
        {users.map((u) => (
          <Card key={u.id}>
            <p className="font-semibold">{u.name} <span className="text-sm font-normal text-cream/60">· {u.username} · since {when(u.createdAt)}{u.id === me.uid ? " · you" : ""}</span></p>
            <SaveForm action={updateStaff} className="mt-3 space-y-3" submitLabel="Update">
              <input type="hidden" name="id" value={u.id} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Role"><select className="input" name="role" defaultValue={u.role}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></Field>
                <Field label="Reset password" hint="Leave blank to keep. They must change it at next login."><input className="input" type="text" name="password" autoComplete="off" /></Field>
              </div>
              <Check name="active" label="Can sign in" defaultChecked={u.active} />
            </SaveForm>
          </Card>
        ))}
        <Card>
          <h2 className="mb-3 font-display text-lg font-bold">Add staff</h2>
          <SaveForm action={createStaff} resetOnOk submitLabel="Create account">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name"><input className="input" name="name" required /></Field><Field label="Username"><input className="input" name="username" required autoComplete="off" /></Field>
              <Field label="Role"><select className="input" name="role" defaultValue="CASHIER">{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></Field>
              <Field label="Starting password"><input className="input" type="text" name="password" minLength={8} required autoComplete="off" /></Field>
            </div>
          </SaveForm>
        </Card>
      </div>
    </div>
  );
}
