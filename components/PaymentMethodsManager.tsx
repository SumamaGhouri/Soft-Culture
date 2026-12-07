"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type M = { id: string; name: string; type: string; enabled: boolean; accountTitle: string | null; accountNumber: string | null; instructions: string; feeFlat: number; isCard: boolean; gatewayConfigured: boolean };

const TYPES = [
  { v: "WALLET_MANUAL", l: "Mobile wallet / app transfer (JazzCash, Easypaisa, Raast, NayaPay, SadaPay...)" },
  { v: "BANK_TRANSFER", l: "Bank transfer" },
  { v: "CASH_ON_DELIVERY", l: "Cash on delivery" },
  { v: "CASH_AT_PICKUP", l: "Cash at pickup" },
  { v: "GATEWAY", l: "Card / online gateway (needs merchant keys)" },
];

export default function PaymentMethodsManager({ methods }: { methods: M[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: "", type: "WALLET_MANUAL", accountTitle: "", accountNumber: "", instructions: "", feeFlat: "0", provider: "", merchantId: "", apiKey: "", webhookSecret: "" });

  async function api(url: string, method: string, body?: unknown) {
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error ?? "Failed");
    return d;
  }

  async function add(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    const gateway = f.type === "GATEWAY";
    try {
      await api("/api/payment-methods", "POST", {
        name: f.name, type: f.type,
        accountTitle: f.accountTitle || undefined, accountNumber: f.accountNumber || undefined,
        instructions: f.instructions, feeFlat: Number(f.feeFlat) || 0,
        requiresProof: f.type === "WALLET_MANUAL" || f.type === "BANK_TRANSFER",
        isCard: gateway, gatewayProvider: gateway ? f.provider || undefined : undefined,
        secrets: gateway ? Object.fromEntries(Object.entries({ merchantId: f.merchantId, apiKey: f.apiKey, webhookSecret: f.webhookSecret }).filter(([, v]) => v)) : undefined,
      });
      setF({ ...f, name: "", accountTitle: "", accountNumber: "", instructions: "", merchantId: "", apiKey: "", webhookSecret: "" });
      setMsg("Payment method added."); router.refresh();
    } catch (err: any) { setMsg(err.message); } finally { setBusy(false); }
  }

  async function patch(id: string, data: object) {
    try { await api(`/api/payment-methods/${id}`, "PATCH", data); router.refresh(); } catch (err: any) { setMsg(err.message); }
  }
  async function remove(id: string) {
    if (!confirm("Delete this payment method? If it has past payments it will be disabled instead.")) return;
    try { await api(`/api/payment-methods/${id}`, "DELETE"); router.refresh(); } catch (err: any) { setMsg(err.message); }
  }

  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-4xl font-black gold-text">Payment methods</h1>
      <p className="mt-2 text-sm text-cream/60">The JazzCash, Easypaisa and bank entries are samples. Edit them with your real account details. Cards stay hidden until a card merchant is added.</p>
      {msg && <p role="status" className="mt-4 text-sm text-gold-light">{msg}</p>}

      <ul className="mt-6 space-y-3">
        {methods.map((m) => (
          <li key={m.id} className="glass rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">{m.name} {m.isCard && <span className="text-xs text-gold">({m.gatewayConfigured ? "gateway configured" : "no keys, hidden"})</span>}</p>
                <p className="text-xs text-cream/50">{m.type}</p>
              </div>
              <div className="flex gap-2">
                <button className="btn-ghost !py-2 !px-4" onClick={() => patch(m.id, { enabled: !m.enabled })}>{m.enabled ? "Disable" : "Enable"}</button>
                <button className="btn-ghost !py-2 !px-4" onClick={() => remove(m.id)}>Delete</button>
              </div>
            </div>
            {(m.type === "WALLET_MANUAL" || m.type === "BANK_TRANSFER") && (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <input className="input" defaultValue={m.accountTitle ?? ""} placeholder="Account title" onBlur={(e) => e.target.value !== (m.accountTitle ?? "") && patch(m.id, { accountTitle: e.target.value })} />
                <input className="input" defaultValue={m.accountNumber ?? ""} placeholder="Account / wallet number" onBlur={(e) => e.target.value !== (m.accountNumber ?? "") && patch(m.id, { accountNumber: e.target.value })} />
              </div>
            )}
          </li>
        ))}
      </ul>

      <form onSubmit={add} className="glass mt-10 space-y-3 rounded-2xl p-6">
        <h2 className="font-display text-xl font-bold">Add a payment method / merchant</h2>
        <input className="input" required placeholder="Name shown to customers (e.g. NayaPay)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
          {TYPES.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
        </select>
        {(f.type === "WALLET_MANUAL" || f.type === "BANK_TRANSFER") && (
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="input" placeholder="Account title" value={f.accountTitle} onChange={(e) => setF({ ...f, accountTitle: e.target.value })} />
            <input className="input" placeholder="Account / wallet number" value={f.accountNumber} onChange={(e) => setF({ ...f, accountNumber: e.target.value })} />
          </div>
        )}
        {f.type === "GATEWAY" && (
          <div className="space-y-3 rounded-xl border border-gold/30 p-4">
            <p className="text-xs text-cream/60">Enter keys from your merchant account (e.g. Safepay). They are encrypted on the server. The card option appears at checkout only after keys are saved. The live gateway connection is built in a later phase.</p>
            <input className="input" placeholder="Provider (e.g. Safepay)" value={f.provider} onChange={(e) => setF({ ...f, provider: e.target.value })} />
            <input className="input" placeholder="Merchant ID" value={f.merchantId} onChange={(e) => setF({ ...f, merchantId: e.target.value })} />
            <input className="input" type="password" autoComplete="off" placeholder="API key / secret" value={f.apiKey} onChange={(e) => setF({ ...f, apiKey: e.target.value })} />
            <input className="input" type="password" autoComplete="off" placeholder="Webhook secret" value={f.webhookSecret} onChange={(e) => setF({ ...f, webhookSecret: e.target.value })} />
          </div>
        )}
        <textarea className="input" rows={2} placeholder="Instructions shown to customers" value={f.instructions} onChange={(e) => setF({ ...f, instructions: e.target.value })} />
        <input className="input" type="number" min={0} placeholder="Extra fee in Rs (optional)" value={f.feeFlat} onChange={(e) => setF({ ...f, feeFlat: e.target.value })} />
        <button className="btn-gold" disabled={busy}>{busy ? "Saving…" : "Add method"}</button>
      </form>
    </div>
  );
}
