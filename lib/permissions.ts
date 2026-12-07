import type { Role } from "./guard";

const ALL: Role[] = ["SUPER_ADMIN", "MANAGER", "CASHIER", "KITCHEN"];
const OFFICE: Role[] = ["SUPER_ADMIN", "MANAGER", "CASHIER"];
const MGR: Role[] = ["SUPER_ADMIN", "MANAGER"];

export const ADMIN_NAV: { href: string; label: string; roles: Role[] }[] = [
  { href: "/admin", label: "Dashboard", roles: OFFICE },
  { href: "/admin/orders", label: "Orders", roles: OFFICE },
  { href: "/admin/kitchen", label: "Kitchen", roles: ALL },
  { href: "/admin/products", label: "Products", roles: MGR },
  { href: "/admin/categories", label: "Categories", roles: MGR },
  { href: "/admin/customizations", label: "Customizations", roles: MGR },
  { href: "/admin/inventory", label: "Inventory", roles: MGR },
  { href: "/admin/coupons", label: "Coupons", roles: MGR },
  { href: "/admin/delivery", label: "Delivery", roles: MGR },
  { href: "/admin/payment-methods", label: "Payments", roles: MGR },
  { href: "/admin/blog", label: "Blog", roles: MGR },
  { href: "/admin/content", label: "Website content", roles: MGR },
  { href: "/admin/settings", label: "Brand & settings", roles: ["SUPER_ADMIN"] },
  { href: "/admin/staff", label: "Staff", roles: ["SUPER_ADMIN"] },
  { href: "/admin/account", label: "My account", roles: ALL },
];
export const ROLE_LABEL: Record<Role, string> = { SUPER_ADMIN: "Super Admin", MANAGER: "Manager", CASHIER: "Cashier", KITCHEN: "Kitchen" };
