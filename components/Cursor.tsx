"use client";
import { useEffect, useRef } from "react";

/** Gold ring that follows the mouse on desktop. The normal cursor stays visible. */
export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
    const move = (e: MouseEvent) => { x = e.clientX; y = e.clientY; el.style.opacity = "1"; };
    const over = (e: MouseEvent) => {
      el.dataset.hover = (e.target as HTMLElement)?.closest?.("a,button,input,select,textarea,label,[role=button]") ? "1" : "0";
    };
    const loop = () => { cx += (x - cx) * 0.2; cy += (y - cy) * 0.2; el.style.transform = `translate(${cx}px,${cy}px)`; raf = requestAnimationFrame(loop); };
    window.addEventListener("mousemove", move); window.addEventListener("mouseover", over);
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("mousemove", move); window.removeEventListener("mouseover", over); };
  }, []);
  return <div ref={ref} className="sc-cursor" aria-hidden="true"><div /></div>;
}
