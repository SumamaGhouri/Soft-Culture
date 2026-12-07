import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "./auth";
import { db } from "./db";

export type Role = "SUPER_ADMIN" | "MANAGER" | "CASHIER" | "KITCHEN";
export type Staff = { uid: string; role: Role; name: string; mustChangePw: boolean };

/**
 * Server-side authorization. The role is read from the database on every call, so a deactivated
 * account or a changed role takes effect immediately instead of waiting for the session to expire.
 */
export async function requireRole(...allowed: Role[]): Promise<Staff | null> {
  const s = (await getServerSession(authOptions)) as any;
  if (!s?.uid) return null;
  const u = await db.user.findUnique({ where: { id: s.uid }, select: { id: true, role: true, active: true, name: true, mustChangePw: true } });
  if (!u || !u.active || !allowed.includes(u.role as Role)) return null;
  return { uid: u.id, role: u.role as Role, name: u.name, mustChangePw: u.mustChangePw };
}

/** For pages: redirect instead of returning null. */
export async function requirePage(...allowed: Role[]): Promise<Staff> {
  const s = await requireRole(...allowed);
  if (s) return s;
  const any = await requireRole("SUPER_ADMIN", "MANAGER", "CASHIER", "KITCHEN");
  if (!any) redirect("/admin/login");
  redirect(any.role === "KITCHEN" ? "/admin/kitchen" : "/admin");
}
