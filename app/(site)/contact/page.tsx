import type { Metadata } from "next";
import { getSettings, waLink } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Contact" };

const t12 = (s: string) => { const [h, m] = s.split(":").map(Number); return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h >= 12 ? "PM" : "AM"}`; };

export default async function Contact() {
  const { brand, contact, hours, store } = await getSettings();
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="font-display text-5xl font-black gold-text">Contact</h1>
      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        <a href={`tel:${contact.phone}`} className="glass rounded-3xl p-6 transition hover:-translate-y-1"><p className="eyebrow">Call</p><p className="mt-2 font-display text-2xl font-bold">{contact.phone}</p></a>
        <a href={waLink(contact, `Hi ${brand.name}!`)} target="_blank" rel="noopener noreferrer" className="glass rounded-3xl p-6 transition hover:-translate-y-1"><p className="eyebrow">WhatsApp</p><p className="mt-2 font-display text-2xl font-bold">Message us</p><p className="mt-1 text-sm text-cream/60">Same number: {contact.phone}</p></a>
        <a href={brand.instagram} target="_blank" rel="noopener noreferrer" className="glass rounded-3xl p-6 transition hover:-translate-y-1"><p className="eyebrow">Instagram</p><p className="mt-2 font-display text-2xl font-bold">@softculture.official</p></a>
        <div className="glass rounded-3xl p-6"><p className="eyebrow">Hours</p><p className="mt-2 font-display text-2xl font-bold">{t12(hours.open)} to {t12(hours.close)}</p>
          <p className="mt-1 text-sm text-cream/60">{store.physicalStoreOpen ? contact.address : "Online orders only. Physical store coming soon."}</p></div>
      </div>
    </div>
  );
}
