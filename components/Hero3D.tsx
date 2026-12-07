"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { bean, build, makeStage, newR, tone } from "@/lib/drinks3d";

/** Live 3D iced latte that turns with the mouse and the page scroll, with coffee beans orbiting it. */
export default function Hero3D({ kind = "swirl" }: { kind?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    let raf = 0, mx = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let R: THREE.WebGLRenderer;
    try { R = newR({ canvas: cv }); } catch { return; } // no WebGL: the poster behind stays visible
    R.setPixelRatio(Math.min(devicePixelRatio, 2));
    const st = makeStage(R), g = build(kind);
    st.scene.add(g); st.shadow(4.2);
    const bs = Array.from({ length: 7 }, (_, i) => { const b = tone(bean()); b.scale.setScalar(0.2 + 0.05 * (i % 3)); st.scene.add(b); return b; });
    const size = () => { const w = cv.clientWidth || 400, h = cv.clientHeight || 440; R.setSize(w, h, false); st.cam.aspect = w / h; st.cam.updateProjectionMatrix(); st.fit(g, 1.28); };
    size();
    const mm = (e: MouseEvent) => { mx = e.clientX / innerWidth - 0.5; };
    addEventListener("mousemove", mm, { passive: true }); addEventListener("resize", size);
    const t0 = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const r = cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      const t = reduced ? 0 : (now - t0) / 1000;
      g.rotation.y = -0.55 + Math.sin(t * 0.55) * 0.55 + mx * 0.7 + scrollY * 0.0016;
      g.position.y = Math.sin(t * 1.3) * 0.07;
      bs.forEach((b, i) => { const a = t * (0.28 + i * 0.04) + i * 0.9, rad = 2.1 + (i % 3) * 0.38; b.position.set(Math.cos(a) * rad, 1.4 + Math.sin(t * 0.9 + i) * 0.9 + (i % 2 ? 0.6 : -0.3), Math.sin(a) * rad * 0.6); b.rotation.set(t * 0.7 + i, t * 0.5, i); });
      R.render(st.scene, st.cam);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); removeEventListener("mousemove", mm); removeEventListener("resize", size); R.dispose(); R.forceContextLoss(); };
  }, [kind]);
  return <canvas ref={ref} role="img" aria-label="3D iced caramel latte, turning slowly" className="h-full w-full" />;
}
