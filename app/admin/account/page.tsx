import { requirePage } from "@/lib/guard";
import { SaveForm } from "@/components/admin/forms";
import { Card, Field, PageHead } from "@/components/admin/ui";
import { changePassword } from "../actions";

export const dynamic = "force-dynamic";

export default async function Account() {
  const s = await requirePage("SUPER_ADMIN", "MANAGER", "CASHIER", "KITCHEN");
  return (
    <div className="max-w-md">
      <PageHead title="My account" />
      <Card>
        <p className="mb-4 text-sm text-cream/70">Signed in as <b>{s.name}</b>. Use at least 8 characters.</p>
        <SaveForm action={changePassword} resetOnOk submitLabel="Change password">
          <Field label="Current password"><input className="input" type="password" name="current" autoComplete="current-password" required /></Field>
          <Field label="New password"><input className="input" type="password" name="next" autoComplete="new-password" minLength={8} required /></Field>
          <Field label="Repeat new password"><input className="input" type="password" name="again" autoComplete="new-password" minLength={8} required /></Field>
        </SaveForm>
      </Card>
    </div>
  );
}
