import { redirect } from "next/navigation";
import { requireRole } from "@/lib/guard";
import LoginForm from "@/components/LoginForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin sign in", robots: { index: false } };

export default async function AdminLogin() {
  if (await requireRole("SUPER_ADMIN", "MANAGER", "CASHIER", "KITCHEN")) redirect("/admin");
  return <LoginForm logo="/brand/logo-stacked-black.png" />;
}
