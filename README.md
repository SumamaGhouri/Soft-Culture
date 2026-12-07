# Soft Culture: website, admin and ordering platform

Next.js 14 · TypeScript · Tailwind · Prisma + PostgreSQL · Auth.js (next-auth) · GSAP · Framer Motion · Lenis

The customer website and the `/admin` dashboard share one database and one set of business rules.
See **CHECKLIST.md** for exactly what is finished and what is next.

## Brand rule
The Soft Culture logo is always shown in its **original black**. The site uses a cream / black / brown / gold palette so the logo sits on a light surface (or on a cream badge inside dark sections). Logo files: `public/brand/`.

## Run it locally
```bash
npm install
# edit .env: set DATABASE_URL to your PostgreSQL database
npx prisma migrate dev --name init     # creates the tables (and the migrations folder)
npm run db:seed                         # creates the admin + DEMO products, sample payments
npm run dev                             # http://localhost:3000   admin: http://localhost:3000/admin
npm test                                # pricing/coupon/delivery rules
```

### Admin login
`/admin` signs in with the username and password in `.env` (`ADMIN_USERNAME`, `ADMIN_PASSWORD`). The seed stores only a **bcrypt hash**; the password is never in the source code. The first login shows a banner asking you to change it (Admin → My account). Use a stronger password before going live.

## Payments (temporary, no cards)
Checkout offers only: Cash on Delivery, Cash at Pickup, and sample manual transfers (JazzCash, Easypaisa, Bank). For a transfer the customer sees your account details, pays in their app, and enters the transaction ID. The order stays **“To verify”** until staff press *Verified, mark paid* on the order page. Nothing is ever marked paid automatically.

* **Make the samples real:** Admin → Payments → type your account title and number into each sample (they say “SAMPLE” until you do).
* **Add a merchant:** Admin → Payments → *Add a payment method / merchant* (NayaPay, Raast, another bank, etc.).
* **Card payments:** hidden at checkout until a card merchant is added. You can store gateway keys (encrypted with `ENCRYPTION_KEY`) today, but the live gateway connection (Safepay/JazzCash/Easypaisa APIs, webhooks, refunds) is **not built yet**. It needs merchant accounts and each provider's current official docs.
* Duplicate protection: a transaction ID can only be used once per method; checkout requests are idempotent.

## How prices stay safe
The browser sends only product ids, option ids and quantities. `lib/pricing-core.ts` prices every line from the database, enforces required/min/max choices, rejects inactive or foreign options, applies coupons and delivery rules, and `lib/quote.ts` is the single calculator used both by the cart preview and by the real order. Order lines store a snapshot of names and prices, so later price changes never alter old receipts.

## Deploy (Vercel + Neon, for example)
1. Create a managed PostgreSQL database; copy its connection string.
2. Push the code to a **private** Git repository (`.env` is git-ignored).
3. Import it in Vercel. Add the env vars from `.env.example` (generate `NEXTAUTH_SECRET` with `openssl rand -base64 32`, `ENCRYPTION_KEY` with `openssl rand -hex 32`, set `NEXTAUTH_URL` to your domain).
4. Run once against the production database: `npx prisma migrate deploy` then `npm run db:seed`.
5. Delete the DEMO products/coupon in the admin and enter your real menu.

## Backups
Turn on automated backups/point-in-time recovery at your database host (Neon, Supabase and Railway all offer it). Extra manual copy: `pg_dump "$DATABASE_URL" -Fc -f softculture-$(date +%F).dump`; restore with `pg_restore -d "$DATABASE_URL" --clean softculture-YYYY-MM-DD.dump`. Test a restore before launch.

## Images and video
Add `CLOUDINARY_URL=cloudinary://KEY:SECRET@CLOUD_NAME` to enable the Upload buttons (images up to 4 MB). Until then paste image URLs. For the scroll-controlled coffee video, upload an mp4 to Cloudinary and paste its URL in Admin → Website content → process. Use a short, heavily compressed clip; without a video the site shows the drawn animation. Reduced-motion visitors get a plain list.

## Security notes
* Roles (Super Admin, Manager, Cashier, Kitchen) are re-checked on the server for every page and action, from the database.
* Login throttling and public-API rate limits are in-memory (per server instance). Use Upstash/Redis if you run several instances.
* Admin pages are `noindex`. Cookies/CSRF are handled by Auth.js and Next.js server actions.
