"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { Result } from "@/lib/result";

type Action = (fd: FormData) => Promise<Result>;

/** A form that calls a server action, shows pending/success/error, then refreshes the page data. */
export function SaveForm({ action, children, className = "space-y-4", submitLabel = "Save", redirectTo, resetOnOk, secondary }: {
  action: Action; children: React.ReactNode; className?: string; submitLabel?: string; redirectTo?: string; resetOnOk?: boolean; secondary?: React.ReactNode;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        setMsg(null);
        start(async () => {
          try {
            const r = await action(fd);
            if (r.ok) {
              setMsg({ ok: true, text: r.message ?? "Saved." });
              if (resetOnOk) form.reset();
              if (redirectTo) router.push(redirectTo);
              router.refresh();
            } else setMsg({ ok: false, text: r.error });
          } catch { setMsg({ ok: false, text: "Something went wrong. Please try again." }); }
        });
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-gold" disabled={pending}>{pending ? "Saving…" : submitLabel}</button>
        {secondary}
        {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-gold" : "text-red-700"}`}>{msg.text}</p>}
      </div>
    </form>
  );
}

/** One-click server action (status change, delete, enable/disable...). */
export function ActionButton({ action, data, label, confirm: ask, className = "btn-ghost !px-4 !py-2", onDone }: {
  action: Action; data: Record<string, string>; label: string; confirm?: string; className?: string; onDone?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  return (
    <span className="inline-flex flex-col">
      <button type="button" className={className} disabled={pending} onClick={() => {
        if (ask && !window.confirm(ask)) return;
        const fd = new FormData();
        for (const [k, v] of Object.entries(data)) fd.set(k, v);
        setErr("");
        start(async () => {
          try { const r = await action(fd); if (!r.ok) setErr(r.error); else { router.refresh(); if (onDone) router.push(onDone); } }
          catch { setErr("Something went wrong."); }
        });
      }}>{pending ? "…" : label}</button>
      {err && <span role="alert" className="mt-1 text-xs text-red-700">{err}</span>}
    </span>
  );
}

/** Image URL field with optional upload (works once CLOUDINARY_URL is set on the server). */
export function ImageField({ name, defaultValue = "", label = "Image URL" }: { name: string; defaultValue?: string; label?: string }) {
  const [url, setUrl] = useState(defaultValue);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  async function upload(f: File) {
    setBusy(true); setNote("");
    const fd = new FormData(); fd.set("file", f);
    try {
      const r = await fetch("/api/upload", { method: "POST", body: fd });
      const d = await r.json();
      if (r.ok) { setUrl(d.url); setNote("Uploaded."); } else setNote(d.error ?? "Upload failed");
    } catch { setNote("Upload failed"); } finally { setBusy(false); }
  }
  return (
    <div>
      <div className="flex gap-2">
        <input className="input" name={name} aria-label={label} placeholder={label} value={url} onChange={(e) => setUrl(e.target.value)} />
        <button type="button" className="btn-ghost !px-4 !py-2" disabled={busy} onClick={() => file.current?.click()}>{busy ? "…" : "Upload"}</button>
        <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </div>
      {note && <p className="mt-1 text-xs text-cream/60">{note}</p>}
      {url && /^(https?:\/\/|\/)/.test(url) && <img src={url} alt="" className="mt-2 h-20 w-20 rounded-xl object-cover" />}
    </div>
  );
}

export function PrintButton() {
  return <button className="btn-gold no-print" onClick={() => window.print()}>Print receipt</button>;
}

/** Colour picker kept in sync with a hex text field (the text field is what gets saved). */
export function ColorField({ name, defaultValue }: { name: string; defaultValue: string }) {
  const [v, setV] = useState(defaultValue);
  return (
    <div className="flex items-center gap-2">
      <input type="color" className="h-10 w-12 cursor-pointer rounded border border-gold/40 bg-transparent" value={/^#[0-9a-fA-F]{6}$/.test(v) ? v : "#000000"} onChange={(e) => setV(e.target.value)} aria-label={`${name} picker`} />
      <input className="input" name={name} value={v} onChange={(e) => setV(e.target.value)} pattern="#[0-9a-fA-F]{6}" aria-label={name} />
    </div>
  );
}
