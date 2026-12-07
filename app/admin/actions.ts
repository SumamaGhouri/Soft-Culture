"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import type { OrderStatus, PaymentStatus, Role } from "@prisma/client";
import { db } from "@/lib/db";
import { requireRole, type Role as R } from "@/lib/guard";
import { ok, fail, type Result } from "@/lib/result";

// Every action re-checks the caller's role on the server. Hiding a button is never the only protection.
const need = (...roles: R[]) => requireRole(...roles);
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const int = (f: FormData, k: string, d = 0) => { const n = Math.round(Number(str(f, k))); return Number.isFinite(n) && str(f, k) !== "" ? n : d; };
const flag = (f: FormData, k: string) => f.get(k) === "on";
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
const safeUrl = (u: string) => (/^(https?:\/\/|\/)/.test(u) ? u : "");
const audit = (uid: string, action: string, detail?: string) => db.auditLog.create({ data: { userId: uid, action, detail } }).catch(() => null);
const MGR: R[] = ["SUPER_ADMIN", "MANAGER"];
const DENY = fail("You do not have permission to do that.");

/* ------------------------------ Orders ------------------------------ */
const STATUSES: OrderStatus[] = ["RECEIVED", "CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

export async function updateOrderStatus(fd: FormData): Promise<Result> {
  const s = await need("SUPER_ADMIN", "MANAGER", "CASHIER", "KITCHEN");
  if (!s) return DENY;
  const id = str(fd, "orderId");
  const status = str(fd, "status") as OrderStatus;
  if (!STATUSES.includes(status)) return fail("Invalid status");
  if (s.role === "KITCHEN" && status !== "PREPARING" && status !== "READY") return fail("Kitchen staff can only mark Preparing or Ready.");
  if (status === "CANCELLED" && !MGR.includes(s.role)) return fail("Only a manager can cancel an order.");
  const o = await db.order.findUnique({ where: { id } });
  if (!o) return fail("Order not found");
  if (o.status === status) return ok();
  if (o.status === "DELIVERED" || o.status === "CANCELLED") return fail("This order is already closed.");
  if (status === "OUT_FOR_DELIVERY" && o.type !== "DELIVERY") return fail("Only delivery orders can go out for delivery.");

  await db.$transaction(async (tx) => {
    await tx.order.update({ where: { id }, data: { status } });
    // Loyalty: 1 point per Rs 100, awarded once when the order is delivered.
    if (status === "DELIVERED" && o.customerId) await tx.customer.update({ where: { id: o.customerId }, data: { points: { increment: Math.floor(o.total / 100) } } });
    // Inventory: deduct recipe ingredients once, the first time the order reaches the kitchen stages.
    if (["PREPARING", "READY", "OUT_FOR_DELIVERY", "DELIVERED"].includes(status) && (await tx.stockMovement.count({ where: { orderId: id } })) === 0) {
      const items = await tx.orderItem.findMany({ where: { orderId: id, productId: { not: null } } });
      const use = new Map<string, number>();
      for (const it of items) {
        const lines = await tx.recipeLine.findMany({ where: { productId: it.productId! } });
        for (const l of lines) use.set(l.ingredientId, (use.get(l.ingredientId) ?? 0) + l.qty * it.qty);
      }
      for (const [ingredientId, qty] of use) {
        await tx.ingredient.update({ where: { id: ingredientId }, data: { stock: { decrement: qty } } });
        await tx.stockMovement.create({ data: { ingredientId, delta: -qty, reason: `Order #${o.number}`, orderId: id } });
      }
    }
  });
  await audit(s.uid, "ORDER_STATUS", `#${o.number} ${o.status} -> ${status}`);
  for (const p of ["/admin", "/admin/orders", "/admin/kitchen"]) revalidatePath(p);
  return ok();
}

export async function updatePaymentStatus(fd: FormData): Promise<Result> {
  const s = await need("SUPER_ADMIN", "MANAGER", "CASHIER");
  if (!s) return DENY;
  const status = str(fd, "status") as PaymentStatus;
  const pay = await db.payment.findUnique({ where: { id: str(fd, "paymentId") } });
  if (!pay) return fail("Payment not found");
  if (status === "REFUNDED") {
    if (!MGR.includes(s.role)) return fail("Only a manager can mark a refund.");
    if (pay.status !== "PAID") return fail("Only paid payments can be refunded.");
  } else if (status === "PAID" || status === "FAILED") {
    if (pay.status === "PAID" || pay.status === "REFUNDED") return fail("This payment is already final.");
  } else return fail("Invalid status");
  await db.payment.update({ where: { id: pay.id }, data: { status, verifiedBy: s.uid } });
  await audit(s.uid, `PAYMENT_${status}`, pay.id);
  revalidatePath("/admin/orders"); revalidatePath("/admin");
  return ok();
}

/* ------------------------------ Catalog ------------------------------ */
export async function saveProduct(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  const id = str(fd, "id");
  const name = str(fd, "name");
  if (name.length < 2) return fail("Enter a product name");
  const categoryId = str(fd, "categoryId");
  if (!(await db.category.findUnique({ where: { id: categoryId } }))) return fail("Choose a category");
  const basePrice = clamp(int(fd, "basePrice"), 0, 200000);
  let slug = slugify(name);
  const clash = await db.product.findUnique({ where: { slug } });
  if (clash && clash.id !== id) slug += "-" + Math.random().toString(36).slice(2, 6);
  const calories = int(fd, "calories", -1);
  const data = {
    name, slug, description: str(fd, "description").slice(0, 600), imageUrl: safeUrl(str(fd, "imageUrl")) || null, basePrice, categoryId,
    prepMinutes: clamp(int(fd, "prepMinutes", 5), 1, 120), available: flag(fd, "available"), featured: flag(fd, "featured"), bestSeller: flag(fd, "bestSeller"),
    allergens: str(fd, "allergens").split(",").map((a) => a.trim()).filter(Boolean).slice(0, 12),
    nutrition: calories >= 0 ? { calories } : undefined,
  };
  const groupIds = fd.getAll("groupIds").map(String);
  const p = await db.$transaction(async (tx) => {
    const row = id ? await tx.product.update({ where: { id }, data }) : await tx.product.create({ data });
    await tx.productGroup.deleteMany({ where: { productId: row.id } });
    if (groupIds.length) await tx.productGroup.createMany({ data: groupIds.map((groupId, i) => ({ productId: row.id, groupId, sortOrder: i })) });
    return row;
  });
  await audit(s.uid, id ? "PRODUCT_UPDATED" : "PRODUCT_CREATED", p.name);
  revalidatePath("/menu"); revalidatePath("/");
  return ok(id ? "Product saved." : "Product created.");
}

export async function toggleProduct(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  const p = await db.product.findUnique({ where: { id: str(fd, "id") } });
  if (!p) return fail("Not found");
  await db.product.update({ where: { id: p.id }, data: { available: !p.available } });
  revalidatePath("/menu"); revalidatePath("/admin/products");
  return ok();
}

export async function deleteProduct(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  const id = str(fd, "id");
  await db.$transaction([db.review.deleteMany({ where: { productId: id } }), db.product.delete({ where: { id } })]);
  await audit(s.uid, "PRODUCT_DELETED", id);
  revalidatePath("/menu"); revalidatePath("/admin/products");
  return ok();
}

export async function saveCategory(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  const id = str(fd, "id"), name = str(fd, "name");
  if (name.length < 2) return fail("Enter a category name");
  const data = { name, sortOrder: int(fd, "sortOrder"), active: flag(fd, "active") };
  if (id) await db.category.update({ where: { id }, data });
  else {
    let slug = slugify(name);
    if (await db.category.findUnique({ where: { slug } })) slug += "-" + Math.random().toString(36).slice(2, 5);
    await db.category.create({ data: { ...data, slug } });
  }
  revalidatePath("/menu"); revalidatePath("/admin/categories");
  return ok();
}
export async function deleteCategory(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  const id = str(fd, "id");
  if (await db.product.count({ where: { categoryId: id } })) return fail("Move or delete this category's products first.");
  await db.category.delete({ where: { id } });
  revalidatePath("/menu"); revalidatePath("/admin/categories");
  return ok();
}

/** Options textarea format, one per line:  Name | extra price | default | off */
export async function saveGroup(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  const id = str(fd, "id"), name = str(fd, "name");
  if (name.length < 2) return fail("Enter a group name");
  const required = flag(fd, "required");
  const maxSelect = clamp(int(fd, "maxSelect", 1), 1, 20);
  const minSelect = clamp(int(fd, "minSelect", required ? 1 : 0), 0, maxSelect);
  const opts = str(fd, "options").split("\n").map((l) => l.trim()).filter(Boolean).map((line, i) => {
    const [n, p, ...rest] = line.split("|").map((x) => x.trim());
    const flags = rest.map((x) => x.toLowerCase());
    return { name: (n ?? "").slice(0, 60), extraPrice: clamp(Math.round(Number(p) || 0), 0, 5000), isDefault: flags.includes("default"), active: !flags.includes("off"), sortOrder: i };
  });
  if (opts.length === 0 || opts.some((o) => !o.name)) return fail("Add at least one option, one per line.");
  if (opts.length > 40) return fail("Too many options (40 max).");
  const data = { name, required, minSelect: required ? Math.max(1, minSelect) : minSelect, maxSelect, active: flag(fd, "active") };
  await db.$transaction(async (tx) => {
    const g = id ? await tx.customizationGroup.update({ where: { id }, data }) : await tx.customizationGroup.create({ data });
    await tx.customizationOption.deleteMany({ where: { groupId: g.id } }); // past orders keep their own copy of what was chosen
    await tx.customizationOption.createMany({ data: opts.map((o) => ({ ...o, groupId: g.id })) });
  });
  revalidatePath("/menu"); revalidatePath("/admin/customizations");
  return ok("Group saved.");
}
export async function deleteGroup(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  await db.customizationGroup.delete({ where: { id: str(fd, "id") } });
  revalidatePath("/menu"); revalidatePath("/admin/customizations");
  return ok();
}

/* ------------------------------ Store ------------------------------ */
export async function saveZone(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  const id = str(fd, "id"), name = str(fd, "name");
  if (name.length < 2) return fail("Enter an area name");
  const fa = str(fd, "freeAbove");
  const data = { name, fee: clamp(int(fd, "fee"), 0, 5000), freeAbove: fa === "" ? null : clamp(int(fd, "freeAbove"), 0, 1000000), minOrder: clamp(int(fd, "minOrder"), 0, 100000), etaMinutes: clamp(int(fd, "etaMinutes", 45), 5, 480), active: flag(fd, "active") };
  if (id) await db.deliveryZone.update({ where: { id }, data }); else await db.deliveryZone.create({ data });
  revalidatePath("/checkout"); revalidatePath("/admin/delivery");
  return ok();
}
export async function deleteZone(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  await db.deliveryZone.delete({ where: { id: str(fd, "id") } });
  revalidatePath("/checkout"); revalidatePath("/admin/delivery");
  return ok();
}

export async function saveCoupon(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  const id = str(fd, "id");
  const code = str(fd, "code").toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  if (code.length < 3) return fail("Code needs at least 3 letters or numbers");
  const type = str(fd, "type") === "FIXED" ? "FIXED" : "PERCENT";
  const value = clamp(int(fd, "value"), 1, type === "PERCENT" ? 100 : 100000);
  const exp = str(fd, "expiresAt"), lim = str(fd, "usageLimit");
  const data = {
    code, type: type as "FIXED" | "PERCENT", value, minOrder: clamp(int(fd, "minOrder"), 0, 1000000),
    expiresAt: exp ? new Date(exp + "T23:59:59+05:00") : null, usageLimit: lim === "" ? null : clamp(int(fd, "usageLimit"), 1, 1000000),
    categoryId: str(fd, "categoryId") || null, productId: str(fd, "productId") || null, active: flag(fd, "active"),
  };
  try { if (id) await db.coupon.update({ where: { id }, data }); else await db.coupon.create({ data }); }
  catch (e: any) { if (e?.code === "P2002") return fail("That code already exists"); throw e; }
  revalidatePath("/admin/coupons");
  return ok();
}
export async function deleteCoupon(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  await db.coupon.delete({ where: { id: str(fd, "id") } });
  revalidatePath("/admin/coupons");
  return ok();
}

async function setSetting(key: string, value: object) {
  await db.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  revalidatePath("/", "layout");
}
const HEX = /^#[0-9a-fA-F]{6}$/;

export async function saveBrand(fd: FormData): Promise<Result> {
  const s = await need("SUPER_ADMIN"); if (!s) return DENY;
  const colors = { ink: str(fd, "c_ink"), cocoa: str(fd, "c_cocoa"), gold: str(fd, "c_gold"), cream: str(fd, "c_cream") };
  if (Object.values(colors).some((c) => !HEX.test(c))) return fail("Colors must look like #c9a24a");
  const name = str(fd, "name");
  if (name.length < 2) return fail("Enter the brand name");
  await setSetting("brand", {
    name, tagline: str(fd, "tagline").slice(0, 160), description: str(fd, "description").slice(0, 400),
    logoUrl: safeUrl(str(fd, "logoUrl")) || "/brand/logo-stacked-black.png", logoIconUrl: safeUrl(str(fd, "logoIconUrl")) || "/brand/logo-icon-black.png",
    instagram: safeUrl(str(fd, "instagram")), colors,
  });
  await audit(s.uid, "BRAND_UPDATED");
  return ok("Brand saved.");
}
export async function saveContact(fd: FormData): Promise<Result> {
  const s = await need("SUPER_ADMIN"); if (!s) return DENY;
  const phone = str(fd, "phone").replace(/[^\d+]/g, ""), whatsapp = str(fd, "whatsapp").replace(/\D/g, "");
  if (phone.length < 10 || whatsapp.length < 10) return fail("Enter valid phone and WhatsApp numbers (WhatsApp with country code, e.g. 923134800160)");
  await setSetting("contact", { phone, whatsapp, address: str(fd, "address").slice(0, 200) });
  return ok("Contact saved.");
}
export async function saveHours(fd: FormData): Promise<Result> {
  const s = await need("SUPER_ADMIN"); if (!s) return DENY;
  const open = str(fd, "open"), close = str(fd, "close");
  if (!/^\d{2}:\d{2}$/.test(open) || !/^\d{2}:\d{2}$/.test(close) || open >= close) return fail("Opening time must be earlier than closing time");
  await setSetting("hours", { open, close, tz: process.env.STORE_TIMEZONE ?? "Asia/Karachi", onlineOrdersEnabled: flag(fd, "onlineOrdersEnabled") });
  return ok("Hours saved.");
}
export async function saveStore(fd: FormData): Promise<Result> {
  const s = await need("SUPER_ADMIN"); if (!s) return DENY;
  await setSetting("store", { physicalStoreOpen: flag(fd, "physicalStoreOpen"), currency: "PKR", taxPercent: clamp(Number(str(fd, "taxPercent")) || 0, 0, 30) });
  return ok("Store settings saved.");
}
export async function saveContent(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  const key = str(fd, "key");
  if (!/^[a-z0-9-]{2,30}$/.test(key)) return fail("Invalid section");
  const body = {
    subtitle: str(fd, "subtitle").slice(0, 160), text: str(fd, "text").slice(0, 800), ctaLabel: str(fd, "ctaLabel").slice(0, 40),
    ctaHref: /^(\/|https?:\/\/)/.test(str(fd, "ctaHref")) ? str(fd, "ctaHref") : "", imageUrl: safeUrl(str(fd, "imageUrl")), videoUrl: safeUrl(str(fd, "videoUrl")),
  };
  const data = { title: str(fd, "title").slice(0, 120) || key, body, enabled: flag(fd, "enabled"), sortOrder: int(fd, "sortOrder") };
  await db.contentSection.upsert({ where: { key }, update: data, create: { key, ...data } });
  revalidatePath("/"); revalidatePath("/about");
  return ok("Section saved.");
}

/* ------------------------------ Inventory ------------------------------ */
export async function saveIngredient(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  const id = str(fd, "id"), name = str(fd, "name"), unit = str(fd, "unit");
  if (!name || !unit) return fail("Enter a name and unit (g, ml, pcs)");
  const data = { name, unit, lowAt: Math.max(0, Number(str(fd, "lowAt")) || 0), costPerUnit: str(fd, "costPerUnit") === "" ? null : Math.max(0, Number(str(fd, "costPerUnit")) || 0) };
  try { if (id) await db.ingredient.update({ where: { id }, data }); else await db.ingredient.create({ data: { ...data, stock: Math.max(0, Number(str(fd, "stock")) || 0) } }); }
  catch (e: any) { if (e?.code === "P2002") return fail("That ingredient already exists"); throw e; }
  revalidatePath("/admin/inventory");
  return ok();
}
export async function adjustStock(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  const delta = Number(str(fd, "delta"));
  if (!Number.isFinite(delta) || delta === 0) return fail("Enter an amount to add (or a negative number to remove)");
  const reason = str(fd, "reason") || "Adjustment";
  await db.$transaction([
    db.ingredient.update({ where: { id: str(fd, "ingredientId") }, data: { stock: { increment: delta } } }),
    db.stockMovement.create({ data: { ingredientId: str(fd, "ingredientId"), delta, reason: reason.slice(0, 80) } }),
  ]);
  await audit(s.uid, "STOCK_ADJUST", `${str(fd, "ingredientId")} ${delta} ${reason}`);
  revalidatePath("/admin/inventory");
  return ok();
}

/* ------------------------------ Account & staff ------------------------------ */
export async function changePassword(fd: FormData): Promise<Result> {
  const s = await need("SUPER_ADMIN", "MANAGER", "CASHIER", "KITCHEN"); if (!s) return DENY;
  const cur = String(fd.get("current") ?? ""), next = String(fd.get("next") ?? ""), again = String(fd.get("again") ?? "");
  if (next.length < 8) return fail("New password must be at least 8 characters.");
  if (next !== again) return fail("The new passwords do not match.");
  if (next === cur) return fail("Choose a password different from the current one.");
  const u = await db.user.findUnique({ where: { id: s.uid } });
  if (!u || !(await bcrypt.compare(cur, u.passwordHash))) return fail("Your current password is not correct.");
  if (next.toLowerCase() === u.username.toLowerCase()) return fail("The password cannot be your username.");
  await db.user.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(next, 12), mustChangePw: false } });
  await audit(s.uid, "PASSWORD_CHANGED");
  revalidatePath("/admin", "layout");
  return ok("Password changed.");
}

