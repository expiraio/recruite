import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { Card, CardContent } from "@/components/ui/card";

export default function OffreDetailLoading() {
  return (
    <>
      <PublicHeader />
      <main id="main-content" className="min-h-screen bg-[var(--feed-bg)]">
        <div className="layout-container max-w-3xl py-8 sm:py-12">
          <div className="mb-4 h-4 w-48 animate-pulse rounded bg-[var(--muted)]" />
          <div className="mb-6 h-5 w-32 animate-pulse rounded bg-[var(--muted)]" />

          <div className="space-y-6">
            <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] shadow-sm">
              <CardContent className="p-6 sm:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="h-14 w-14 shrink-0 rounded-xl bg-[var(--muted)] animate-pulse" />
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="h-8 w-3/4 rounded bg-[var(--muted)] animate-pulse" />
                    <div className="h-5 w-1/2 rounded bg-[var(--muted)] animate-pulse" />
                    <div className="flex flex-wrap gap-2">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="h-7 w-20 rounded-full bg-[var(--muted)] animate-pulse" />
                      ))}
                    </div>
                    <div className="h-5 w-40 rounded bg-[var(--muted)] animate-pulse" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden rounded-2xl border-[var(--card-border)] shadow-sm">
              <CardContent className="p-6 sm:p-8">
                <div className="h-5 w-48 rounded bg-[var(--muted)] animate-pulse" />
                <div className="mt-4 space-y-2">
                  <div className="h-4 w-full rounded bg-[var(--muted)]/70 animate-pulse" />
                  <div className="h-4 w-full rounded bg-[var(--muted)]/70 animate-pulse" />
                  <div className="h-4 w-4/5 rounded bg-[var(--muted)]/70 animate-pulse" />
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden rounded-2xl border-2 border-[var(--primary)]/30 bg-[var(--secondary)]/30 p-6 sm:p-8">
              <div className="h-5 w-56 rounded bg-[var(--muted)] animate-pulse" />
              <div className="mt-2 h-4 w-full max-w-md rounded bg-[var(--muted)]/70 animate-pulse" />
              <div className="mt-4 flex gap-3">
                <div className="h-10 w-44 rounded-full bg-[var(--muted)] animate-pulse" />
                <div className="h-10 w-48 rounded-full bg-[var(--muted)] animate-pulse" />
              </div>
            </Card>
          </div>
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
