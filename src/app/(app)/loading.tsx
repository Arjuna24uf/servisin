/**
 * Skeleton instan saat berpindah halaman di dalam AppShell.
 * Selain memberi umpan balik visual <16ms, file ini mengaktifkan partial prefetch
 * Next.js App Router sehingga perpindahan menu terasa jauh lebih cepat.
 */
export default function AppLoading() {
  return (
    <div aria-busy="true" aria-label="Memuat halaman" className="mx-auto flex max-w-[1360px] animate-pulse flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-52 rounded-lg bg-border/80" />
          <div className="h-4 w-72 max-w-full rounded-md bg-border/60" />
        </div>
        <div className="hidden h-10 w-36 rounded-control bg-border/70 sm:block" />
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-28 rounded-card border border-border/60 bg-surface p-4 shadow-card">
          <div className="h-4 w-24 rounded bg-border/60" />
          <div className="mt-3 h-8 w-36 rounded bg-border/80" />
        </div>
        <div className="h-28 rounded-card border border-border/60 bg-surface p-4 shadow-card">
          <div className="h-4 w-28 rounded bg-border/60" />
          <div className="mt-3 h-8 w-24 rounded bg-border/80" />
        </div>
        <div className="hidden h-28 rounded-card border border-border/60 bg-surface p-4 shadow-card lg:block">
          <div className="h-4 w-28 rounded bg-border/60" />
          <div className="mt-3 h-8 w-24 rounded bg-border/80" />
        </div>
      </div>

      <div className="h-72 rounded-card border border-border/60 bg-surface p-5 shadow-card">
        <div className="h-5 w-44 rounded bg-border/70" />
        <div className="mt-4 space-y-3">
          <div className="h-10 w-full rounded-control bg-canvas" />
          <div className="h-10 w-full rounded-control bg-canvas" />
          <div className="h-10 w-full rounded-control bg-canvas" />
        </div>
      </div>
    </div>
  );
}
