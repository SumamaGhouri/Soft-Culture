"use client";
import { motion, useReducedMotion } from "framer-motion";

export default function Reveal({ children, delay = 0, y = 28, className }: { children: React.ReactNode; delay?: number; y?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.8, delay, ease: [0.2, 0.7, 0.2, 1] }}>
      {children}
    </motion.div>
  );
}

/** Headline that rises word by word. */
export function Words({ text, className, delay = 0, now = false, wordClass = "" }: { text: string; className?: string; delay?: number; now?: boolean; wordClass?: string }) {
  const reduce = useReducedMotion();
  return (
    <span className={className} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden align-bottom" aria-hidden="true">
          <motion.span className={`inline-block ${wordClass}`} initial={reduce ? false : { y: "110%" }} {...(now ? { animate: { y: 0 } } : { whileInView: { y: 0 }, viewport: { once: true } })}
            transition={{ duration: 0.7, delay: delay + i * 0.07, ease: [0.2, 0.7, 0.2, 1] }}>
            {w}&nbsp;
          </motion.span>
        </span>
      ))}
    </span>
  );
}
