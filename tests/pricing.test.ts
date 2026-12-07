import test from "node:test";
import assert from "node:assert/strict";
import { priceProduct, couponDiscount, computeTotals, deliveryQuote, PricingError, type ProductRow, type CouponRow } from "../lib/pricing-core";

const latte: ProductRow = {
  id: "p1", name: "Soft Latte", basePrice: 650, available: true, categoryId: "c1",
  groups: [
    { id: "milk", name: "Milk", required: true, minSelect: 1, maxSelect: 1, active: true, options: [
      { id: "reg", name: "Regular Milk", extraPrice: 0, active: true }, { id: "oat", name: "Oat Milk", extraPrice: 150, active: true }, { id: "off", name: "Soy Milk", extraPrice: 100, active: false } ] },
    { id: "size", name: "Size", required: true, minSelect: 1, maxSelect: 1, active: true, options: [
      { id: "m", name: "Medium", extraPrice: 100, active: true }, { id: "l", name: "Large", extraPrice: 200, active: true } ] },
    { id: "extras", name: "Extras", required: false, minSelect: 0, maxSelect: 2, active: true, options: [
      { id: "shot", name: "Extra Espresso Shot", extraPrice: 150, active: true }, { id: "van", name: "Vanilla Syrup", extraPrice: 100, active: true }, { id: "car", name: "Caramel Syrup", extraPrice: 100, active: true } ] },
  ],
};
const thrown = (f: () => unknown, re?: RegExp) => assert.throws(f, (e: unknown) => e instanceof PricingError && (!re || re.test((e as Error).message)));

test("journey: oat milk + large + extra shot = 650+150+200+150, times 2", () => {
  const l = priceProduct(latte, ["oat", "l", "shot"], 2);
  assert.equal(l.unitPrice, 1150);
  assert.equal(l.lineTotal, 2300);
  assert.deepEqual(l.options.map((o) => o.optionName).sort(), ["Extra Espresso Shot", "Large", "Oat Milk"]);
});
test("required group missing is rejected", () => thrown(() => priceProduct(latte, ["l"], 1), /Milk/));
test("two choices in a single-select group is rejected", () => thrown(() => priceProduct(latte, ["reg", "oat", "l"], 1), /Too many/));
test("max selections enforced", () => thrown(() => priceProduct(latte, ["reg", "l", "shot", "van", "car"], 1), /Too many/));
test("inactive option is rejected", () => thrown(() => priceProduct(latte, ["off", "l"], 1), /not available/));
test("option from another product is rejected", () => thrown(() => priceProduct(latte, ["reg", "l", "foreign"], 1), /Invalid customization/));
test("unavailable product and bad quantity are rejected", () => {
  thrown(() => priceProduct({ ...latte, available: false }, ["reg", "l"], 1));
  thrown(() => priceProduct(latte, ["reg", "l"], 0));
  thrown(() => priceProduct(latte, ["reg", "l"], 51));
});

const line = (id: string, cat: string, total: number) => ({ productId: id, categoryId: cat, name: id, unitPrice: total, qty: 1, lineTotal: total, options: [] });
const coupon = (o: Partial<CouponRow> = {}): CouponRow => ({ code: "T", type: "PERCENT", value: 10, minOrder: 0, expiresAt: null, usageLimit: null, usedCount: 0, categoryId: null, productId: null, active: true, ...o });

test("percent coupon", () => assert.equal(couponDiscount(coupon(), [line("a", "c1", 1000)]).discount, 100));
test("fixed coupon cannot exceed eligible amount", () => assert.equal(couponDiscount(coupon({ type: "FIXED", value: 5000 }), [line("a", "c1", 700)]).discount, 700));
test("category coupon discounts only that category", () => assert.equal(couponDiscount(coupon({ categoryId: "c2" }), [line("a", "c1", 1000), line("b", "c2", 500)]).discount, 50));
test("coupon not matching the cart is rejected", () => thrown(() => couponDiscount(coupon({ productId: "zzz" }), [line("a", "c1", 1000)]), /does not apply/));
test("coupon rules: minimum, expiry, limit, inactive, missing", () => {
  thrown(() => couponDiscount(coupon({ minOrder: 2000 }), [line("a", "c1", 1000)]), /Minimum/);
  thrown(() => couponDiscount(coupon({ expiresAt: new Date(Date.now() - 1000) }), [line("a", "c1", 1000)]), /expired/);
  thrown(() => couponDiscount(coupon({ usageLimit: 3, usedCount: 3 }), [line("a", "c1", 1000)]), /limit/);
  thrown(() => couponDiscount(coupon({ active: false }), [line("a", "c1", 1000)]), /Invalid/);
  thrown(() => couponDiscount(null, [line("a", "c1", 1000)]), /Invalid/);
});
test("totals add delivery, payment fee and tax after discount", () => {
  const t = computeTotals({ subtotal: 2000, discount: 200, deliveryFee: 150, paymentFee: 0, taxPercent: 10 });
  assert.deepEqual(t, { subtotal: 2000, discount: 200, deliveryFee: 150, paymentFee: 0, tax: 180, total: 2130 });
});
test("delivery: minimum order, free threshold, inactive zone", () => {
  const z = { name: "Zone A", fee: 150, freeAbove: 2500, minOrder: 500, active: true, etaMinutes: 45 };
  assert.deepEqual(deliveryQuote(z, 1000), { fee: 150, etaMinutes: 45 });
  assert.equal(deliveryQuote(z, 2500).fee, 0);
  thrown(() => deliveryQuote(z, 400), /Minimum order/);
  thrown(() => deliveryQuote({ ...z, active: false }, 1000));
  thrown(() => deliveryQuote(null, 1000));
});
