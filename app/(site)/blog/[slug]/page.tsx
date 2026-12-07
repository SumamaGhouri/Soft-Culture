import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { postDate, readMinutes, renderBody } from "@/lib/blog";

export const dynamic = "force-dynamic";

const find = (slug: string) => db.post.findFirst({ where: { slug, published: true } });

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await find(params.slug);
  if (!p) return { title: "Post not found" };
  return { title: p.title, description: p.excerpt || undefined, openGraph: { title: p.title, description: p.excerpt || undefined, images: p.coverUrl ? [p.coverUrl] : undefined } };
}

export default async function Post({ params }: { params: { slug: string } }) {
  const p = await find(params.slug);
  if (!p) notFound();
  const more = await db.post.findMany({ where: { published: true, NOT: { id: p.id } }, orderBy: { publishedAt: "desc" }, take: 2, select: { slug: true, title: true } });
  return (
    <article className="mx-auto max-w-3xl px-5 pb-24 pt-28">
      <Link href="/blog" className="text-sm font-semibold text-gold">← All posts</Link>
      <p className="eyebrow mt-8">{postDate(p.publishedAt)} · {readMinutes(p.body)} min read · {p.author}</p>
      <h1 className="mt-3 font-display text-4xl font-black leading-tight sm:text-6xl">{p.title}</h1>
      {p.excerpt && <p className="mt-5 text-xl text-cream/70">{p.excerpt}</p>}
      {p.coverUrl && <img src={p.coverUrl} alt="" className="mt-10 w-full rounded-3xl object-cover" />}
      <div className="mt-8 text-lg leading-relaxed text-cream/85">{renderBody(p.body)}</div>
      <div className="dark-section mt-16 rounded-[2rem] px-8 py-10 text-center">
        <p className="font-display text-2xl font-black">Thirsty now?</p>
        <Link href="/menu" className="btn-gold mt-5">Order online</Link>
      </div>
      {more.length > 0 && (
        <div className="mt-14">
          <p className="eyebrow">Keep reading</p>
          <ul className="mt-3 space-y-2">{more.map((m) => <li key={m.slug}><Link className="font-display text-xl font-bold hover:text-gold" href={`/blog/${m.slug}`}>{m.title}</Link></li>)}</ul>
        </div>
      )}
    </article>
  );
}
