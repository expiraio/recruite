export default function OffreDetailLoading() {
  return (
    <div className="layout-container max-w-3xl py-8 sm:py-12">
      <div className="mb-6 h-4 w-48 animate-pulse rounded bg-[var(--muted)]" />
      <div className="mb-6 h-4 w-36 animate-pulse rounded bg-[var(--muted)]" />
      <div className="space-y-6">
        <div className="h-48 animate-pulse rounded-2xl bg-[var(--muted)]" />
        <div className="h-64 animate-pulse rounded-2xl bg-[var(--muted)]" />
        <div className="h-32 animate-pulse rounded-2xl bg-[var(--muted)]" />
      </div>
      <p className="sr-only" role="status">Chargement de l&apos;offre…</p>
    </div>
  );
}
