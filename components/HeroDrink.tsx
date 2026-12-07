"use client";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useEffect } from "react";
import { useDrinkImage } from "./useDrinkImage";
import { DrinkSvg } from "./DrinkPhoto";
import { BEAN_SVG } from "@/lib/drinkSvg";

const BEANS = [
  { x: "4%", y: "58%", s: 0.13, d: 0 }, { x: "86%", y: "22%", s: 0.1, d: 1.2 }, { x: "80%", y: "70%", s: 0.09, d: 2.1 },
  { x: "12%", y: "20%", s: 0.08, d: 0.7 }, { x: "70%", y: "8%", s: 0.07, d: 1.8 },
];

/** Hero drink: a 3D render that floats, follows the mouse, and turns a little as the page scrolls. */
export default function HeroDrink() {
  const reduce = useReducedMotion();
  const { src, broken } = useDrinkImage("swirl", 900);
  const mx = useMotionValue(0), my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 90, damping: 16 }), sy = useSpring(my, { stiffness: 90, damping: 16 });
  const rot = useTransform(sx, [-0.5, 0.5], [-9, 9]);
  const px = useTransform(sx, [-0.5, 0.5], [-18, 18]), py = useTransform(sy, [-0.5, 0.5], [-10, 10]);
  useEffect(() => {
    if (reduce) return;
    const m = (e: MouseEvent) => { mx.set(e.clientX / innerWidth - 0.5); my.set(e.clientY / innerHeight - 0.5); };
    addEventListener("mousemove", m, { passive: true }); return () => removeEventListener("mousemove", m);
  }, [reduce, mx, my]);

  return (
    <div className="absolute inset-0">
      {!reduce && BEANS.map((b, i) => (
        <motion.span key={i} aria-hidden="true" className="absolute block" style={{ left: b.x, top: b.y, width: `${b.s * 100}%` }}
          animate={{ y: [0, i % 2 ? 18 : -18, 0], rotate: [0, i % 2 ? -40 : 40, 0] }} transition={{ duration: 5 + i, repeat: Infinity, ease: "easeInOut", delay: b.d }}
          dangerouslySetInnerHTML={{ __html: BEAN_SVG }} />
      ))}
      <motion.div className="absolute inset-[-6%_-8%_-2%]" style={reduce ? undefined : { x: px, y: py, rotate: rot }}
        initial={reduce ? false : { opacity: 0, y: 70, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1.1, ease: [0.2, 0.7, 0.2, 1], delay: 0.3 }}>
        <div className={reduce ? "h-full w-full" : "h-full w-full animate-float"}>
          {src ? <img src={src} alt="Iced caramel latte with soft cream" className="h-full w-full object-contain drop-shadow-[0_30px_30px_rgba(59,36,22,.3)]" />
            : broken ? <DrinkSvg kind="swirl" className="block h-full w-full [&>svg]:mx-auto [&>svg]:h-full [&>svg]:w-auto" />
            : null}
        </div>
      </motion.div>
    </div>
  );
}
