"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ActionButton } from "./forms";
import { updateOrderStatus } from "@/app/admin/actions";

type K = { id: string; number: number; status: string; type: string; note: string | null; createdAt: string; prep: number; items: { id: string; qty: number; name: string; options: string[] }[] };

/** Big, simple cards. Refreshes by itself every 8 seconds so new orders appear without touching anything. */
export default function KitchenBoard({ orders }: { orders: K[] }) {
  const router = useRouter();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const a = setInterval(() => router.refresh(), 8000);
    const b = setInterval(() => setNow(Date.now()), 15000);
    return () => { clearInterval(a); clearInterval(b); };
  }, [router]);

  if (orders.length === 0) return <p className="text-xl text-cream/60">No active orders. New orders appear here automatically.</p>;
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {orders.map((o) => {
        const mins = Math.max(0, Math.floor((now - new Date(o.createdAt).getTime()) / 60000));
        const late = mins > o.prep;
        return (
          <div key={o.id} className={`glass rounded-3xl p-6 ${o.status === "RECEIVED" ? "!border-gold ring-2 ring-gold-light" : ""}`}>
            <div className="flex items-baseline justify-between"><p className="font-display text-4xl font-black">#{o.number}</p><span className="badge">{o.status === "PREPARING" ? "Preparing" : o.status === "READY" ? "Ready" : o.status === "CONFIRMED" ? "Confirmed" : "New"}</span></div>
            <p className={`mt-1 text-sm ${late ? "font-bold text-red-700" : "text-cream/60"}`}>{mins} min ago · target {o.prep} min · {o.type}</p>
            <ul className="mt-4 space-y-3">
              {o.items.map((i) => (
                <li key={i.id}><p className="text-2xl font-bold">{i.qty} × {i.name}</p>{i.options.length > 0 && <p className="text-lg text-cream/70">{i.options.join(" · ")}</p>}</li>
              ))}
            </ul>
            {o.note && <p className="mt-3 rounded-xl border border-gold/50 p-2 text-lg">Note: {o.note}</p>}
            <div className="mt-5 flex gap-3">
              {o.status !== "PREPARING" && o.status !== "READY" && <ActionButton action={updateOrderStatus} data={{ orderId: o.id, status: "PREPARING" }} label="Start preparing" className="btn-gold !px-6 !py-3 !text-base" />}
              {o.status !== "READY" && <ActionButton action={updateOrderStatus} data={{ orderId: o.id, status: "READY" }} label="Mark ready" className="btn-ghost !px-6 !py-3 !text-base" />}
              {o.status === "READY" && <p className="text-lg font-semibold text-gold">Waiting for pickup / rider</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