export async function createStaff(fd: FormData): Promise<Result> {
  const s = await need("SUPER_ADMIN"); if (!s) return DENY;
  const username = str(fd, "username"), name = str(fd, "name"), role = str(fd, "role") as Role, password = String(fd.get("password") ?? "");
  if (username.length < 3 || name.length < 2) return fail("Enter a username and name");
  if (!["SUPER_ADMIN", "MANAGER", "CASHIER", "KITCHEN"].includes(role)) return fail("Choose a role");
  if (password.length < 8) return fail("Password must be at least 8 characters");
  try { await db.user.create({ data: { username, name, role, passwordHash: await bcrypt.hash(password, 12), mustChangePw: true } }); }
  catch (e: any) { if (e?.code === "P2002") return fail("That username is taken"); throw e; }
  await audit(s.uid, "STAFF_CREATED", `${username} (${role})`);
  revalidatePath("/admin/staff");
  return ok("Staff account created. They must change the password at first login.");
}
export async function updateStaff(fd: FormData): Promise<Result> {
  const s = await need("SUPER_ADMIN"); if (!s) return DENY;
  const id = str(fd, "id"), role = str(fd, "role") as Role, active = flag(fd, "active"), pw = String(fd.get("password") ?? "");
  if (id === s.uid && (!active || role !== "SUPER_ADMIN")) return fail("You cannot deactivate or demote your own account.");
  if (!["SUPER_ADMIN", "MANAGER", "CASHIER", "KITCHEN"].includes(role)) return fail("Choose a role");
  if (pw && pw.length < 8) return fail("Password must be at least 8 characters");
  await db.user.update({ where: { id }, data: { role, active, ...(pw ? { passwordHash: await bcrypt.hash(pw, 12), mustChangePw: true } : {}) } });
  await audit(s.uid, "STAFF_UPDATED", `${id} ${role} ${active ? "active" : "inactive"}${pw ? " pw-reset" : ""}`);
  revalidatePath("/admin/staff");
  return ok();
}

