export default function OffresLoading() {
  return (
    <div className="layout-container max-w-6xl py-8 sm:py-12">
      <div className="mb-8 animate-pulse">
        <div className="h-4 w-32 rounded bg-[var(--muted)]" />
        <div className="mt-3 h-10 w-64 rounded bg-[var(--muted)]" />
        <div className="mt-4 h-4 max-w-2xl rounded bg-[var(--muted)]" />
      </div>
      <div className="space-y-3" role="status" aria-label="Chargement des offres">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 shrink-0 rounded-xl bg-[var(--muted)]" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-5 w-3/4 rounded bg-[var(--muted)]" />
                <div className="h-4 w-1/2 rounded bg-[var(--muted)]" />
                <div className="h-3 w-1/3 rounded bg-[var(--muted)]" />
              </div>
            </div>
          </div>
        ))}
        <p className="text-sm text-[var(--muted-foreground)]">Chargement des offres…</p>
      </div>
    </div>
  );
}
