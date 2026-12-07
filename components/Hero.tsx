"use client";
import Link from "next/link";
import HeroDrink from "./HeroDrink";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import Magnetic from "./Magnetic";
import { Words } from "./Reveal";

type Props = { logo: string; icon: string; phone: string; hours: string; physicalOpen: boolean; name: string; subtitle: string; text: string; videoUrl?: string; openNow: boolean; hoursText: string };

export default function Hero({ logo, icon, phone, hours, physicalOpen, name, subtitle, text, videoUrl, openNow, hoursText }: Props) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <section ref={ref} className="relative overflow-hidden px-5 pb-20 pt-28">
      {videoUrl && !reduce && (
        <video className="absolute inset-0 h-full w-full object-cover opacity-20" src={videoUrl} autoPlay muted loop playsInline preload="none" aria-hidden="true" />
      )}
      <div aria-hidden="true" className="absolute -right-24 -top-10 h-[420px] w-[420px] rounded-full bg-gold-light/50 blur-3xl" />
      <div aria-hidden="true" className="absolute -left-24 bottom-0 h-[300px] w-[300px] rounded-full bg-cocoa/15 blur-3xl" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-8 md:grid-cols-[1.05fr_1fr]">
        <motion.div style={reduce ? undefined : { y, opacity: fade }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-cream/15 bg-espresso px-4 py-2 text-xs font-bold">
            <i className={`h-2 w-2 rounded-full ${openNow ? "animate-pulse bg-green-600" : "bg-cream/40"}`} />
            {openNow ? "Taking orders now" : hoursText}
          </span>
          <h1 className="mt-6 font-display text-[clamp(3rem,7.4vw,6.6rem)] font-extrabold leading-[0.98] tracking-tight">
            <span className="block"><Words text="Coffee," delay={0.2} now /></span>
            <span className="block"><Words text="made soft." delay={0.45} now wordClass="gold-text" /></span>
          </h1>
          <p className="eyebrow mt-5">{subtitle}</p>
          <motion.p className="mt-4 max-w-md text-lg text-cream/70" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.8 }}>{text}</motion.p>
          <motion.div className="mt-8 flex flex-wrap gap-4" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 0.8 }}>
            <Magnetic><Link href="/menu" className="btn-gold">Order now →</Link></Magnetic>
            <Magnetic><Link href="/menu" className="btn-ghost">Explore menu</Link></Magnetic>
          </motion.div>
          <motion.dl className="mt-10 flex flex-wrap gap-x-8 gap-y-4 border-t border-cream/15 pt-6" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4, duration: 0.8 }}>
            <div><dt className="font-display text-lg font-extrabold">{hours}</dt><dd className="text-xs text-cream/60">Pakistan time</dd></div>
            <div><dt className="font-display text-lg font-extrabold">Delivery &amp; pickup</dt><dd className="text-xs text-cream/60">{physicalOpen ? "Visit us in store" : "Physical store coming soon"}</dd></div>
            <div><dt className="font-display text-lg font-extrabold">{phone}</dt><dd className="text-xs text-cream/60">Call or WhatsApp</dd></div>
          </motion.dl>
        </motion.div>

        <div className="relative mx-auto aspect-[1/1.05] w-full max-w-[520px]">
          <div aria-hidden="true" className="absolute inset-[6%_4%_2%] rounded-full bg-[radial-gradient(circle_at_35%_30%,#fbe9ad,#e4bc5e_55%,#c9a24a)] shadow-[inset_-20px_-30px_60px_rgba(59,36,22,.25)]" />
          <HeroDrink />
          <div className="absolute -left-2 top-[6%] grid aspect-square w-[27%] animate-float place-items-center rounded-full bg-[#f6f0e6] shadow-xl">
            <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full [animation:ring_16s_linear_infinite]" aria-hidden="true">
              <defs><path id="sc-ring" d="M60,60 m-47,0 a47,47 0 1,1 94,0 a47,47 0 1,1 -94,0" /></defs>
              <text fill="#0d0b09" fontSize="11.4" fontWeight="700" letterSpacing="1.6"><textPath href="#sc-ring">ORDER ONLINE • DELIVERED SOFT • ORDER ONLINE •</textPath></text>
            </svg>
            <img src={icon} alt="" className="relative w-[34%]" />
          </div>
        </div>
      </div>
    </section>
  );
}
