"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const STEPS = [
  { t: "Coffee beans", d: "Every cup starts with whole beans." },
  { t: "Into the grinder", d: "The beans move into the grinder." },
  { t: "Ground and ready", d: "Freshly ground coffee, ready for the machine." },
  { t: "Espresso pours", d: "A shot of espresso fills the cup." },
  { t: "Milk or cream", d: "Milk or cream is added, your way." },
  { t: "Your drink", d: "Ready to order. Choose milk, size and extras on the menu." },
];
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const BEANS: [number, number][] = [[70, 40], [102, 26], [138, 34], [168, 50], [84, 72], [120, 60], [152, 78], [112, 94]];
const CUP = "M60 170 H180 L170 270 Q168 285 152 285 H88 Q72 285 70 270 Z";

/**
 * Pinned, scroll-driven coffee sequence (GSAP ScrollTrigger). If an admin adds a video URL in
 * Website content, the video's playback position follows the scroll instead of the drawn scene.
 * With reduced motion it becomes a plain list, so nothing here can get in the way of ordering.
 */
export default function ScrollStory({ icon, videoUrl, title }: { icon: string; videoUrl?: string; title: string }) {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [p, setP] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setStill(true); setP(1); return; }
    // No `pin`: GSAP's pin wraps the section in an extra DOM node that React cannot remove when you
    // navigate to another page (that caused the "reload to continue" bug). CSS sticky does the same job safely.
    const st = ScrollTrigger.create({
      trigger: root.current, start: "top top", end: "bottom bottom", scrub: true,
      onUpdate: (s) => {
        setP(s.progress);
        const v = video.current;
        if (v && v.duration) v.currentTime = s.progress * v.duration;
      },
    });
    return () => st.kill(true);
  }, []);

  if (still) {
    return (
      <section className="dark-section px-5 py-20">
        <div className="mx-auto max-w-4xl">
          <h2 className="font-display text-4xl font-black">{title}</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2">
            {STEPS.map((s, i) => <li key={s.t} className="glass rounded-2xl p-5"><span className="eyebrow">Step {i + 1}</span><p className="mt-2 font-display text-xl font-bold">{s.t}</p><p className="mt-1 text-sm text-cream/70">{s.d}</p></li>)}
          </ol>
        </div>
      </section>
    );
  }

  const step = Math.min(5, Math.floor(p * 6));
  const beanFade = seg(p, 0, 0.1) * (1 - seg(p, 0.3, 0.36));
  const move = seg(p, 0.17, 0.34);
  const grinder = seg(p, 0.12, 0.2) * (1 - seg(p, 0.4, 0.48));
  const g = seg(p, 0.34, 0.46);
  const mound = g * (1 - seg(p, 0.5, 0.56));
  const esp = 100 * seg(p, 0.5, 0.67);
  const milk = 60 * seg(p, 0.67, 0.84);
  const top = 285 - esp - milk;
  const final = seg(p, 0.86, 0.98);

  return (
    <div ref={root} className="relative h-[360vh]">
    <section className="dark-section sticky top-0 flex h-screen items-center overflow-hidden px-5">
      <div className="mx-auto grid w-full max-w-5xl items-center gap-6 md:grid-cols-2">
        <div>
          <p className="eyebrow">{title}</p>
          <p className="mt-2 text-xs text-cream/50">Step {step + 1} of 6</p>
          <h2 key={step} className="mt-3 font-display text-4xl font-black leading-tight sm:text-5xl">{STEPS[step].t}</h2>
          <p className="mt-4 max-w-sm text-cream/70">{STEPS[step].d}</p>
          <div className="mt-8 h-0.5 w-full max-w-sm bg-cream/15"><div className="h-full bg-gold" style={{ width: `${p * 100}%` }} /></div>
        </div>
        <div className="mx-auto w-full max-w-sm">
          {videoUrl ? (
            <video ref={video} src={videoUrl} muted playsInline preload="auto" className="w-full rounded-3xl" aria-label="Coffee being made" />
          ) : (
            <svg viewBox="0 0 240 300" role="img" aria-label="A cup being filled with espresso and milk" className="w-full">
              <defs><clipPath id="cupclip"><path d={CUP} /></clipPath></defs>
              <path d="M85 95 L155 95 L140 150 L100 150 Z" fill="#3b2416" stroke="#c9a24a" strokeWidth="2" opacity={grinder} />
              {BEANS.map(([bx, by], i) => (
                <ellipse key={i} cx={bx + (120 - bx) * move} cy={by + (110 - by) * move} rx={9 * (1 - 0.6 * move)} ry={13 * (1 - 0.6 * move)}
                  fill="#6b3f22" stroke="#c9a24a" strokeWidth="1.2" opacity={beanFade} transform={`rotate(${20 + i * 17} ${bx} ${by})`} />
              ))}
              <ellipse cx="120" cy="150" rx={38 * g} ry={11 * g} fill="#2a190e" stroke="#c9a24a" strokeWidth="1" opacity={mound} />
              <line x1="120" y1="120" x2="120" y2={top} stroke="#8a5a34" strokeWidth="5" strokeLinecap="round" opacity={seg(p, 0.5, 0.53) * (1 - seg(p, 0.64, 0.67))} />
              <line x1="120" y1="120" x2="120" y2={top} stroke="#f1e4cf" strokeWidth="5" strokeLinecap="round" opacity={seg(p, 0.67, 0.7) * (1 - seg(p, 0.81, 0.84))} />
              <g clipPath="url(#cupclip)">
                <rect x="50" y={285 - esp} width="140" height={esp} fill="#6b3f22" />
                <rect x="50" y={top} width="140" height={milk} fill="#f1e4cf" />
              </g>
              <path d={CUP} fill="rgba(255,255,255,0.05)" stroke="#f6f0e6" strokeWidth="3" strokeLinejoin="round" />
              <path d="M180 190 q34 4 28 32 q-6 22 -30 20" fill="none" stroke="#f6f0e6" strokeWidth="3" strokeLinecap="round" />
              <g opacity={final}>
                {[96, 120, 144].map((x, i) => <path key={x} d={`M${x} 150 q-8 -14 0 -26 q8 -12 0 -26`} fill="none" stroke="#f6f0e6" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" transform={`translate(0 ${-i * 2})`} />)}
              </g>
            </svg>
          )}
          {/* The logo stays original black, shown on a cream badge. */}
          <div className="mx-auto -mt-2 flex h-20 w-20 items-center justify-center rounded-full bg-[#f6f0e6] transition-all" style={{ opacity: final, transform: `scale(${0.7 + 0.3 * final})` }}>
            <img src={icon} alt="" className="h-12 w-auto" />
          </div>
        </div>
      </div>
    </section>
    </div>
  );
}
