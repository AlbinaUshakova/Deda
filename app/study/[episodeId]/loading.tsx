export default function Loading() {
  return (
    <main className="app-screen-fixed min-h-screen bg-transparent px-[clamp(14px,3.6vw,48px)] py-[clamp(16px,2.6vh,32px)] lg:pl-[124px]">
      <div className="mx-auto w-full max-w-[980px] animate-pulse">
        <div className="mb-4 flex justify-end gap-2">
          <div className="h-9 w-28 rounded-full bg-white/60" />
          <div className="h-9 w-28 rounded-full bg-white/60" />
        </div>
        <div className="mx-auto mb-3 h-3 w-16 rounded-full bg-white/50" />
        <div className="mx-auto mb-8 h-1.5 w-48 rounded-full bg-white/45" />
        <div className="mx-auto h-[420px] max-w-[760px] rounded-[30px] bg-white/68 shadow-[0_20px_44px_rgba(15,23,42,0.08)]" />
      </div>
    </main>
  );
}
