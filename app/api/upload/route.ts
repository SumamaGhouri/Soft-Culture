import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { requireRole } from "@/lib/guard";

const TYPES = ["image/png", "image/jpeg", "image/webp"];

// Signed upload to Cloudinary. Needs CLOUDINARY_URL=cloudinary://KEY:SECRET@CLOUD_NAME on the server.
export async function POST(req: Request) {
  if (!(await requireRole("SUPER_ADMIN", "MANAGER"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const m = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/.exec(process.env.CLOUDINARY_URL ?? "");
  if (!m) return NextResponse.json({ error: "Image upload is not set up yet. Paste an image URL instead, or add CLOUDINARY_URL." }, { status: 501 });
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File) || !TYPES.includes(file.type)) return NextResponse.json({ error: "Choose a PNG, JPG or WebP image" }, { status: 400 });
  if (file.size > 4 * 1024 * 1024) return NextResponse.json({ error: "Image must be under 4 MB" }, { status: 400 });
  const [, key, secret, cloud] = m;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const folder = "softculture";
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest("hex");
  const fd = new FormData();
  fd.set("file", file); fd.set("api_key", key); fd.set("timestamp", timestamp); fd.set("folder", folder); fd.set("signature", signature);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: fd });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.secure_url) return NextResponse.json({ error: "Upload failed" }, { status: 502 });
  return NextResponse.json({ url: d.secure_url });
}
