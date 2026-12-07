"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";

export default function AdminNav({ items, user, role, logo }: { items: { href: string; label: string }[]; user: string; role: string; logo: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const list = (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      {items.map((i) => {
        const on = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
        return <Link key={i.href} href={i.href} onClick={() => setOpen(false)} aria-current={on ? "page" : undefined}
          className={`rounded-xl px-4 py-2 text-sm ${on ? "bg-gold-light font-semibold text-[#0d0b09]" : "hover:bg-gold-light/20"}`}>{i.label}</Link>;
      })}
    </nav>
  );
  return (
    <>
      <div className="no-print flex items-center justify-between border-b border-gold/30 px-4 py-3 md:hidden">
        <img src={logo} alt="Soft Culture" className="h-8 w-auto" />
        <button className="btn-ghost !px-4 !py-2" aria-expanded={open} onClick={() => setOpen(!open)}>Menu</button>
      </div>
      {open && <div className="no-print border-b border-gold/30 p-4 md:hidden">{list}</div>}
      <aside className="no-print hidden w-60 shrink-0 border-r border-gold/30 p-5 md:block">
        <div className="sticky top-5">
          <img src={logo} alt="Soft Culture" className="h-9 w-auto" />
          <p className="mt-5 text-sm font-semibold">{user}</p>
          <p className="mb-5 text-xs text-cream/60">{role}</p>
          {list}
          <button className="btn-ghost mt-6 w-full !py-2" onClick={() => signOut({ callbackUrl: "/admin/login" })}>Sign out</button>
        </div>
      </aside>
    </>
  );
}