// ---------- Blog ----------
export async function savePost(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  const id = str(fd, "id"), title = str(fd, "title");
  if (title.length < 3) return fail("Enter a post title");
  const published = flag(fd, "published");
  const data = {
    title, excerpt: str(fd, "excerpt").slice(0, 300), body: String(fd.get("body") ?? "").slice(0, 40000),
    coverUrl: safeUrl(str(fd, "coverUrl")) || null, author: str(fd, "author") || "Soft Culture", published,
  };
  if (id) {
    const old = await db.post.findUnique({ where: { id }, select: { publishedAt: true, slug: true } });
    if (!old) return fail("Post not found");
    await db.post.update({ where: { id }, data: { ...data, publishedAt: published ? old.publishedAt ?? new Date() : null } });
    revalidatePath(`/blog/${old.slug}`);
  } else {
    let slug = slugify(title);
    if (await db.post.findUnique({ where: { slug } })) slug += "-" + Math.random().toString(36).slice(2, 5);
    await db.post.create({ data: { ...data, slug, publishedAt: published ? new Date() : null } });
  }
  revalidatePath("/blog"); revalidatePath("/"); revalidatePath("/admin/blog");
  return ok();
}
export async function deletePost(fd: FormData): Promise<Result> {
  const s = await need(...MGR); if (!s) return DENY;
  const p = await db.post.delete({ where: { id: str(fd, "id") } }).catch(() => null);
  if (p) revalidatePath(`/blog/${p.slug}`);
  revalidatePath("/blog"); revalidatePath("/"); revalidatePath("/admin/blog");
  return ok();
}
