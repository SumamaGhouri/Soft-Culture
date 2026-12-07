import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/guard";

const Patch = z.object({
  enabled: z.boolean().optional(),
  name: z.string().trim().min(2).max(60).optional(),
  accountTitle: z.string().max(80).nullable().optional(),
  accountNumber: z.string().max(80).nullable().optional(),
  instructions: z.string().max(600).optional(),
  feeFlat: z.number().int().min(0).max(5000).optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const s = await requireRole("SUPER_ADMIN", "MANAGER");
  if (!s) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const p = Patch.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid details" }, { status: 400 });
  await db.paymentMethod.update({ where: { id: params.id }, data: p.data });
  await db.auditLog.create({ data: { userId: s.uid, action: "PAYMENT_METHOD_UPDATED", detail: params.id } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const s = await requireRole("SUPER_ADMIN");
  if (!s) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const used = await db.payment.count({ where: { methodId: params.id } });
  if (used) {
    // Keep history intact: disable instead of delete.
    await db.paymentMethod.update({ where: { id: params.id }, data: { enabled: false } });
    return NextResponse.json({ ok: true, disabledInstead: true });
  }
  await db.paymentMethod.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
