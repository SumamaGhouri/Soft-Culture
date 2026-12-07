import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import { getSettings } from "@/lib/settings";
import { PrintButton } from "@/components/admin/forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Receipt" };

const Row = ({ l, r, b }: { l: string; r?: string; b?: boolean }) => <div className={`flex justify-between gap-2 ${b ? "font-bold" : ""}`}><span>{l}</span><span>{r}</span></div>;
const rs = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;

export default async function Receipt({ params, searchParams }: { params: { id: string }; searchParams: { w?: string } }) {
  await requirePage("SUPER_ADMIN", "MANAGER", "CASHIER");
  const o = await db.order.findUnique({ where: { id: params.id }, include: { items: { include: { options: true } }, payments: { include: { method: true } } } });
  if (!o) notFound();
  const { brand, contact } = await getSettings();
  const w = searchParams.w === "58" ? 58 : 80;
  const pay = o.payments[0];
  const dt = new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" }).format(o.createdAt);

  return (
    <div className="py-6">
      <div className="no-print mx-auto mb-5 flex max-w-md flex-wrap items-center gap-3">
        <PrintButton />
        <Link className={`btn-ghost !py-2 ${w === 80 ? "!bg-gold-light/30" : ""}`} href="?w=80">80mm</Link>
        <Link className={`btn-ghost !py-2 ${w === 58 ? "!bg-gold-light/30" : ""}`} href="?w=58">58mm</Link>
        <p className="w-full text-xs text-cream/60">To save as PDF, press Print and choose “Save as PDF”. For thermal printers set margins to None.</p>
      </div>
      <div className="receipt mx-auto shadow-xl" style={{ width: `${w}mm` }}>
        <div className="text-center">
          {/* Logo shown in its original black. */}
          <img src={brand.logoUrl} alt={brand.name} style={{ width: w === 58 ? "34mm" : "46mm", margin: "0 auto" }} />
          <div style={{ fontWeight: 700, marginTop: 4 }}>{brand.name}</div>
          <div>{contact.phone}</div>
          <div>Instagram: @softculture.official</div>
        </div>
        <hr style={{ margin: "6px 0", borderTop: "1px dashed #000" }} />
        <Row l="Receipt" r={`R-${String(o.number).padStart(5, "0")}`} />
        <Row l="Order" r={`#${o.number}`} />
        <Row l="Date" r={dt} />
        <Row l="Type" r={o.type} />
        <Row l="Customer" r={o.customerName} />
        <hr style={{ margin: "6px 0", borderTop: "1px dashed #000" }} />
        {o.items.map((i) => (
          <div key={i.id} style={{ marginBottom: 4 }}>
            <Row l={`${i.qty} x ${i.name}`} r={rs(i.lineTotal)} />
            {i.options.length > 0 && <div style={{ paddingLeft: 8 }}>{i.options.map((x) => x.optionName).join(", ")}</div>}
            {i.qty > 1 && <div style={{ paddingLeft: 8 }}>@ {rs(i.unitPrice)}</div>}
          </div>
        ))}
        <hr style={{ margin: "6px 0", borderTop: "1px dashed #000" }} />
        <Row l="Subtotal" r={rs(o.subtotal)} />
        {o.discount > 0 && <Row l={`Discount${o.couponCode ? ` (${o.couponCode})` : ""}`} r={`- ${rs(o.discount)}`} />}
        {o.deliveryFee > 0 && <Row l="Delivery" r={rs(o.deliveryFee)} />}
        {o.paymentFee > 0 && <Row l="Payment fee" r={rs(o.paymentFee)} />}
        {o.tax > 0 && <Row l="Tax" r={rs(o.tax)} />}
        <Row l="TOTAL" r={rs(o.total)} b />
        <hr style={{ margin: "6px 0", borderTop: "1px dashed #000" }} />
        {pay && <Row l="Payment" r={`${pay.method.name}${pay.status === "PAID" ? " (paid)" : ""}`} />}
        <div className="mt-2 text-center">Thank you for choosing {brand.name}!</div>
      </div>
    </div>
  );
}
