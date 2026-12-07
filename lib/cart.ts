"use client";
import { useEffect, useState } from "react";

export type CartItem = { key: string; productId: string; name: string; qty: number; optionIds: string[]; optionLabels: string[]; unitPreview: number };

const KEY = "sc_cart_v1";

export function readCart(): CartItem[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
}
export function writeCart(items: CartItem[]) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage blocked: cart lives for this page only */ }
  window.dispatchEvent(new Event("sc-cart"));
}
export function useCartCount() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const f = () => setN(readCart().reduce((a, i) => a + i.qty, 0));
    f();
    window.addEventListener("sc-cart", f);
    window.addEventListener("storage", f);
    return () => { window.removeEventListener("sc-cart", f); window.removeEventListener("storage", f); };
  }, []);
  return n;
}
