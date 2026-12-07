"use client";
import { useEffect, useRef, useState } from "react";
import { build, makeStage, newR } from "@/lib/drinks3d";
import { drinkKind, type DrinkKind } from "@/lib/drinkKind";
import { drinkSvg } from "@/lib/drinkSvg";
import { useDrinkImage } from "./useDrinkImage";

export function DrinkSvg({ kind, className }: { kind: DrinkKind; className?: string }) {
  return <span aria-hidden="true" className={className} dangerouslySetInnerHTML={{ __html: drinkSvg(kind) }} />;
}

/** 3D picture of a drink for menu cards. It floats gently, and lifts and tilts on hover. Falls back to a drawn drink. */
export function DrinkPhoto({ name, category }: { name: string; category?: string; icon?: string }) {
  const kind = drinkKind(name, category);
  const { src, broken } = useDrinkImage(kind);
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-gold-light/35 via-espresso to-cocoa/25">
      <span aria-hidden="true" className="absolute h-3/5 w-3/5 rounded-full bg-gold-light/50 blur-2xl transition-transform duration-700 group-hover:scale-125" />
      {[0, 1, 2].map((i) => <span key={i} aria-hidden="true" className="sc-bubble" style={{ left: `${24 + i * 24}%`, animationDelay: `${i * 1.3}s` }} />)}
      <div className="relative h-full w-full p-3 animate-float transition duration-700 group-hover:scale-110 group-hover:-rotate-3">
        {src
          ? <img src={src} alt={name} className="h-full w-full object-contain drop-shadow-[0_18px_16px_rgba(59,36,22,.28)]" />
          : broken ? <DrinkSvg kind={kind} className="block h-full w-full [&>svg]:h-full [&>svg]:w-full" />
          : <div className="flex h-full items-center justify-center"><span className="h-10 w-10 animate-pulse rounded-full bg-gold/30" /></div>}
      </div>
    </div>
  );
}

/** Live 3D drink the customer can drag to spin (used in the customize window). */
export function DrinkViewer({ name, category }: { name: string; category?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const kind = drinkKind(name, category);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let R: ReturnType<typeof newR>;
    try { R = newR({ canvas: cv }); } catch (e) { console.warn("[Soft Culture] 3D viewer unavailable.", e); setFailed(true); return; }
    R.setPixelRatio(Math.min(devicePixelRatio, 2));
    const st = makeStage(R), g = build(kind); st.scene.add(g); st.shadow();
    const size = () => { const w = cv.clientWidth || 480, h = cv.clientHeight || 260; R.setSize(w, h, false); st.cam.aspect = w / h; st.cam.updateProjectionMatrix(); st.fit(g, kind === "hot" ? 1 : 1.18); };
    size(); addEventListener("resize", size);
    let ry = -0.5, drag = false, lx = 0, raf = 0;
    const down = (e: PointerEvent) => { drag = true; lx = e.clientX; cv.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { if (drag) { ry += (e.clientX - lx) * 0.012; lx = e.clientX; } };
    const up = () => { drag = false; };
    cv.addEventListener("pointerdown", down); cv.addEventListener("pointermove", move); cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    const loop = () => { raf = requestAnimationFrame(loop); if (!drag && !reduced) ry += 0.008; g.rotation.y = ry; R.render(st.scene, st.cam); };
    loop();
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointermove", move); cv.removeEventListener("pointerup", up); cv.removeEventListener("pointercancel", up); R.dispose(); R.forceContextLoss(); };
  }, [kind]);
  return (
    <div className="relative bg-gradient-to-br from-gold-light/35 via-espresso to-cocoa/25 pb-1">
      {failed
        ? <div className="flex h-[260px] items-center justify-center"><DrinkSvg kind={kind} className="block h-[230px] animate-float [&>svg]:h-full [&>svg]:w-auto" /></div>
        : <canvas ref={ref} role="img" aria-label={`3D ${name}, drag to spin`} className="block h-[260px] w-full cursor-grab touch-pan-y active:cursor-grabbing" />}
      {!failed && <p className="pb-2 text-center text-[10px] font-bold uppercase tracking-[0.16em] text-gold">Drag to spin</p>}
    </div>
  );
}
