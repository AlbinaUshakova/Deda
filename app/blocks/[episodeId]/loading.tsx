export default function Loading() {
  return (
    <main className="app-screen-fixed min-h-screen bg-transparent px-3 py-8 lg:pl-[124px] sm:px-4 md:px-6">
      <div className="mx-auto w-full max-w-[980px] animate-pulse">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="h-9 w-64 rounded-full bg-white/60" />
          <div className="h-9 w-28 rounded-full bg-white/60" />
        </div>
        <div className="mx-auto h-[520px] max-w-[860px] rounded-[32px] bg-white/68 shadow-[0_20px_44px_rgba(15,23,42,0.08)]" />
      </div>
    </main>
  );
}
