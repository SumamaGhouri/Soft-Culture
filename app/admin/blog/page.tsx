import { db } from "@/lib/db";
import { requirePage } from "@/lib/guard";
import { ActionButton, ImageField, SaveForm } from "@/components/admin/forms";
import { Card, Check, Field, PageHead, when } from "@/components/admin/ui";
import { savePost, deletePost } from "../actions";

export const dynamic = "force-dynamic";

export default async function BlogAdmin() {
  await requirePage("SUPER_ADMIN", "MANAGER");
  const posts = await db.post.findMany({ orderBy: { createdAt: "desc" } });
  const form = (p?: (typeof posts)[number]) => (
    <>
      {p && <input type="hidden" name="id" value={p.id} />}
      <Field label="Title"><input className="input" name="title" defaultValue={p?.title} required /></Field>
      <Field label="Short summary" hint="Shown on cards and in search results (up to 300 characters)"><textarea className="input" name="excerpt" rows={2} maxLength={300} defaultValue={p?.excerpt} /></Field>
      <Field label="Article" hint='Leave a blank line between paragraphs. Start a line with "## " for a heading and "- " for bullet points.'><textarea className="input" name="body" rows={12} defaultValue={p?.body} /></Field>
      <ImageField name="coverUrl" label="Cover image URL (optional)" defaultValue={p?.coverUrl ?? ""} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Author"><input className="input" name="author" defaultValue={p?.author ?? "Soft Culture"} /></Field>
        <div className="flex items-end"><Check name="published" label="Published (visible on the website)" defaultChecked={p?.published} /></div>
      </div>
    </>
  );
  return (
    <div className="max-w-3xl">
      <PageHead title="Blog" />
      <div className="space-y-4">
        <Card>
          <h2 className="mb-3 font-display text-lg font-bold">Write a new post</h2>
          <SaveForm action={savePost} resetOnOk submitLabel="Save post" className="space-y-3">{form()}</SaveForm>
        </Card>
        {posts.map((p) => (
          <Card key={p.id}>
            <p className="mb-3 text-xs text-cream/60">{p.published ? `Published ${p.publishedAt ? when(p.publishedAt) : ""}` : "Draft"} · /blog/{p.slug}</p>
            <SaveForm action={savePost} className="space-y-3">{form(p)}</SaveForm>
            <div className="mt-3"><ActionButton action={deletePost} data={{ id: p.id }} label="Delete post" confirm={`Delete "${p.title}"?`} /></div>
          </Card>
        ))}
        {posts.length === 0 && <p className="text-sm text-cream/60">No posts yet. Write the first one above.</p>}
      </div>
    </div>
  );
}
