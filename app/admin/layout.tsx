import { getServerSession } from "next-auth";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { requireRole } from "@/lib/guard";
import { ADMIN_NAV, ROLE_LABEL } from "@/lib/permissions";
import AdminNav from "@/components/admin/AdminNav";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  const staff = session ? await requireRole("SUPER_ADMIN", "MANAGER", "CASHIER", "KITCHEN") : null;
  // No valid staff session: render the page bare (the login page). Middleware and each page guard everything else.
  if (!staff) return <>{children}</>;
  const items = ADMIN_NAV.filter((i) => i.roles.includes(staff.role));
  return (
    <div className="min-h-screen md:flex">
      <AdminNav items={items} user={staff.name} role={ROLE_LABEL[staff.role]} logo="/brand/logo-horizontal-black.png" />
      <div className="min-w-0 flex-1 px-5 py-8 md:px-10">
        {staff.mustChangePw && (
          <p role="alert" className="no-print mb-6 rounded-xl border border-gold/60 p-4 text-sm">
            You are using the starting password. <Link href="/admin/account" className="font-semibold underline">Change it now</Link> before going live.
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
