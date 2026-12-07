import Link from "next/link";
import { getSettings, waLink } from "@/lib/settings";

export default async function Footer() {
  const { brand, contact, hours, store } = await getSettings();
  const t = (s: string) => { const [h, m] = s.split(":").map(Number); const ap = h >= 12 ? "PM" : "AM"; return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${ap}`; };
  return (
    <footer className="dark-section mt-28">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-3">
        <div>
          {/* The logo keeps its original black: it sits on a cream badge, never recolored. */}
          <span className="inline-block rounded-2xl bg-[#f6f0e6] px-5 py-4"><img src={brand.logoUrl} alt={brand.name} className="h-14 w-auto" /></span>
          <p className="mt-4 max-w-xs text-sm text-cream/70">{brand.description}</p>
        </div>
        <div className="text-sm">
          <p className="eyebrow">Visit & order</p>
          <p className="mt-3">Open {t(hours.open)} to {t(hours.close)}</p>
          <p className="mt-1 text-cream/70">{store.physicalStoreOpen ? contact.address : "Online orders only. Our physical store is coming soon."}</p>
          <p className="mt-3"><a className="hover:text-gold" href={`tel:${contact.phone}`}>{contact.phone}</a></p>
        </div>
        <div className="text-sm">
          <p className="eyebrow">Links</p>
          <ul className="mt-3 space-y-2">
            <li><Link className="hover:text-gold" href="/menu">Menu</Link></li>
            <li><Link className="hover:text-gold" href="/blog">Blog</Link></li>
            <li><Link className="hover:text-gold" href="/track">Track your order</Link></li>
            <li><a className="hover:text-gold" href={waLink(contact)} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
            <li><a className="hover:text-gold" href={brand.instagram} target="_blank" rel="noopener noreferrer">Instagram @softculture.official</a></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-cream/10 px-5 py-5 text-center text-xs text-cream/50">© {new Date().getFullYear()} {brand.name}. All rights reserved.</p>
    </footer>
  );
}
