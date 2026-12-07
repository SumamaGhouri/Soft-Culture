import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import PaymentMethodsManager from "@/components/PaymentMethodsManager";

export const dynamic = "force-dynamic";

export default async function PaymentMethodsPage() {
  await requirePage("SUPER_ADMIN", "MANAGER");
  const rows = await db.paymentMethod.findMany({ orderBy: { sortOrder: "asc" } });
  // Secrets never leave the server: only a boolean says whether a gateway is configured.
  return (
    <PaymentMethodsManager
      methods={rows.map((m) => ({
        id: m.id, name: m.name, type: m.type, enabled: m.enabled, accountTitle: m.accountTitle, accountNumber: m.accountNumber,
        instructions: m.instructions, feeFlat: m.feeFlat, isCard: m.isCard, gatewayConfigured: !!m.encryptedConfig,
      }))}
    />
  );
}
