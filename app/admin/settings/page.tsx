import { requirePage } from "@/lib/guard";
import { getSettings } from "@/lib/settings";
import { SaveForm, ImageField, ColorField } from "@/components/admin/forms";
import { Card, Check, Field, PageHead } from "@/components/admin/ui";
import { saveBrand, saveContact, saveHours, saveStore } from "../actions";

export const dynamic = "force-dynamic";

export default async function Settings() {
  await requirePage("SUPER_ADMIN");
  const { brand, contact, hours, store } = await getSettings();
  const color = (name: string, label: string, v: string) => <Field label={label}><ColorField name={name} defaultValue={v} /></Field>;
  return (
    <div className="max-w-3xl space-y-6">
      <PageHead title="Brand & settings" />
      <Card>
        <h2 className="mb-1 font-display text-lg font-bold">Brand</h2>
        <p className="mb-4 text-xs text-cream/60">The logo is always shown in its original black. Only the website colors below change.</p>
        <SaveForm action={saveBrand}>
          <div className="grid gap-3 sm:grid-cols-2"><Field label="Brand name"><input className="input" name="name" defaultValue={brand.name} required /></Field><Field label="Instagram link"><input className="input" name="instagram" defaultValue={brand.instagram} /></Field></div>
          <Field label="Tagline"><input className="input" name="tagline" defaultValue={brand.tagline} /></Field>
          <Field label="Description"><textarea className="input" name="description" rows={2} defaultValue={brand.description} /></Field>
          <div className="grid gap-3 sm:grid-cols-2"><Field label="Main logo"><ImageField name="logoUrl" defaultValue={brand.logoUrl} label="Logo URL" /></Field><Field label="Icon / favicon"><ImageField name="logoIconUrl" defaultValue={brand.logoIconUrl} label="Icon URL" /></Field></div>
          <div className="grid gap-3 sm:grid-cols-2">
            {color("c_ink", "Dark (text, buttons)", brand.colors.ink)}{color("c_cocoa", "Coffee brown", brand.colors.cocoa)}
            {color("c_gold", "Gold", brand.colors.gold)}{color("c_cream", "Cream (page background)", brand.colors.cream)}
          </div>
        </SaveForm>
      </Card>
      <Card>
        <h2 className="mb-3 font-display text-lg font-bold">Contact</h2>
        <SaveForm action={saveContact}>
          <div className="grid gap-3 sm:grid-cols-2"><Field label="Phone"><input className="input" name="phone" defaultValue={contact.phone} /></Field><Field label="WhatsApp (with country code)"><input className="input" name="whatsapp" defaultValue={contact.whatsapp} /></Field></div>
          <Field label="Store address (shown once the physical store is open)"><input className="input" name="address" defaultValue={contact.address} /></Field>
        </SaveForm>
      </Card>
      <Card>
        <h2 className="mb-3 font-display text-lg font-bold">Order hours (Pakistan time)</h2>
        <SaveForm action={saveHours}>
          <div className="grid gap-3 sm:grid-cols-2"><Field label="Opens"><input className="input" type="time" name="open" defaultValue={hours.open} required /></Field><Field label="Closes"><input className="input" type="time" name="close" defaultValue={hours.close} required /></Field></div>
          <Check name="onlineOrdersEnabled" label="Accept online orders (turn off to pause)" defaultChecked={hours.onlineOrdersEnabled} />
        </SaveForm>
      </Card>
      <Card>
        <h2 className="mb-3 font-display text-lg font-bold">Store</h2>
        <SaveForm action={saveStore}>
          <Field label="Tax (%)" hint="0 for no tax. Added to every order."><input className="input !w-32" type="number" step="0.5" min={0} max={30} name="taxPercent" defaultValue={store.taxPercent} /></Field>
          <Check name="physicalStoreOpen" label="Physical store is open (shows the address instead of “coming soon”)" defaultChecked={store.physicalStoreOpen} />
        </SaveForm>
      </Card>
    </div>
  );
}
