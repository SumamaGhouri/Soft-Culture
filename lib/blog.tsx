import type { ReactNode } from "react";

/** Posts are plain text: blank line = new paragraph, "## " = heading, "- " = bullet list. No raw HTML is ever rendered. */
export function renderBody(text: string): ReactNode[] {
  return text.replace(/\r/g, "").split(/\n{2,}/).map((block, i) => {
    const b = block.trim();
    if (!b) return null;
    if (b.startsWith("## ")) return <h2 key={i} className="mt-12 font-display text-2xl font-extrabold sm:text-3xl">{b.slice(3)}</h2>;
    const lines = b.split("\n");
    if (lines.every((l) => l.trim().startsWith("- "))) {
      return <ul key={i} className="mt-5 list-disc space-y-2 pl-6">{lines.map((l, j) => <li key={j}>{l.trim().slice(2)}</li>)}</ul>;
    }
    return <p key={i} className="mt-5">{b}</p>;
  });
}
export const readMinutes = (text: string) => Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200));
export const postDate = (d: Date | string | null) => d ? new Date(d).toLocaleDateString("en-PK", { timeZone: "Asia/Karachi", dateStyle: "long" }) : "";
