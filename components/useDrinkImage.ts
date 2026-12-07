"use client";
import { useEffect, useState } from "react";
import { build, makeStage, newR } from "@/lib/drinks3d";
import type { DrinkKind } from "@/lib/drinkKind";

// One small offscreen renderer draws each drink once into a PNG that every card reuses.
const cache = new Map<string, string>();
const failed = new Set<string>();
let queue: Promise<unknown> = Promise.resolve();

function snapshot(kind: DrinkKind, size: number): Promise<string> {
  const key = `${kind}:${size}`;
  const job = queue.then(() => {
    const hit = cache.get(key); if (hit) return hit;
    const R = newR({ preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(size, size);
    try {
      const st = makeStage(R); st.cam.aspect = 1; st.cam.updateProjectionMatrix();
      const g = build(kind); g.rotation.y = -0.55; st.scene.add(g); st.fit(g, kind === "hot" ? 0.95 : 1.12); st.shadow();
      R.render(st.scene, st.cam);
      const url = R.domElement.toDataURL("image/png");
      cache.set(key, url); return url;
    } finally { R.dispose(); R.forceContextLoss(); }
  });
  queue = job.catch(() => null);
  return job;
}

/** A 3D-rendered PNG of the drink, or null while it renders. `broken` is true when 3D is not available (the SVG fallback is shown). */
export function useDrinkImage(kind: DrinkKind, size = 560) {
  const key = `${kind}:${size}`;
  const [src, setSrc] = useState<string | null>(cache.get(key) ?? null);
  const [broken, setBroken] = useState(failed.has(key));
  useEffect(() => {
    let on = true;
    snapshot(kind, size).then((u) => on && setSrc(u)).catch((e) => { failed.add(key); console.warn("[Soft Culture] 3D drink could not render, using the drawn version.", e); on && setBroken(true); });
    return () => { on = false; };
  }, [kind, size, key]);
  return { src, broken };
}
