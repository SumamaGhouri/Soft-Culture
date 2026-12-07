"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useCartCount } from "@/lib/cart";

const LINKS = [
  { href: "/", label: "Home" }, { href: "/menu", label: "Menu" }, { href: "/about", label: "About" }, { href: "/blog", label: "Blog" },
  { href: "/track", label: "Track order" }, { href: "/contact", label: "Contact" },
];

const CartIcon = () => (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 4h2.4l2.2 11.2a1.5 1.5 0 0 0 1.5 1.2h8.2a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.1" /><circle cx="9.5" cy="20" r="1.3" /><circle cx="17" cy="20" r="1.3" /></svg>
);
const CartLink = ({ count }: { count: number }) => (
  <Link href="/checkout" aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`} className="relative grid h-11 w-11 place-items-center rounded-full transition hover:bg-gold/15 hover:text-gold">
    <CartIcon />
    {count > 0 && <span className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-[#0d0b09]">{count}</span>}
  </Link>
);

export default function Header({ name, logo }: { name: string; logo: string }) {
  const path = usePathname();
  const count = useCartCount();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    const f = () => setSolid(window.scrollY > 24);
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${solid || open ? "glass !border-x-0 !border-t-0" : ""}`}>
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3" aria-label="Main">
        <Link href="/" aria-label={`${name} home`} className="logo-plate"><img src={logo} alt={name} className="h-9 w-auto" /></Link>
        <div className="hidden items-center gap-7 text-xs font-semibold uppercase tracking-widest md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={path === l.href ? "text-gold" : "hover:text-gold"}>{l.label}</Link>
          ))}
          <Link href="/menu" className="btn-gold !px-5 !py-2">Order now</Link>
          <CartLink count={count} />
        </div>
        <div className="flex items-center gap-3 md:hidden">
          <CartLink count={count} />
          <button aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex h-10 w-10 flex-col items-center justify-center gap-1.5">
            <span className={`h-0.5 w-6 bg-cream transition ${open ? "translate-y-2 rotate-45" : ""}`} />
            <span className={`h-0.5 w-6 bg-cream transition ${open ? "opacity-0" : ""}`} />
            <span className={`h-0.5 w-6 bg-cream transition ${open ? "-translate-y-2 -rotate-45" : ""}`} />
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden md:hidden">
            <div className="flex flex-col gap-1 px-5 pb-6 pt-2 font-display text-3xl font-extrabold">
              {LINKS.map((l) => <Link key={l.href} href={l.href} className="py-2">{l.label}</Link>)}
              <Link href="/menu" className="btn-gold mt-4 !text-sm">Order now</Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
