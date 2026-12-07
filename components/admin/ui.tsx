export function PageHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="mb-8 flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-4xl font-black gold-text">{title}</h1><div className="flex gap-2">{children}</div></div>;
}
export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`glass rounded-2xl p-5 ${className}`}>{children}</div>;
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-widest text-gold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-cream/50">{hint}</span>}
    </label>
  );
}
export function Check({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-4 w-4 accent-[#91742b]" />{label}</label>;
}
export const money = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;
export const when = (d: Date | string) => new Date(d).toLocaleString("en-PK", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" });
export const STATUS_LABEL: Record<string, string> = { RECEIVED: "Received", CONFIRMED: "Confirmed", PREPARING: "Preparing", READY: "Ready", OUT_FOR_DELIVERY: "Out for delivery", DELIVERED: "Delivered", CANCELLED: "Cancelled" };
export const PAY_LABEL: Record<string, string> = { PENDING: "Pending", AWAITING_VERIFICATION: "To verify", PAID: "Paid", FAILED: "Failed", REFUNDED: "Refunded" };
