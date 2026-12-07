import Link from "next/link";
import { postDate, readMinutes } from "@/lib/blog";

export type PostLite = { slug: string; title: string; excerpt: string; body: string; coverUrl: string | null; publishedAt: Date | null };

export default function PostCard({ p, icon }: { p: PostLite; icon: string }) {
  return (
    <Link href={`/blog/${p.slug}`} className="group glass flex flex-col overflow-hidden rounded-3xl transition hover:-translate-y-1">
      <div className="aspect-[16/10] overflow-hidden">
        {p.coverUrl
          ? <img src={p.coverUrl} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
          : <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-gold-light/35 via-espresso to-cocoa/25"><img src={icon} alt="" className="h-1/2 w-auto opacity-90" /></div>}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="eyebrow">{postDate(p.publishedAt)} · {readMinutes(p.body)} min read</p>
        <h3 className="mt-2 font-display text-xl font-bold leading-snug">{p.title}</h3>
        {p.excerpt && <p className="mt-2 line-clamp-3 text-sm text-cream/65">{p.excerpt}</p>}
        <span className="mt-auto pt-5 text-sm font-semibold text-gold">Read more →</span>
      </div>
    </Link>
  );
}
