"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { readCart, writeCart, type CartItem } from "@/lib/cart";

type Zone = { id: string; name: string; fee: number; minOrder: number; etaMinutes: number };
type Method = { id: string; name: string; type: string; accountTitle: string | null; accountNumber: string | null; instructions: string; requiresProof: boolean; feeFlat: number };
type Quote = { ok: true; lines: { lineTotal: number }[]; totals: { subtotal: number; discount: number; deliveryFee: number; paymentFee: number; tax: number; total: number }; couponCode?: string; couponError?: string; etaMinutes?: number } | { ok: false; error: string };

export default function CheckoutClient({ zones, methods, open, hoursText, whatsapp }: { zones: Zone[]; methods: Method[]; open: boolean; hoursText: string; whatsapp: string }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [type, setType] = useState<"DELIVERY" | "PICKUP">("DELIVERY");
  const [zoneId, setZoneId] = useState(zones[0]?.id ?? "");
  const [methodId, setMethodId] = useState("");
  const [coupon, setCoupon] = useState("");
  const [appliedCoupon, setApplied] = useState("");
  const [f, setF] = useState({ name: "", phone: "", address: "", note: "", txnRef: "", sender: "" });
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ number: number; total: number; method?: Method; phone: string } | null>(null);
  const [idem] = useState(() => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `k${Date.now()}${Math.random()}`));

  useEffect(() => { setCart(readCart()); setReady(true); }, []);

  const allowed = methods.filter((m) => (m.type === "CASH_ON_DELIVERY" ? type === "DELIVERY" : m.type === "CASH_AT_PICKUP" ? type === "PICKUP" : true));
  useEffect(() => { if (!allowed.find((m) => m.id === methodId)) setMethodId(allowed[0]?.id ?? ""); }, [type]); // eslint-disable-line react-hooks/exhaustive-deps
  const method = allowed.find((m) => m.id === methodId);

  const items = useMemo(() => cart.map((i) => ({ productId: i.productId, qty: i.qty, optionIds: i.optionIds })), [cart]);

  // Trusted totals from the server, refreshed whenever anything that affects the price changes.
  useEffect(() => {
    if (!cart.length) { setQuote(null); return; }
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch("/api/quote", {
          method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal,
          body: JSON.stringify({ type, items, zoneId: type === "DELIVERY" ? zoneId : undefined, couponCode: appliedCoupon || undefined, paymentMethodId: methodId || undefined }),
        });
        setQuote(await r.json());
      } catch { /* aborted or offline */ }
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [items, type, zoneId, appliedCoupon, methodId, cart.length]);

  const setQty = (key: string, d: number) => {
    const next = cart.map((i) => (i.key === key ? { ...i, qty: Math.max(0, Math.min(50, i.qty + d)) } : i)).filter((i) => i.qty > 0);
    setCart(next); writeCart(next);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: idem, type, name: f.name, phone: f.phone,
          address: type === "DELIVERY" ? f.address : undefined, note: f.note || undefined,
          zoneId: type === "DELIVERY" ? zoneId : undefined, couponCode: appliedCoupon || undefined,
          paymentMethodId: methodId, txnRef: f.txnRef || undefined, senderNumber: f.sender || undefined,
          items, // ids and quantities only: the server prices everything
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Could not place order"); return; }
      writeCart([]); setCart([]); setDone({ number: data.number, total: data.total, method, phone: f.phone });
    } catch { setError("Network problem. Please try again."); }
    finally { setBusy(false); }
  }

  if (done) {
    const msg = `Hi! I placed order #${done.number} (Rs ${done.total}).`;
    return (
      <div className="mx-auto max-w-lg px-5 py-24 text-center">
        <p className="eyebrow">Thank you</p>
        <h1 className="mt-2 font-display text-4xl font-black gold-text">Order received</h1>
        <p className="mt-4">Your order number is <b>#{done.number}</b>. Total <b>Rs {done.total}</b>.</p>
        {done.method?.requiresProof && <p className="mt-2 text-cream/70">We will confirm your payment after checking the transaction ID.</p>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={`/track?n=${done.number}&p=${encodeURIComponent(done.phone)}`} className="btn-gold">Track order</Link>
          <a className="btn-ghost" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer">WhatsApp us</a>
        </div>
      </div>
    );
  }

  if (ready && cart.length === 0) return (
    <div className="mx-auto max-w-lg px-5 py-24 text-center">
      <h1 className="font-display text-3xl font-black">Your cart is empty</h1>
      <p className="mt-2 text-cream/60">Pick something from the menu to get started.</p>
      <Link href="/menu" className="btn-gold mt-8">Browse menu</Link>
    </div>
  );

  const q = quote?.ok ? quote : null;
  return (
    <form onSubmit={submit} className="mx-auto grid max-w-5xl gap-8 px-5 py-10 lg:grid-cols-[1.3fr_1fr]">
      <div className="space-y-6">
        <h1 className="font-display text-4xl font-black gold-text">Checkout</h1>
        {!open && <p role="status" className="rounded-xl border border-gold/50 p-4 text-sm">We are closed right now. Orders are taken {hoursText} (Pakistan time). You can fill in your cart and order when we open.</p>}
        <div className="flex gap-3" role="group" aria-label="Order type">
          {(["DELIVERY", "PICKUP"] as const).map((t) => <button type="button" key={t} className="chip" data-on={type === t} onClick={() => setType(t)}>{t === "DELIVERY" ? "Delivery" : "Pickup"}</button>)}
        </div>
        <input className="input" placeholder="Full name" aria-label="Full name" required autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className="input" placeholder="Phone (e.g. 03XXXXXXXXX)" aria-label="Phone" required inputMode="tel" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        {type === "DELIVERY" && (
          <>
            {zones.length === 0 ? <p className="text-sm text-red-700">Delivery is not set up yet. Please choose pickup.</p> : (
              <select className="input" aria-label="Delivery area" value={zoneId} onChange={(e) => setZoneId(e.target.value)} required>
                {zones.map((z) => <option key={z.id} value={z.id}>{z.name} (Rs {z.fee}, about {z.etaMinutes} min)</option>)}
              </select>
            )}
            <textarea className="input" placeholder="Delivery address" aria-label="Delivery address" required rows={2} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
          </>
        )}
        <input className="input" placeholder="Note for us (optional)" aria-label="Note" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />

        <div>
          <h2 className="font-display text-xl font-bold">Payment</h2>
          <p className="mt-1 text-xs text-cream/60">Card payments are not available yet. Pay in cash or by local app transfer.</p>
          {allowed.length === 0 && <p className="mt-3 text-sm text-red-700">No payment method is available right now.</p>}
          <div className="mt-3 space-y-2">
            {allowed.map((m) => (
              <label key={m.id} className={`glass block cursor-pointer rounded-xl p-4 ${methodId === m.id ? "!border-gold ring-1 ring-gold" : ""}`}>
                <input type="radio" name="pm" className="mr-3 accent-[#91742b]" checked={methodId === m.id} onChange={() => setMethodId(m.id)} />
                {m.name}{m.feeFlat ? ` (+Rs ${m.feeFlat})` : ""}
              </label>
            ))}
          </div>
          {method && (method.instructions || method.accountNumber) && (
            <div className="mt-3 rounded-xl border border-gold/40 p-4 text-sm">
              {method.accountTitle && <p>Account title: <b>{method.accountTitle}</b></p>}
              {method.accountNumber && <p>Account / number: <b>{method.accountNumber}</b></p>}
              <p className="mt-1 text-cream/70">{method.instructions}</p>
            </div>
          )}
          {method?.requiresProof && (
            <div className="mt-3 space-y-3">
              <input className="input" placeholder="Transaction ID" aria-label="Transaction ID" required value={f.txnRef} onChange={(e) => setF({ ...f, txnRef: e.target.value })} />
              <input className="input" placeholder="Number you paid from (optional)" aria-label="Number you paid from" value={f.sender} onChange={(e) => setF({ ...f, sender: e.target.value })} />
            </div>
          )}
        </div>
      </div>

      <aside className="glass h-fit rounded-3xl p-6 lg:sticky lg:top-24">
        <h2 className="font-display text-xl font-bold">Your order</h2>
        <ul className="mt-4 space-y-4">
          {cart.map((i, idx) => (
            <li key={i.key} className="text-sm">
              <div className="flex justify-between gap-3"><span>{i.name}</span><span>Rs {q?.lines[idx]?.lineTotal ?? i.unitPreview * i.qty}</span></div>
              <p className="text-xs text-cream/50">{i.optionLabels.join(", ")}</p>
              <div className="mt-1 flex items-center gap-2">
                <button type="button" aria-label={`Decrease ${i.name}`} onClick={() => setQty(i.key, -1)} className="btn-ghost !px-3 !py-1">−</button>
                <span aria-live="polite">{i.qty}</span>
                <button type="button" aria-label={`Increase ${i.name}`} onClick={() => setQty(i.key, 1)} className="btn-ghost !px-3 !py-1">+</button>
                <button type="button" onClick={() => setQty(i.key, -99)} className="ml-auto text-xs underline">Remove</button>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex gap-2">
          <input className="input !py-2" placeholder="Coupon code" aria-label="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
          <button type="button" className="btn-ghost !px-4 !py-2" onClick={() => setApplied(coupon.trim())}>Apply</button>
        </div>
        {quote?.ok && quote.couponError && <p className="mt-2 text-xs text-red-700">{quote.couponError}</p>}
        {q?.couponCode && <p className="mt-2 text-xs text-gold">Coupon {q.couponCode} applied.</p>}

        <dl className="mt-5 space-y-1 border-t border-gold/30 pt-4 text-sm">
          {q ? (
            <>
              <div className="flex justify-between"><dt>Subtotal</dt><dd>Rs {q.totals.subtotal}</dd></div>
              {q.totals.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>− Rs {q.totals.discount}</dd></div>}
              {type === "DELIVERY" && <div className="flex justify-between"><dt>Delivery</dt><dd>{q.totals.deliveryFee ? `Rs ${q.totals.deliveryFee}` : "Free"}</dd></div>}
              {q.totals.paymentFee > 0 && <div className="flex justify-between"><dt>Payment fee</dt><dd>Rs {q.totals.paymentFee}</dd></div>}
              {q.totals.tax > 0 && <div className="flex justify-between"><dt>Tax</dt><dd>Rs {q.totals.tax}</dd></div>}
              <div className="flex justify-between text-lg font-bold text-gold"><dt>Total</dt><dd>Rs {q.totals.total}</dd></div>
              {q.etaMinutes && <p className="pt-1 text-xs text-cream/60">Estimated delivery: about {q.etaMinutes} minutes.</p>}
            </>
          ) : quote && !quote.ok ? <p role="alert" className="text-red-700">{quote.error}</p> : <p className="text-cream/60">Calculating…</p>}
        </dl>
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        <button className="btn-gold mt-5 w-full" disabled={busy || !methodId || !open || !q}>{busy ? "Placing order…" : "Place order"}</button>
      </aside>
    </form>
  );
}
