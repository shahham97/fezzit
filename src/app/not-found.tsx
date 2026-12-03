import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 bg-obsidian text-silver">
      <div className="max-w-md text-center space-y-5">
        <p className="text-xs uppercase tracking-[0.25em] text-gold">404 — Not found</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
          This page doesn&apos;t exist.
        </h1>
        <p className="text-sm text-steel leading-relaxed">
          The address may have moved or been typed incorrectly. Head back to the main site to continue exploring.
        </p>
        <div className="pt-2 flex items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center px-5 py-2.5 rounded-lg bg-gold text-obsidian text-sm font-semibold hover:opacity-90 transition"
          >
            Back to home
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center px-5 py-2.5 rounded-lg border border-white/15 text-sm text-silver hover:border-gold/50 transition"
          >
            Contact us
          </Link>
        </div>
      </div>
    </main>
  );
}
