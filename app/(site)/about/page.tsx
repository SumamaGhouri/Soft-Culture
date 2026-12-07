import type { Metadata } from "next";
import Link from "next/link";
import { getSettings, getContent } from "@/lib/settings";
import { mergeContent } from "@/lib/content-defaults";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "About" };

export default async function About() {
  const [{ brand, store }, rows] = await Promise.all([getSettings(), getContent()]);
  const story = mergeContent(rows).find((s) => s.key === "story");
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 text-center">
      <span className="logo-plate mx-auto !px-8 !py-6"><img src={brand.logoUrl} alt={brand.name} className="h-auto w-72" /></span>
      <h1 className="mt-10 font-display text-4xl font-black">{story?.title}</h1>
      <p className="mt-5 text-lg text-cream/70">{story?.body.text}</p>
      <p className="mt-4 text-cream/70">{brand.description}</p>
      <p className="mt-4 text-cream/70">{store.physicalStoreOpen ? "Visit us in store or order online." : "We are online only for now. Our physical store is coming soon."}</p>
      <Link href="/menu" className="btn-gold mt-8">Explore the menu</Link>
    </div>
  );
}
