import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import { ActionButton } from "@/components/admin/forms";
import { Card, PageHead, money, when, STATUS_LABEL, PAY_LABEL } from "@/components/admin/ui";
import { updateOrderStatus, updatePaymentStatus } from "../../actions";

export const dynamic = "force-dynamic";

export default async function OrderDetail({ params }: { params: { id: string } }) {
  const staff = await requirePage("SUPER_ADMIN", "MANAGER", "CASHIER");
  const o = await db.order.findUnique({ where: { id: params.id }, include: { items: { include: { options: true } }, payments: { include: { method: true } }, customer: true } });
  if (!o) notFound();
  const mgr = staff.role === "SUPER_ADMIN" || staff.role === "MANAGER";
  const closed = o.status === "DELIVERED" || o.status === "CANCELLED";
  const flow = ["CONFIRMED", "PREPARING", "READY", ...(o.type === "DELIVERY" ? ["OUT_FOR_DELIVERY"] : []), "DELIVERED"].filter((s) => s !== o.status);

  return (
    <div className="max-w-5xl">
      <PageHead title={`Order #${o.number}`}>
        <Link href={`/admin/orders/${o.id}/receipt?w=80`} className="btn-gold">Receipt (80mm)</Link>
        <Link href={`/admin/orders/${o.id}/receipt?w=58`} className="btn-ghost">58mm</Link>
      </PageHead>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold">Items</h2><span className="badge">{STATUS_LABEL[o.status]}</span></div>
          <table className="tbl mt-2"><tbody>
            {o.items.map((i) => (
              <tr key={i.id}><td>{i.qty} × <b>{i.name}</b>{i.options.length > 0 && <p className="text-xs text-cream/60">{i.options.map((x) => x.optionName).join(", ")}</p>}</td><td className="text-right">{money(i.lineTotal)}</td></tr>
            ))}
          </tbody></table>
          <dl className="mt-3 space-y-1 border-t border-gold/30 pt-3 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
            {o.discount > 0 && <div className="flex justify-between"><dt>Discount {o.couponCode && `(${o.couponCode})`}</dt><dd>− {money(o.discount)}</dd></div>}
            {o.deliveryFee > 0 && <div className="flex justify-between"><dt>Delivery</dt><dd>{money(o.deliveryFee)}</dd></div>}
            {o.paymentFee > 0 && <div className="flex justify-between"><dt>Payment fee</dt><dd>{money(o.paymentFee)}</dd></div>}
            {o.tax > 0 && <div className="flex justify-between"><dt>Tax</dt><dd>{money(o.tax)}</dd></div>}
            <div className="flex justify-between text-lg font-bold text-gold"><dt>Total</dt><dd>{money(o.total)}</dd></div>
          </dl>
        </Card>
        <div className="space-y-6">
          <Card>
            <h2 className="font-display text-lg font-bold">Customer</h2>
            <p className="mt-2 text-sm">{o.customerName}</p>
            <p className="text-sm"><a className="underline" href={`tel:${o.phone}`}>{o.phone}</a></p>
            <p className="mt-1 text-xs uppercase tracking-widest text-gold">{o.type}</p>
            {o.address && <p className="mt-1 text-sm">{o.address}</p>}
            {o.note && <p className="mt-2 rounded-lg border border-gold/30 p-2 text-sm">Note: {o.note}</p>}
            <p className="mt-2 text-xs text-cream/50">Placed {when(o.createdAt)}{o.customer ? ` · ${o.customer.points} loyalty points` : ""}</p>
          </Card>
          <Card>
            <h2 className="font-display text-lg font-bold">Payment</h2>
            {o.payments.map((p) => (
              <div key={p.id} className="mt-3 text-sm">
                <p><b>{p.method.name}</b> · {money(p.amount)} · <span className="badge">{PAY_LABEL[p.status]}</span></p>
                {p.txnRef && <p className="text-cream/70">Transaction ID: <b>{p.txnRef}</b></p>}
                {p.senderNumber && <p className="text-cream/70">Paid from: {p.senderNumber}</p>}
                <div className="mt-2 flex flex-wrap gap-2">
                  {(p.status === "PENDING" || p.status === "AWAITING_VERIFICATION" || p.status === "FAILED") && (
                    <ActionButton action={updatePaymentStatus} data={{ paymentId: p.id, status: "PAID" }} label={p.method.requiresProof ? "Verified, mark paid" : "Cash received"} className="btn-gold !px-4 !py-2" confirm="Mark this payment as received?" />
                  )}
                  {(p.status === "PENDING" || p.status === "AWAITING_VERIFICATION") && <ActionButton action={updatePaymentStatus} data={{ paymentId: p.id, status: "FAILED" }} label="Reject" confirm="Reject this payment?" />}
                  {p.status === "PAID" && mgr && <ActionButton action={updatePaymentStatus} data={{ paymentId: p.id, status: "REFUNDED" }} label="Mark refunded" confirm="Mark this payment as refunded?" />}
                </div>
              </div>
            ))}
          </Card>
        </div>
      </div>
      {!closed && (
        <Card className="mt-6">
          <h2 className="font-display text-lg font-bold">Update status</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {flow.map((s) => <ActionButton key={s} action={updateOrderStatus} data={{ orderId: o.id, status: s }} label={STATUS_LABEL[s]} />)}
            {mgr && <ActionButton action={updateOrderStatus} data={{ orderId: o.id, status: "CANCELLED" }} label="Cancel order" confirm="Cancel this order?" />}
          </div>
        </Card>
      )}
    </div>
  );
}
