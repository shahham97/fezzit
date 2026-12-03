export default function PublicLoading() {
  return (
    <div className="mx-auto max-w-7xl px-5 sm:px-8 py-24 space-y-6 animate-pulse">
      <div className="h-3 w-28 rounded bg-gold/25" />
      <div className="h-10 w-2/3 rounded bg-white/10" />
      <div className="h-4 w-1/2 rounded bg-white/[0.06]" />
      <div className="pt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="h-48 rounded-2xl bg-white/[0.04] border border-white/[0.07]" />
        <div className="h-48 rounded-2xl bg-white/[0.04] border border-white/[0.07]" />
        <div className="h-48 rounded-2xl bg-white/[0.04] border border-white/[0.07]" />
      </div>
    </div>
  );
}
