import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/guard";
import { encrypt } from "@/lib/crypto";

// Public list for checkout: only enabled methods, and never secrets. Card methods appear only when configured.
export async function GET() {
  const rows = await db.paymentMethod.findMany({ where: { enabled: true }, orderBy: { sortOrder: "asc" } });
  return NextResponse.json(
    rows.filter((m) => !m.isCard || m.encryptedConfig).map((m) => ({
      id: m.id, name: m.name, type: m.type, logoUrl: m.logoUrl, accountTitle: m.accountTitle,
      accountNumber: m.accountNumber, instructions: m.instructions, requiresProof: m.requiresProof, feeFlat: m.feeFlat,
    })),
  );
}

const Create = z.object({
  name: z.string().trim().min(2).max(60),
  type: z.enum(["CASH_ON_DELIVERY", "CASH_AT_PICKUP", "BANK_TRANSFER", "WALLET_MANUAL", "GATEWAY"]),
  accountTitle: z.string().max(80).optional(),
  accountNumber: z.string().max(80).optional(),
  instructions: z.string().max(600).default(""),
  logoUrl: z.string().url().optional(),
  feeFlat: z.number().int().min(0).max(5000).default(0),
  requiresProof: z.boolean().default(false),
  isCard: z.boolean().default(false),
  gatewayProvider: z.string().max(40).optional(),
  // Gateway secrets (merchant id, API key, webhook secret) are encrypted before storage.
  secrets: z.record(z.string().max(300)).optional(),
});

// Add a merchant / payment method from the dashboard.
export async function POST(req: Request) {
  const s = await requireRole("SUPER_ADMIN", "MANAGER");
  if (!s) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const p = Create.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid details" }, { status: 400 });
  const { secrets, ...rest } = p.data;
  const code = rest.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString(36);
  const last = await db.paymentMethod.aggregate({ _max: { sortOrder: true } });
  const m = await db.paymentMethod.create({
    data: {
      ...rest, code, sortOrder: (last._max.sortOrder ?? 0) + 1,
      encryptedConfig: secrets && Object.keys(secrets).length ? encrypt(JSON.stringify(secrets)) : null,
    },
  });
  await db.auditLog.create({ data: { userId: s.uid, action: "PAYMENT_METHOD_ADDED", detail: m.name } });
  return NextResponse.json({ id: m.id });
}
