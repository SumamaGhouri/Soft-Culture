import { requirePage } from "@/lib/guard";
import { getContent } from "@/lib/settings";
import { mergeContent } from "@/lib/content-defaults";
import { SaveForm, ImageField } from "@/components/admin/forms";
import { Card, Check, Field, PageHead } from "@/components/admin/ui";
import { saveContent } from "../actions";

export const dynamic = "force-dynamic";
const HELP: Record<string, string> = {
  hero: "Top of the homepage. Video URL (optional) plays quietly behind the logo.",
  featured: "Shows products marked Featured or Best seller.",
  process: "The scroll-driven coffee sequence. Add a video URL to scrub a real video with the scroll.",
  story: "Brand story block. Also shown on the About page.",
  offer: "Dark promotional banner. Mention a coupon code you created under Coupons.",
  location: "Hours, location and contact cards (uses Brand & settings).",
};

export default async function Content() {
  await requirePage("SUPER_ADMIN", "MANAGER");
  const sections = mergeContent(await getContent());
  return (
    <div className="max-w-3xl">
      <PageHead title="Website content" />
      <p className="-mt-4 mb-6 text-sm text-cream/60">Turn homepage sections on or off, change their wording and reorder them with the Order number (lowest first).</p>
      <div className="space-y-5">
        {sections.map((s) => (
          <Card key={s.key}>
            <h2 className="font-display text-lg font-bold capitalize">{s.key}</h2>
            <p className="mb-3 text-xs text-cream/60">{HELP[s.key]}</p>
            <SaveForm action={saveContent}>
              <input type="hidden" name="key" value={s.key} />
              <div className="grid gap-3 sm:grid-cols-[1fr_6rem]"><Field label="Title"><input className="input" name="title" defaultValue={s.title} /></Field><Field label="Order"><input className="input" name="sortOrder" type="number" defaultValue={s.sortOrder} /></Field></div>
              <Field label="Small heading"><input className="input" name="subtitle" defaultValue={s.body.subtitle} /></Field>
              <Field label="Text"><textarea className="input" name="text" rows={3} defaultValue={s.body.text} /></Field>
              <div className="grid gap-3 sm:grid-cols-2"><Field label="Button label"><input className="input" name="ctaLabel" defaultValue={s.body.ctaLabel} /></Field><Field label="Button link"><input className="input" name="ctaHref" defaultValue={s.body.ctaHref} placeholder="/menu" /></Field></div>
              <Field label="Image"><ImageField name="imageUrl" defaultValue={s.body.imageUrl} /></Field>
              <Field label="Video URL (mp4/webm)"><input className="input" name="videoUrl" defaultValue={s.body.videoUrl} placeholder="https://..." /></Field>
              <Check name="enabled" label="Show this section" defaultChecked={s.enabled} />
            </SaveForm>
          </Card>
        ))}
      </div>
    </div>
  );
}
