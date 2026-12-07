import PostCard from "@/components/PostCard";
import Link from "next/link";
import { db } from "@/lib/db";
import { isOpen } from "@/lib/hours";
import { getSettings, getContent, waLink } from "@/lib/settings";
import { mergeContent } from "@/lib/content-defaults";
import Hero from "@/components/Hero";
import Ticker from "@/components/Ticker";
import ScrollStory from "@/components/ScrollStory";
import ProductCard from "@/components/ProductCard";
import Reveal, { Words } from "@/components/Reveal";

export const dynamic = "force-dynamic";

const t12 = (s: string) => { const [h, m] = s.split(":").map(Number); return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h >= 12 ? "PM" : "AM"}`; };

export default async function Home() {
  const [{ brand, contact, hours, store }, rows, picks, cats] = await Promise.all([
    getSettings(),
    getContent(),
    db.product.findMany({ where: { available: true, OR: [{ featured: true }, { bestSeller: true }] }, take: 6, orderBy: { createdAt: "asc" } }).catch(() => []),
    db.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, select: { name: true } }).catch(() => []),
  ]);
  const sections = mergeContent(rows).filter((s) => s.enabled);
  const open = isOpen(hours);
  const hoursText = `Orders open ${t12(hours.open)} to ${t12(hours.close)} (Pakistan time).`;
  const names = cats.length ? cats.map((c) => c.name) : ["Coffee", "Iced Coffee", "Teas", "Mocktails", "Energizer"];

  const render: Record<string, () => React.ReactNode> = {
    hero: () => {
      const s = sections.find((x) => x.key === "hero")!;
      return (
        <div key="hero">
          <Hero logo={brand.logoUrl} icon={brand.logoIconUrl} name={brand.name} subtitle={s.body.subtitle ?? ""} text={s.body.text ?? ""} videoUrl={s.body.videoUrl || undefined} openNow={open} hoursText={hoursText} phone={contact.phone} hours={`${t12(hours.open)} – ${t12(hours.close)}`} physicalOpen={store.physicalStoreOpen} />
          <Ticker words={names} />
        </div>
      );
    },
    featured: () => {
      const s = sections.find((x) => x.key === "featured")!;
      return (
        <section key="featured" className="mx-auto max-w-6xl px-5 py-20">
          <Reveal><p className="eyebrow">{s.body.subtitle}</p>
            <h2 className="mt-2 font-display text-4xl font-black sm:text-5xl"><Words text={s.title} /></h2></Reveal>
          {picks.length === 0 ? <p className="mt-8 text-cream/60">Our menu is being prepared.</p> : (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {picks.map((p, i) => <Reveal key={p.id} delay={i * 0.06}><ProductCard p={{ id: p.id, name: p.name, description: p.description, basePrice: p.basePrice, imageUrl: p.imageUrl, bestSeller: p.bestSeller, featured: p.featured }} /></Reveal>)}
            </div>
          )}
          <div className="mt-10 text-center"><Link href={s.body.ctaHref || "/menu"} className="btn-ghost">{s.body.ctaLabel || "See full menu"}</Link></div>
        </section>
      );
    },
    process: () => {
      const s = sections.find((x) => x.key === "process")!;
      return <ScrollStory key="process" icon={brand.logoIconUrl} videoUrl={s.body.videoUrl || undefined} title={s.title} />;
    },
    story: () => {
      const s = sections.find((x) => x.key === "story")!;
      return (
        <section key="story" className="mx-auto max-w-4xl px-5 py-24 text-center">
          <Reveal><p className="eyebrow">{s.body.subtitle}</p></Reveal>
          <h2 className="mt-3 font-display text-4xl font-black leading-tight sm:text-6xl"><Words text={s.title} /></h2>
          <Reveal delay={0.2}><p className="mx-auto mt-6 max-w-2xl text-lg text-cream/70">{s.body.text}</p>
            {s.body.ctaHref && <Link href={s.body.ctaHref} className="btn-ghost mt-8">{s.body.ctaLabel}</Link>}</Reveal>
        </section>
      );
    },
    offer: () => {
      const s = sections.find((x) => x.key === "offer")!;
      return (
        <section key="offer" className="mx-auto max-w-5xl px-5">
          <Reveal>
            <div className="dark-section rounded-[2rem] px-8 py-14 text-center">
              <p className="eyebrow">{s.body.subtitle}</p>
              <h2 className="mx-auto mt-3 max-w-2xl font-display text-3xl font-black sm:text-4xl">{s.body.text}</h2>
              {s.body.ctaHref && <Link href={s.body.ctaHref} className="btn-gold mt-8">{s.body.ctaLabel}</Link>}
            </div>
          </Reveal>
        </section>
      );
    },
    location: () => (
      <section key="location" className="mx-auto mt-24 grid max-w-5xl gap-6 px-5 sm:grid-cols-3">
        <Reveal className="glass rounded-3xl p-7"><p className="eyebrow">Hours</p><p className="mt-3 font-display text-2xl font-bold">{t12(hours.open)} to {t12(hours.close)}</p><p className="mt-1 text-sm text-cream/60">Pakistan time</p></Reveal>
        <Reveal delay={0.08} className="glass rounded-3xl p-7"><p className="eyebrow">Where</p><p className="mt-3 font-display text-2xl font-bold">{store.physicalStoreOpen ? "Visit us" : "Online only"}</p><p className="mt-1 text-sm text-cream/60">{store.physicalStoreOpen ? contact.address : "Our physical store is coming soon."}</p></Reveal>
        <Reveal delay={0.16} className="glass rounded-3xl p-7"><p className="eyebrow">Talk to us</p><p className="mt-3 font-display text-2xl font-bold">{contact.phone}</p>
          <p className="mt-1 text-sm"><a className="underline" href={waLink(contact)} target="_blank" rel="noopener noreferrer">WhatsApp</a> · <a className="underline" href={brand.instagram} target="_blank" rel="noopener noreferrer">Instagram</a></p></Reveal>
      </section>
    ),
  };

  const latest = await db.post.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" }, take: 3 });
  const journal = latest.length > 0 && (
    <section key="journal" className="mx-auto mt-24 max-w-6xl px-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">The journal</p><h2 className="mt-2 font-display text-4xl font-black sm:text-5xl">Fresh from the blog.</h2></div>
        <Link href="/blog" className="btn-ghost">All posts</Link>
      </div>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{latest.map((p) => <PostCard key={p.id} p={p} icon={brand.logoIconUrl} />)}</div>
    </section>
  );
  const out = sections.map((s) => render[s.key]?.() ?? null);
  const at = sections.findIndex((s) => s.key === "location");
  if (journal) out.splice(at < 0 ? out.length : at, 0, journal);
  return <>{out}</>;
}
