import Link from "next/link";
import { fmt } from "@/lib/settings";
import { DrinkPhoto } from "./DrinkPhoto";
import Tilt from "./Tilt";

export type CardProduct = { id: string; name: string; description: string; basePrice: number; imageUrl: string | null; bestSeller?: boolean; featured?: boolean };

/** Uses the uploaded photo when there is one, otherwise a 3D drink picked from the product name. */
export function ProductImage({ src, alt, category, icon = "/brand/logo-icon-black.png" }: { src: string | null; alt: string; category?: string; icon?: string }) {
  if (src) return <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />;
  return <DrinkPhoto name={alt} category={category} icon={icon} />;
}

export default function ProductCard({ p, index = 0 }: { p: CardProduct; index?: number }) {
  return (
    <Tilt index={index} className="h-full">
    <Link href={`/menu?p=${p.id}`} className="group glass block overflow-hidden rounded-3xl transition hover:-translate-y-1">
      <div className="aspect-[4/3] overflow-hidden"><ProductImage src={p.imageUrl} alt={p.name} /></div>
      <div className="p-5">
        <p className="eyebrow">{p.bestSeller ? "Best seller" : p.featured ? "Featured" : "Menu"}</p>
        <h3 className="mt-1 font-display text-xl font-bold">{p.name}</h3>
        {p.description && <p className="mt-1 line-clamp-2 text-sm text-cream/60">{p.description}</p>}
        <div className="mt-3 flex items-center justify-between"><p className="font-semibold text-gold">from {fmt(p.basePrice)}</p><span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-full bg-[#0d0b09] text-lg text-[#f6f0e6] transition duration-300 group-hover:rotate-90 group-hover:bg-gold group-hover:text-[#0d0b09]">+</span></div>
      </div>
    </Link>
    </Tilt>
  );
}
