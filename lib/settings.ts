import { cache } from "react";
import { db } from "./db";
import { DEFAULT_HOURS, type Hours } from "./hours";
import { DEFAULT_COLORS, type BrandColors } from "./color";

export type Brand = {
  name: string; tagline: string; description: string;
  logoUrl: string;      // original logo, shown on light backgrounds
  logoIconUrl: string;  // icon mark
  instagram: string; colors: BrandColors;
};
export type Contact = { phone: string; whatsapp: string; address: string };
export type Store = { physicalStoreOpen: boolean; currency: string; taxPercent: number };

export const DEFAULT_BRAND: Brand = {
  name: "Soft Culture",
  tagline: "Coffee | Iced Coffee | Teas | Mocktails | Energizer",
  description: "Soft Culture is a modern coffee house serving coffee, iced coffee, teas, mocktails and energizers.",
  logoUrl: "/brand/logo-stacked-black.png",
  logoIconUrl: "/brand/logo-icon-black.png",
  instagram: "https://www.instagram.com/softculture.official/",
  colors: DEFAULT_COLORS,
};
export const DEFAULT_CONTACT: Contact = { phone: "03134800160", whatsapp: "923134800160", address: "Online only for now. Our physical store is coming soon." };
export const DEFAULT_STORE: Store = { physicalStoreOpen: false, currency: "PKR", taxPercent: 0 };

export type Settings = { brand: Brand; contact: Contact; hours: Hours; store: Store };

/** One DB read per request. Missing keys fall back to the defaults so the site never breaks. */
export const getSettings = cache(async (): Promise<Settings> => {
  let rows: { key: string; value: unknown }[] = [];
  try { rows = await db.siteSetting.findMany(); } catch { /* DB not ready: render with defaults */ }
  const get = (k: string) => rows.find((r) => r.key === k)?.value as any;
  const brand = { ...DEFAULT_BRAND, ...(get("brand") ?? {}) };
  brand.colors = { ...DEFAULT_COLORS, ...(get("brand")?.colors ?? {}) };
  return {
    brand,
    contact: { ...DEFAULT_CONTACT, ...(get("contact") ?? {}) },
    hours: { ...DEFAULT_HOURS, ...(get("hours") ?? {}) },
    store: { ...DEFAULT_STORE, ...(get("store") ?? {}) },
  };
});

export type ContentBody = { subtitle?: string; text?: string; ctaLabel?: string; ctaHref?: string; imageUrl?: string; videoUrl?: string };
export type Section = { key: string; title: string; body: ContentBody; enabled: boolean; sortOrder: number };

export const getContent = cache(async (): Promise<Section[]> => {
  try {
    const rows = await db.contentSection.findMany({ orderBy: { sortOrder: "asc" } });
    return rows.map((r) => ({ key: r.key, title: r.title, body: (r.body ?? {}) as ContentBody, enabled: r.enabled, sortOrder: r.sortOrder }));
  } catch { return []; }
});

export const waLink = (c: Contact, text?: string) => `https://wa.me/${c.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
export const fmt = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;
