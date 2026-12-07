"use client";
import { useCallback, useEffect, useState } from "react";

type Order = { number: number; status: string; type: string; total: number; createdAt: string; items: { name: string; qty: number; options: string[] }[]; payment: { method: string; status: string } | null };
const FLOW = ["RECEIVED", "CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "DELIVERED"];
const LABEL: Record<string, string> = { RECEIVED: "Received", CONFIRMED: "Confirmed", PREPARING: "Preparing", READY: "Ready", OUT_FOR_DELIVERY: "Out for delivery", DELIVERED: "Delivered", CANCELLED: "Cancelled" };
const PAY: Record<string, string> = { PENDING: "Pay on handover", AWAITING_VERIFICATION: "Waiting for us to verify", PAID: "Paid", FAILED: "Payment problem, we will contact you", REFUNDED: "Refunded" };

export default function TrackClient() {
  const [n, setN] = useState("");
  const [p, setP] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (num: string, phone: string, quiet = false) => {
    if (!quiet) { setBusy(true); setError(""); }
    try {
      const r = await fetch(`/api/track?n=${encodeURIComponent(num)}&p=${encodeURIComponent(phone)}`, { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) { if (!quiet) { setOrder(null); setError(d.error ?? "Could not load order"); } } else setOrder(d);
    } catch { if (!quiet) setError("Network problem. Please try again."); }
    finally { if (!quiet) setBusy(false); }
  }, []);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const a = q.get("n") ?? "", b = q.get("p") ?? "";
    setN(a); setP(b);
    if (a && b) load(a, b);
  }, [load]);
  useEffect(() => {
    if (!order || order.status === "DELIVERED" || order.status === "CANCELLED") return;
    const t = setInterval(() => load(n, p, true), 15000);
    return () => clearInterval(t);
  }, [order, n, p, load]);

  const flow = order?.type === "DELIVERY" ? FLOW : FLOW.filter((s) => s !== "OUT_FOR_DELIVERY");
  const idx = order ? flow.indexOf(order.status) : -1;

  return (
    <div className="mx-auto max-w-xl px-5 py-16">
      <h1 className="font-display text-4xl font-black gold-text">Track your order</h1>
      <form onSubmit={(e) => { e.preventDefault(); load(n, p); }} className="mt-6 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <input className="input" placeholder="Order number" aria-label="Order number" inputMode="numeric" required value={n} onChange={(e) => setN(e.target.value.replace(/\D/g, ""))} />
        <input className="input" placeholder="Phone used at checkout" aria-label="Phone" inputMode="tel" required value={p} onChange={(e) => setP(e.target.value)} />
        <button className="btn-gold" disabled={busy}>{busy ? "…" : "Track"}</button>
      </form>
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      {order && (
        <div className="glass mt-8 rounded-3xl p-6">
          <div className="flex items-baseline justify-between"><h2 className="font-display text-2xl font-bold">Order #{order.number}</h2><span className="badge">{LABEL[order.status]}</span></div>
          {order.status === "CANCELLED" ? <p className="mt-4 text-sm">This order was cancelled. Contact us on WhatsApp if you have questions.</p> : (
            <ol className="mt-6 space-y-3" aria-label="Order progress">
              {flow.map((s, i) => (
                <li key={s} className={`flex items-center gap-3 text-sm ${i <= idx ? "font-semibold" : "text-cream/40"}`}>
                  <span className={`h-3 w-3 rounded-full ${i <= idx ? "bg-gold-light" : "border border-cream/30"}`} />{LABEL[s]}{i === idx && <span className="text-xs text-gold"> · now</span>}
                </li>
              ))}
            </ol>
          )}
          <ul className="mt-6 space-y-2 border-t border-gold/30 pt-4 text-sm">
            {order.items.map((i, k) => <li key={k}>{i.qty} × {i.name}{i.options.length ? <span className="text-cream/50"> ({i.options.join(", ")})</span> : null}</li>)}
          </ul>
          <p className="mt-4 text-sm">Total <b>Rs {order.total}</b>{order.payment && <> · {order.payment.method}: {PAY[order.payment.status]}</>}</p>
        </div>
      )}
    </div>
  );
}
