// Brand colors saved in the dashboard -> CSS variables (space-separated RGB so Tailwind alpha works).
// The site is a LIGHT theme so the original black logo is shown exactly as designed.
// Variable naming is historical: --c-ink is the page background (cream), --c-cream is the text color (near black).
export const DEFAULT_COLORS = { ink: "#0d0b09", cocoa: "#3b2416", gold: "#c9a24a", cream: "#f6f0e6" };
export type BrandColors = typeof DEFAULT_COLORS;

const parse = (hex: string): [number, number, number] | null => {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex ?? "").trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: number[], b: number[], t: number) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
const trip = (c: number[]) => c.join(" ");

export function brandCssVars(input?: Partial<BrandColors>): Record<string, string> {
  const c = { ...DEFAULT_COLORS, ...(input ?? {}) };
  const dark = parse(c.ink) ?? parse(DEFAULT_COLORS.ink)!;
  const cocoa = parse(c.cocoa) ?? parse(DEFAULT_COLORS.cocoa)!;
  const gold = parse(c.gold) ?? parse(DEFAULT_COLORS.gold)!;
  const paper = parse(c.cream) ?? parse(DEFAULT_COLORS.cream)!;
  return {
    "--c-ink": trip(paper),                                  // page background
    "--c-espresso": trip(mix(paper, [255, 255, 255], 0.65)), // cards / raised surfaces
    "--c-cream": trip(dark),                                 // main text
    "--c-cocoa": trip(cocoa),                                // brown accents
    "--c-gold": trip(mix(gold, [0, 0, 0], 0.28)),            // gold text/borders readable on cream
    "--c-gold-light": trip(gold),                            // gold fills
    "--c-gold-dark": trip(mix(gold, [0, 0, 0], 0.45)),
    "--c-gold-raw": trip(gold),                              // used inside dark sections
  };
}
