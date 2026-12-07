"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <div className="mx-auto max-w-md px-5 py-32 text-center"><h1 className="font-display text-4xl font-black">Something went wrong</h1><p className="mt-3 text-cream/70">Please try again. If it keeps happening, message us on WhatsApp.</p><button onClick={reset} className="btn-gold mt-8">Try again</button></div>;
}
