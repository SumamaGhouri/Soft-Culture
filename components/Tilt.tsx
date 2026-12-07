"use client";
import { useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";

/** Card wrapper: rises in when scrolled to (staggered), tilts toward the mouse, and a soft shine follows the pointer. */
export default function Tilt({ children, index = 0, className = "" }: { children: React.ReactNode; index?: number; className?: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0.5), py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 180, damping: 18 }), sy = useSpring(py, { stiffness: 180, damping: 18 });
  const ry = useTransform(sx, [0, 1], [-9, 9]), rx = useTransform(sy, [0, 1], [8, -8]);
  const shine = useTransform([sx, sy], ([x, y]: number[]) => `radial-gradient(420px circle at ${x * 100}% ${y * 100}%, rgba(255,255,255,.42), transparent 45%)`);
  const move = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = ref.current!.getBoundingClientRect(); px.set((e.clientX - r.left) / r.width); py.set((e.clientY - r.top) / r.height);
  };
  const leave = () => { px.set(0.5); py.set(0.5); };
  return (
    <motion.div ref={ref} className={`relative [perspective:900px] ${className}`}
      initial={reduce ? false : { opacity: 0, y: 40, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay: Math.min(index, 8) * 0.07, ease: [0.2, 0.7, 0.2, 1] }}
      onPointerMove={move} onPointerLeave={leave}>
      <motion.div style={reduce ? undefined : { rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }} className="relative h-full">
        {children}
        {!reduce && <motion.span aria-hidden="true" style={{ background: shine }} className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 mix-blend-soft-light transition-opacity duration-300 [div:hover>&]:opacity-100" />}
      </motion.div>
    </motion.div>
  );
}
