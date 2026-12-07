import type { Section } from "./settings";

// Starting copy for the homepage. Anything saved in Admin > Website content overrides these by key.
export const CONTENT_DEFAULTS: Section[] = [
  { key: "hero", title: "Hero", enabled: true, sortOrder: 0, body: { subtitle: "Coffee · Iced Coffee · Teas · Mocktails · Energizer", text: "Coffee made soft, served cold, delivered to you.", videoUrl: "" } },
  { key: "featured", title: "Featured and best sellers", enabled: true, sortOrder: 1, body: { subtitle: "Our picks", ctaLabel: "See full menu", ctaHref: "/menu" } },
  { key: "process", title: "From bean to cup", enabled: true, sortOrder: 2, body: { videoUrl: "" } },
  { key: "story", title: "Soft by name, bold in the cup", enabled: true, sortOrder: 3, body: { subtitle: "Our story", text: "Soft Culture is a modern coffee house for coffee, iced coffee, teas, mocktails and energizers. We start online, with a physical store coming soon.", ctaLabel: "About us", ctaHref: "/about" } },
  { key: "offer", title: "Special offer", enabled: true, sortOrder: 4, body: { subtitle: "Special offer", text: "Use code WELCOME10 for 10% off orders above Rs 800.", ctaLabel: "Order now", ctaHref: "/menu" } },
  { key: "location", title: "Hours and location", enabled: true, sortOrder: 5, body: {} },
];

export function mergeContent(rows: Section[]): Section[] {
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const merged = CONTENT_DEFAULTS.map((d) => { const r = byKey.get(d.key); return r ? { ...d, ...r, body: { ...d.body, ...r.body } } : d; });
  for (const r of rows) if (!CONTENT_DEFAULTS.find((d) => d.key === r.key)) merged.push(r);
  return merged.sort((a, b) => a.sortOrder - b.sortOrder);
}
