import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "./db";

// Simple in-memory throttle: 5 failed logins per username+minute window. Use Redis/Upstash in multi-instance production.
const fails = new Map<string, { n: number; at: number }>();
function throttled(u: string) {
  const f = fails.get(u);
  return !!f && Date.now() - f.at < 60_000 && f.n >= 5;
}
function noteFail(u: string) {
  const f = fails.get(u);
  fails.set(u, !f || Date.now() - f.at >= 60_000 ? { n: 1, at: Date.now() } : { n: f.n + 1, at: f.at });
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  pages: { signIn: "/admin/login" },
  providers: [
    CredentialsProvider({
      name: "Staff",
      credentials: { username: {}, password: {} },
      async authorize(c) {
        const username = c?.username?.trim();
        if (!username || !c?.password || throttled(username)) return null;
        const u = await db.user.findUnique({ where: { username } });
        const ok = !!u && u.active && (await bcrypt.compare(c.password, u.passwordHash));
        if (!ok || !u) { noteFail(username); return null; }
        await db.auditLog.create({ data: { userId: u.id, action: "LOGIN" } });
        return { id: u.id, name: u.name, role: u.role, mustChangePw: u.mustChangePw } as never;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) { token.role = (user as any).role; token.mustChangePw = (user as any).mustChangePw; token.uid = user.id; }
      return token;
    },
    async session({ session, token }) {
      (session as any).role = token.role;
      (session as any).uid = token.uid;
      (session as any).mustChangePw = token.mustChangePw;
      return session;
    },
  },
};
