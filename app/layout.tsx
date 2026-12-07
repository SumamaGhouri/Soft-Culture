import "./globals.css";
import type { Metadata } from "next";
import { Outfit, Inter } from "next/font/google";
import { getSettings } from "@/lib/settings";
import { brandCssVars } from "@/lib/color";

const display = Outfit({ subsets: ["latin"], weight: ["600", "700", "800", "900"], variable: "--font-display" });
const body = Inter({ subsets: ["latin"], variable: "--font-body" });

// Brand settings are read from the database, so this layout must render per request.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { brand } = await getSettings();
  return {
    title: { default: `${brand.name} | Coffee, Iced Coffee, Teas, Mocktails, Energizer`, template: `%s | ${brand.name}` },
    description: `Order ${brand.name} coffee, iced coffee, teas, mocktails and energizers online.`,
    icons: { icon: brand.logoIconUrl },
    openGraph: { title: brand.name, description: brand.tagline, type: "website" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { brand } = await getSettings();
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} style={brandCssVars(brand.colors) as React.CSSProperties}>
      <body className="min-h-screen bg-ink font-body text-cream">{children}</body>
    </html>
  );
}
