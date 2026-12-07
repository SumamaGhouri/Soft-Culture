import { withAuth } from "next-auth/middleware";

// Everything under /admin needs a session except the login page. Roles are enforced again on the server in each page/action.
export default withAuth({ pages: { signIn: "/admin/login" } });

export const config = { matcher: ["/admin/((?!login).*)", "/admin"] };
