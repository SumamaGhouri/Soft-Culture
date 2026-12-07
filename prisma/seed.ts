import { PrismaClient, PaymentMethodType } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  // --- First admin: from env, stored hashed. Never hardcoded in source. ---
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) throw new Error("Set ADMIN_USERNAME and ADMIN_PASSWORD in .env before seeding");
  await db.user.upsert({
    where: { username },
    update: {},
    create: {
      username, name: username, role: "SUPER_ADMIN", mustChangePw: true,
      passwordHash: await bcrypt.hash(password, 12),
    },
  });

  // --- Brand + business settings (editable in dashboard) ---
  const settings: Record<string, unknown> = {
    brand: {
      name: "Soft Culture",
      tagline: "Coffee | Iced Coffee | Teas | Mocktails | Energizer",
      description: "Soft Culture is a modern coffee house serving coffee, iced coffee, teas, mocktails and energizers.",
      logoUrl: "/brand/logo-stacked-black.png",
      logoIconUrl: "/brand/logo-icon-black.png",
      colors: { ink: "#0d0b09", cocoa: "#3b2416", gold: "#c9a24a", cream: "#f6f0e6" },
      instagram: "https://www.instagram.com/softculture.official/",
    },
    contact: { phone: "03134800160", whatsapp: "923134800160", address: "Online only for now. Physical store coming soon." },
    hours: { open: "08:00", close: "13:00", tz: "Asia/Karachi", onlineOrdersEnabled: true },
    store: { physicalStoreOpen: false, currency: "PKR", taxPercent: 0 },
  };
  for (const [key, value] of Object.entries(settings)) {
    await db.siteSetting.upsert({ where: { key }, update: {}, create: { key, value: value as object } });
  }

  // --- DEMO DATA (clearly labeled; delete from dashboard before launch) ---
  const cats = ["Coffee", "Iced Coffee", "Tea", "Mocktails", "Energizer"];
  const catRows: Record<string, string> = {};
  for (const [i, name] of cats.entries()) {
    const slug = name.toLowerCase().replace(/\s+/g, "-");
    const c = await db.category.upsert({ where: { slug }, update: {}, create: { name, slug, sortOrder: i } });
    catRows[name] = c.id;
  }

  const mk = async (name: string, required: boolean, maxSelect: number, opts: [string, number, boolean?][]) => {
    const existing = await db.customizationGroup.findFirst({ where: { name } });
    if (existing) return existing;
    return db.customizationGroup.create({
      data: {
        name, required, minSelect: required ? 1 : 0, maxSelect,
        options: { create: opts.map(([n, p, d], i) => ({ name: n, extraPrice: p, isDefault: !!d, sortOrder: i })) },
      },
    });
  };
  const milk = await mk("Milk", true, 1, [["Regular Milk", 0, true], ["Oat Milk", 150], ["Almond Milk", 150], ["Coconut Milk", 150], ["Soy Milk", 100]]);
  const size = await mk("Size", true, 1, [["Small", 0], ["Medium", 100, true], ["Large", 200]]);
  const extras = await mk("Extras", false, 4, [["Extra Espresso Shot", 150], ["Vanilla Syrup", 100], ["Caramel Syrup", 100], ["Hazelnut Syrup", 100], ["Whipped Cream", 80]]);
  const sweet = await mk("Sweetness", true, 1, [["No Sugar", 0], ["Less Sugar", 0], ["Normal", 0, true], ["Extra Sweet", 0]]);

  const products: [string, string, number, string[], boolean, boolean][] = [
    ["Soft Latte", "Coffee", 650, ["Milk", "Size", "Extras", "Sweetness"], true, true],
    ["Cappuccino", "Coffee", 600, ["Milk", "Size", "Extras", "Sweetness"], true, false],
    ["Iced Americano", "Iced Coffee", 550, ["Size", "Extras", "Sweetness"], false, true],
    ["Iced Caramel Latte", "Iced Coffee", 750, ["Milk", "Size", "Extras", "Sweetness"], true, false],
    ["Masala Chai", "Tea", 400, ["Size", "Sweetness"], false, false],
    ["Blue Lagoon Mocktail", "Mocktails", 700, ["Size"], false, false],
  ];
  const groupByName: Record<string, string> = { Milk: milk.id, Size: size.id, Extras: extras.id, Sweetness: sweet.id };
  for (const [name, cat, price, groups, featured, best] of products) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await db.product.upsert({
      where: { slug }, update: {},
      create: {
        name, slug, basePrice: price, categoryId: catRows[cat], featured, bestSeller: best,
        description: "Demo item. Edit or delete from the dashboard.",
        groups: { create: groups.map((g, i) => ({ groupId: groupByName[g], sortOrder: i })) },
      },
    });
  }

  if ((await db.deliveryZone.count()) === 0) {
    await db.deliveryZone.create({ data: { name: "Default Zone (demo)", fee: 150, freeAbove: 2500, minOrder: 500, etaMinutes: 45 } });
  }
  if ((await db.coupon.count()) === 0) {
    await db.coupon.create({ data: { code: "WELCOME10", type: "PERCENT", value: 10, minOrder: 800 } });
  }

  if ((await db.post.count()) === 0) {
    const now = Date.now(), day = 86400000;
    const P = [
      { slug: "how-to-order-the-perfect-iced-latte", title: "How to order the perfect iced latte", excerpt: "Milk, size, syrup, sweetness: four choices that change everything in the cup.", body: "An iced latte is simple, which is why the small choices matter.\n\n## Start with the milk\n\nRegular milk is creamy and classic. Oat milk is rounder and slightly sweet, almond is lighter and nutty. Each plant milk adds a little to the price on our menu.\n\n## Then the size and the sweetness\n\n- Medium is our most ordered size\n- Ask for less sugar if you add a syrup\n- Extra espresso shot makes it bolder, not bitter\n\n## Finish with a syrup\n\nVanilla, caramel and hazelnut all work cold. Try one first, then build from there." },
      { slug: "why-we-are-online-first", title: "Why Soft Culture starts online", excerpt: "Our physical store is coming soon. Until then, the whole menu comes to your door.", body: "We wanted to get the drinks right before the room.\n\nOrdering is open from 8 AM to 1 PM, pickup or delivery, and you can follow every order from received to delivered.\n\n## What is next\n\nA physical Soft Culture store is coming soon. Follow us on Instagram to be the first to know." },
      { slug: "iced-coffee-vs-cold-brew", title: "Iced coffee or something lighter?", excerpt: "A quick guide to coffee, tea, mocktails and energizers on our menu.", body: "Not every craving is coffee.\n\n## Want a boost\n\nIced coffee and the Charge Up Energizer are the bold picks.\n\n## Want something bright\n\nOur mocktails are citrus-forward and caffeine free.\n\n## Want something warm\n\nMasala chai is the cozy choice, with cinnamon on the side." },
    ];
    for (const [i, p] of P.entries()) await db.post.create({ data: { ...p, published: true, publishedAt: new Date(now - i * 3 * day) } });
  }

  // --- Payment methods: SAMPLE ONLY. No card method exists until a card merchant is added in the dashboard. ---
  const methods: { code: string; name: string; type: PaymentMethodType; requiresProof: boolean; instructions: string; acct?: string }[] = [
    { code: "cod", name: "Cash on Delivery", type: "CASH_ON_DELIVERY", requiresProof: false, instructions: "Pay the rider in cash when your order arrives." },
    { code: "cash-pickup", name: "Cash at Pickup", type: "CASH_AT_PICKUP", requiresProof: false, instructions: "Pay at the counter when you collect your order." },
    { code: "jazzcash", name: "JazzCash (sample)", type: "WALLET_MANUAL", requiresProof: true, acct: "SAMPLE - set your number in Dashboard > Payment Methods", instructions: "Send the exact total from your JazzCash app, then enter the transaction ID. SAMPLE ONLY." },
    { code: "easypaisa", name: "Easypaisa (sample)", type: "WALLET_MANUAL", requiresProof: true, acct: "SAMPLE - set your number in Dashboard > Payment Methods", instructions: "Send the exact total from your Easypaisa app, then enter the transaction ID. SAMPLE ONLY." },
    { code: "bank", name: "Bank Transfer (sample)", type: "BANK_TRANSFER", requiresProof: true, acct: "SAMPLE - set bank details in Dashboard > Payment Methods", instructions: "Transfer the exact total, then enter the reference number. SAMPLE ONLY." },
  ];
  for (const [i, m] of methods.entries()) {
    await db.paymentMethod.upsert({
      where: { code: m.code }, update: {},
      create: { code: m.code, name: m.name, type: m.type, requiresProof: m.requiresProof, instructions: m.instructions, accountNumber: m.acct, sortOrder: i },
    });
  }
  console.log("Seed complete.");
}

main().finally(() => db.$disconnect());
