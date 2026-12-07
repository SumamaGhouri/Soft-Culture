const Star = () => (
  <svg className="ticker-stars h-6 w-6 shrink-0" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" fill="#c9a24a" /></svg>
);

/** Tilted black band under the hero with the menu categories rolling past. */
export default function Ticker({ words }: { words: string[] }) {
  const list = [...words, ...words, ...words, ...words];
  return (
    <div className="relative z-10 -mb-6 mt-4 overflow-hidden py-8" aria-hidden="true">
      <div className="-mx-[6vw] -rotate-[1.6deg] overflow-hidden border-y-[3px] border-gold-light bg-[#0d0b09] py-4 text-[#f0d98f]">
        <div className="flex w-max animate-marquee items-center gap-8 font-display text-2xl font-extrabold uppercase tracking-tight sm:text-4xl">
          {list.map((w, i) => <span key={i} className="flex items-center gap-8"><span>{w}</span><Star /></span>)}
        </div>
      </div>
    </div>
  );
}
