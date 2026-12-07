import Link from "next/link";
export default function NotFound() {
  return <div className="mx-auto max-w-md px-5 py-32 text-center"><h1 className="font-display text-5xl font-black gold-text">Not found</h1><p className="mt-3 text-cream/70">That page does not exist.</p><Link href="/" className="btn-gold mt-8">Home</Link></div>;
}
