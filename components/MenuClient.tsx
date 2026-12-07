"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { readCart, writeCart, useCartCount } from "@/lib/cart";
import { ProductImage } from "./ProductCard";
import { DrinkViewer } from "./DrinkPhoto";
import Tilt from "./Tilt";

type Opt = { id: string; name: string; extra: number; isDefault: boolean };
type Group = { id: string; name: string; required: boolean; min: number; max: number; options: Opt[] };
type Product = { id: string; name: string; description: string; basePrice: number; imageUrl: string | null; prepMinutes: number; allergens: string[]; bestSeller: boolean; featured: boolean; groups: Group[] };
type Cat = { id: string; name: string; products: Product[] };

const defaults = (p: Product) => {
  const s: Record<string, string[]> = {};
  for (const g of p.groups) s[g.id] = g.options.filter((o) => o.isDefault).slice(0, g.max).map((o) => o.id);
  return s;
};

export default function MenuClient({ categories }: { categories: Cat[] }) {
  const count = useCartCount();
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [active, setActive] = useState<Product | null>(null);
  const [sel, setSel] = useState<Record<string, string[]>>({});
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const open = (p: Product) => { setActive(p); setSel(defaults(p)); setQty(1); setAdded(false); };
  // Cards on the homepage link here with ?p=<id>.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("p");
    const found = categories.flatMap((c) => c.products).find((p) => p.id === id);
    if (found) open(found);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setActive(null);
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Live price preview only. The server re-prices everything from the database at checkout.
  const unit = useMemo(() => {
    if (!active) return 0;
    let t = active.basePrice;
    for (const g of active.groups) for (const o of g.options) if (sel[g.id]?.includes(o.id)) t += o.extra;
    return t;
  }, [active, sel]);
  const problem = useMemo(() => {
    if (!active) return "";
    for (const g of active.groups) if ((sel[g.id]?.length ?? 0) < g.min) return `Choose ${g.name}`;
    return "";
  }, [active, sel]);

  const toggle = (g: Group, id: string) => setSel((s) => {
    const cur = s[g.id] ?? [];
    if (g.max === 1) return { ...s, [g.id]: [id] };
    if (cur.includes(id)) return { ...s, [g.id]: cur.filter((x) => x !== id) };
    return cur.length >= g.max ? s : { ...s, [g.id]: [...cur, id] };
  });

  const add = () => {
    if (!active || problem) return;
    const optionIds = Object.values(sel).flat();
    const labels = active.groups.flatMap((g) => g.options.filter((o) => sel[g.id]?.includes(o.id)).map((o) => o.name));
    const cart = readCart();
    const key = active.id + "|" + [...optionIds].sort().join(",");
    const ex = cart.find((c) => c.key === key);
    if (ex) ex.qty = Math.min(50, ex.qty + qty);
    else cart.push({ key, productId: active.id, name: active.name, qty, optionIds, optionLabels: labels, unitPreview: unit });
    writeCart(cart);
    setAdded(true);
  };

  const needle = q.trim().toLowerCase();
  const shown = categories
    .filter((c) => cat === "all" || c.id === cat)
    .map((c) => ({ ...c, products: c.products.filter((p) => !needle || (p.name + " " + p.description).toLowerCase().includes(needle)) }))
    .filter((c) => c.products.length);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-5xl font-black gold-text">Menu</h1>
        <Link href="/checkout" className="btn-gold">Cart ({count})</Link>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        <button className="chip" data-on={cat === "all"} onClick={() => setCat("all")}>All</button>
        {categories.map((c) => <button key={c.id} className="chip" data-on={cat === c.id} onClick={() => setCat(c.id)}>{c.name}</button>)}
        <input className="input !w-full sm:!ml-auto sm:!w-56" placeholder="Search the menu" aria-label="Search the menu" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {categories.every((c) => c.products.length === 0) && <p className="mt-12 text-cream/60">The menu is being prepared. Please check back soon.</p>}
      {categories.some((c) => c.products.length) && shown.length === 0 && <p className="mt-12 text-cream/60">Nothing matches your search.</p>}

      {shown.map((c) => (
        <section key={c.id} className="mt-12">
          <h2 className="font-display text-2xl font-extrabold">{c.name}</h2>
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {c.products.map((p, i) => (
              <Tilt key={p.id} index={i} className="h-full"><button onClick={() => open(p)} className="group glass h-full w-full overflow-hidden rounded-3xl text-left transition hover:-translate-y-1">
                <div className="aspect-[4/3] overflow-hidden"><ProductImage src={p.imageUrl} alt={p.name} category={c.name} /></div>
                <div className="p-5">
                  {(p.bestSeller || p.featured) && <p className="eyebrow">{p.bestSeller ? "Best seller" : "Featured"}</p>}
                  <p className="font-display text-xl font-bold">{p.name}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-cream/60">{p.description}</p>
                  <div className="mt-3 flex items-center justify-between"><p className="font-semibold text-gold">from Rs {p.basePrice}</p><span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-full bg-[#0d0b09] text-lg text-[#f6f0e6] transition duration-300 group-hover:rotate-90 group-hover:bg-gold group-hover:text-[#0d0b09]">+</span></div>
                </div>
              </button></Tilt>
            ))}
          </div>
        </section>
      ))}

      <AnimatePresence>
        {active && (
          <motion.div data-lenis-prevent className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" role="dialog" aria-modal="true" aria-label={active.name}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setActive(null)}>
            <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
              className="max-h-[92vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl bg-[rgb(var(--c-espresso))] shadow-2xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
              {active.imageUrl
                ? <img src={active.imageUrl} alt={active.name} className="h-60 w-full object-cover" />
                : <DrinkViewer name={active.name} category={categories.find((c) => c.products.some((p) => p.id === active.id))?.name} />}
              <div className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-black">{active.name}</h3>
                  <p className="mt-1 text-sm text-cream/60">{active.description}</p>
                  <p className="mt-1 text-xs text-cream/50">About {active.prepMinutes} min{active.allergens.length ? ` · Contains: ${active.allergens.join(", ")}` : ""}</p>
                </div>
                <button onClick={() => setActive(null)} aria-label="Close" className="text-3xl leading-none">×</button>
              </div>
              {active.groups.map((g) => (
                <fieldset key={g.id} className="mt-5">
                  <legend className="eyebrow">{g.name}{g.required ? " (required)" : g.max > 1 ? ` (up to ${g.max})` : ""}</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {g.options.map((o) => (
                      <button key={o.id} type="button" className="chip" data-on={!!sel[g.id]?.includes(o.id)} aria-pressed={!!sel[g.id]?.includes(o.id)} onClick={() => toggle(g, o.id)}>
                        {o.name}{o.extra ? ` +${o.extra}` : ""}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
              <div className="mt-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button className="btn-ghost !px-4 !py-2" aria-label="Decrease quantity" onClick={() => setQty((x) => Math.max(1, x - 1))}>−</button>
                  <span className="w-6 text-center" aria-live="polite">{qty}</span>
                  <button className="btn-ghost !px-4 !py-2" aria-label="Increase quantity" onClick={() => setQty((x) => Math.min(50, x + 1))}>+</button>
                </div>
                <p className="font-display text-2xl font-black text-gold">Rs {unit * qty}</p>
              </div>
              {problem && <p className="mt-3 text-sm text-red-700">{problem}</p>}
              <button className="btn-gold mt-5 w-full" disabled={!!problem} onClick={add}>Add to cart</button>
              {added && <p className="mt-3 text-center text-sm text-gold">Added. <Link href="/checkout" className="font-semibold underline">Go to cart</Link> or keep browsing.</p>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
