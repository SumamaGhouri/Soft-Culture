import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import PostCard from "@/components/PostCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Blog", description: "Stories, recipes and news from Soft Culture." };

export default async function Blog() {
  const [{ brand }, posts] = await Promise.all([
    getSettings(),
    db.post.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" }, take: 60 }),
  ]);
  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-28">
      <p className="eyebrow">The Soft Culture journal</p>
      <h1 className="mt-2 font-display text-5xl font-black sm:text-7xl">Stories &amp; sips.</h1>
      <p className="mt-4 max-w-xl text-lg text-cream/70">Coffee know-how, new menu drops and the story behind every cup.</p>
      {posts.length === 0
        ? <p className="mt-16 text-cream/60">New posts are on the way. Check back soon.</p>
        : <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{posts.map((p) => <PostCard key={p.id} p={p} icon={brand.logoIconUrl} />)}</div>}
    </div>
  );
}
