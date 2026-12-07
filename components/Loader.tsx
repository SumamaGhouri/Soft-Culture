"use client";
import { useEffect, useState } from "react";

/** Short branded intro, shown once per visit. It never blocks input and disappears by itself. */
export default function Loader({ icon }: { icon: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { if (sessionStorage.getItem("sc_intro")) return; sessionStorage.setItem("sc_intro", "1"); } catch { /* ignore */ }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), 1300);
    return () => clearTimeout(t);
  }, []);
  return (
    <div aria-hidden="true" className={`pointer-events-none fixed inset-0 z-[90] flex items-center justify-center bg-ink transition-opacity duration-700 ${show ? "opacity-100" : "opacity-0"}`}>
      {show && <img src={icon} alt="" className="h-28 w-auto animate-float" />}
    </div>
  );
}
