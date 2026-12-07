"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";

export default function LoginForm({ logo }: { logo: string }) {
  const [username, setU] = useState("");
  const [password, setP] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const r = await signIn("credentials", { username, password, redirect: false });
    setBusy(false);
    if (r?.ok) window.location.href = "/admin";
    else setError("Incorrect username or password.");
  }
  return (
    <div className="mx-auto flex min-h-screen max-w-sm items-center px-5">
      <form onSubmit={submit} className="glass w-full space-y-4 rounded-3xl p-8">
        <img src={logo} alt="Soft Culture" className="mx-auto h-auto w-44" />
        <h1 className="text-center font-display text-xl font-bold">Admin sign in</h1>
        <label className="block text-sm">Username
          <input className="input mt-1" autoComplete="username" required value={username} onChange={(e) => setU(e.target.value)} />
        </label>
        <label className="block text-sm">Password
          <input className="input mt-1" type="password" autoComplete="current-password" required value={password} onChange={(e) => setP(e.target.value)} />
        </label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button className="btn-gold w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}
