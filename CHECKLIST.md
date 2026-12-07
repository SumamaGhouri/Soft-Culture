# Project checklist

Status key: DONE = written and reviewed · PARTIAL = works but incomplete · TODO = not started.
Nothing has been run against a real database or browser yet (see "Not yet verified").

## Phases
| Phase | Status | Notes |
|---|---|---|
| 1 Architecture + brand | DONE | Brand = Soft Culture, logo kept original black, files in `public/brand`, editable in Admin → Brand & settings |
| 2 Design system | DONE | Cream/black/brown/gold tokens as CSS variables (editable colors), glass cards, buttons, dark sections |
| 3 Animated homepage | DONE | Logo reveal, word reveals, parallax hero, marquee, pinned GSAP scroll story, Lenis, custom cursor, magnetic buttons, intro loader, reduced-motion support |
| 4 Products + customization | DONE | Dynamic menu, search/category filter, customizer modal with live price, admin builder for groups/options (required, min/max, default, off, reusable) |
| 5 Cart + checkout | DONE | Persistent cart, server-calculated totals, coupons, delivery, tax |
| 6 Delivery + payments | PARTIAL | Delivery zones, hours, min order, free threshold DONE. Manual local payments + add-merchant DONE. **Live gateways (Safepay/JazzCash/Easypaisa) TODO** |
| 7 Admin dashboard | DONE | Login, roles, dashboard, orders, products, categories, customizations, coupons, delivery, payments, website content, brand/settings, staff, account |
| 8 POS + receipts | PARTIAL | Receipts (58mm / 80mm, print, save as PDF) DONE. **POS screen TODO** |
| 9 Inventory + kitchen | PARTIAL | Kitchen display DONE. Ingredients, stock history, low-stock alerts, auto-deduction code DONE. **Recipe editor screen TODO** |
| 10 Accounts, loyalty, analytics | PARTIAL | Customers saved at checkout, points earned (1 per Rs 100 on delivery). **Customer login, redeem points, favorites, reorder, reviews, Google Analytics TODO** |
| 11 Security + testing | PARTIAL | Pricing/coupon/delivery unit tests (14 passing). **Integration and browser tests TODO** |
| 12 Deployment | PARTIAL | README has deploy + backup steps. Migrations folder is created by your first `prisma migrate dev` |

## Not built yet (next passes)
1. POS screen (cashier ordering, discounts, payment, receipt).
2. Reports page with CSV/PDF export, product profitability, payment and inventory reports.
3. Customers admin page and customer accounts (login, order history, favorites, reorder, points redemption).
4. Reviews and testimonials (model exists; no UI, so the homepage shows none rather than fake ones).
5. Live payment gateways with webhooks and refunds (needs merchant accounts).
6. Email receipts (Resend), WhatsApp Business API notifications, Google Maps delivery pin, Google Analytics, Sentry.
7. Recipe editor, newsletter signup, social gallery, promo banner manager.
8. Permissions editor (roles are fixed today: Super Admin, Manager, Cashier, Kitchen).

## Not yet verified (needs your machine)
`npm install`, `prisma migrate`, `next build`, real database, real browser. The pricing rules are tested; the rest was only type-checked against stand-in module stubs.

## Blog
- [x] Blog posts (admin: Blog; public: /blog and /blog/[slug]), drafts and published, cover image, summary, read time, latest posts on the home page, 3 sample posts in the seed
- [x] 3D drink hero (three.js) on the home page
- [x] 3D cards and drag-to-spin drink viewer in the real menu (used when a product has no photo)
- [ ] Blog: comments, categories and tags, RSS and sitemap
