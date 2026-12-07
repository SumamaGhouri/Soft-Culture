import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { isOpen } from "@/lib/hours";
import CheckoutClient from "@/components/CheckoutClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Cart and checkout" };

export default async function CheckoutPage() {
  const [{ hours, contact }, zones, methods] = await Promise.all([
    getSettings(),
    db.deliveryZone.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.paymentMethod.findMany({ where: { enabled: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <CheckoutClient
      open={isOpen(hours)} hoursText={`${hours.open} to ${hours.close}`} whatsapp={contact.whatsapp}
      zones={zones.map((z) => ({ id: z.id, name: z.name, fee: z.fee, minOrder: z.minOrder, etaMinutes: z.etaMinutes }))}
      // Card methods stay hidden until a gateway is configured. Secrets never go to the browser.
      methods={methods.filter((m) => !m.isCard || m.encryptedConfig).map((m) => ({
        id: m.id, name: m.name, type: m.type, accountTitle: m.accountTitle, accountNumber: m.accountNumber,
        instructions: m.instructions, requiresProof: m.requiresProof, feeFlat: m.feeFlat,
      }))}
    />
  );
}
