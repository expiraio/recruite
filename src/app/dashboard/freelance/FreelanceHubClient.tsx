"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Globe,
  Briefcase,
  Euro,
  FileText,
  Target,
  Zap,
  ChevronRight,
  CheckCircle,
  Circle,
  Edit3,
  Calculator,
  BookOpen,
  RefreshCw,
} from "lucide-react";

type ProfileFreelance = {
  openToMissions: boolean;
  openToMissionsNote: string | null;
  dailyRateMin: number | null;
  dailyRateMax: number | null;
  preferredCurrency: string | null;
  workMode: string | null;
};

const CURRENCY_LABELS: Record<string, string> = {
  EUR: "€ (EUR)",
  USD: "$ (USD)",
  GBP: "£ (GBP)",
  CHF: "CHF",
};

export function FreelanceHubClient() {
  const [profile, setProfile] = useState<ProfileFreelance | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState(false);
  const [missionsCount, setMissionsCount] = useState<number | null>(null);
  const [offersError, setOffersError] = useState(false);
  const [offersLoading, setOffersLoading] = useState(true);
  const [matchingMissions, setMatchingMissions] = useState<{ id: string; title: string; companyName?: string | null; matchScore?: number }[]>([]);
  const [matchingLoading, setMatchingLoading] = useState(true);

  const fetchProfile = () => {
    setProfileError(false);
    fetch("/api/candidates/profile")
      .then((r) => r.json())
      .then((data) => {
        if (data?.id) {
          setProfile({
            openToMissions: data.openToMissions ?? false,
            openToMissionsNote: data.openToMissionsNote ?? null,
            dailyRateMin: data.dailyRateMin ?? null,
            dailyRateMax: data.dailyRateMax ?? null,
            preferredCurrency: data.preferredCurrency ?? null,
            workMode: data.workMode ?? null,
          });
        }
      })
      .catch(() => setProfileError(true))
      .finally(() => setLoading(false));
  };

  const fetchOffers = () => {
    setOffersError(false);
    setOffersLoading(true);
    fetch("/api/job-offers?employmentType=contract&limit=1&page=1")
      .then((r) => r.json())
      .then((data) => {
        setMissionsCount(typeof data?.total === "number" ? data.total : null);
      })
      .catch(() => setOffersError(true))
      .finally(() => setOffersLoading(false));
  };

  const fetchMatchingMissions = () => {
    setMatchingLoading(true);
    fetch("/api/job-offers?employmentType=contract&scoreMin=50&limit=3&page=1")
      .then((r) => r.json())
      .then((data) => {
        const list = data?.offers ?? [];
        setMatchingMissions(
          list.map((o: { id: string; title: string; company?: { companyName?: string | null } | null; matchScore?: number }) => ({
            id: o.id,
            title: o.title,
            companyName: o.company?.companyName ?? null,
            matchScore: o.matchScore,
          }))
        );
      })
      .catch(() => setMatchingMissions([]))
      .finally(() => setMatchingLoading(false));
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  useEffect(() => {
    fetchOffers();
  }, []);

  useEffect(() => {
    fetchMatchingMissions();
  }, []);

  const hasTjm = profile && (profile.dailyRateMin != null || profile.dailyRateMax != null);
  const profileComplete = profile && (profile.openToMissions || hasTjm || profile.preferredCurrency);
  const tjmLabel =
    profile?.dailyRateMin != null && profile?.dailyRateMax != null
      ? `${profile.dailyRateMin} – ${profile.dailyRateMax} €/j`
      : profile?.dailyRateMin != null
        ? `≥ ${profile.dailyRateMin} €/j`
        : profile?.dailyRateMax != null
          ? `≤ ${profile.dailyRateMax} €/j`
          : null;

  return (
    <div className="space-y-6">
      {/* Status card */}
      <Card className="card-exsit overflow-hidden">
        <CardContent className="p-6">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">
            Votre profil freelance & missions
          </h2>
          {profileError && (
            <div className="mt-4 rounded-xl border border-[var(--destructive)]/30 bg-[var(--destructive)]/10 p-3 text-sm">
              <p className="font-medium text-[var(--foreground)]">Impossible de charger votre profil</p>
              <p className="mt-0.5 text-[var(--muted-foreground)]">Vérifiez votre connexion et réessayez.</p>
              <Button type="button" variant="outline" size="sm" className="mt-3 gap-1.5" onClick={() => { setLoading(true); fetchProfile(); }}>
                <RefreshCw className="h-4 w-4" />
                Réessayer
              </Button>
            </div>
          )}
          {loading && !profileError && (
            <div className="mt-4 h-20 animate-pulse rounded-xl bg-[var(--muted)]" />
          )}
          {!loading && !profileError && profile && (
            <ul className="mt-4 space-y-3">
              <li className="flex items-center gap-3">
                {profile?.openToMissions ? (
                  <CheckCircle className="h-5 w-5 shrink-0 text-[var(--status-success)]" />
                ) : (
                  <Circle className="h-5 w-5 shrink-0 text-[var(--muted-foreground)]" />
                )}
                <span className="text-[var(--foreground)]">
                  <strong>Ouvert aux missions</strong>{" "}
                  {profile?.openToMissions
                    ? profile.openToMissionsNote
                      ? `— ${profile.openToMissionsNote}`
                      : "— visible par les recruteurs"
                    : "— non renseigné"}
                </span>
              </li>
              <li className="flex items-center gap-3">
                {hasTjm ? (
                  <Euro className="h-5 w-5 shrink-0 text-[var(--primary)]" />
                ) : (
                  <Circle className="h-5 w-5 shrink-0 text-[var(--muted-foreground)]" />
                )}
                <span className="text-[var(--foreground)]">
                  <strong>TJM</strong>{" "}
                  {tjmLabel ?? "— non renseigné (recommandé pour les missions)"}
                </span>
              </li>
              <li className="flex items-center gap-3">
                {profile?.preferredCurrency ? (
                  <CheckCircle className="h-5 w-5 shrink-0 text-[var(--primary)]" />
                ) : (
                  <Circle className="h-5 w-5 shrink-0 text-[var(--muted-foreground)]" />
                )}
                <span className="text-[var(--foreground)]">
                  <strong>Devise</strong>{" "}
                  {profile?.preferredCurrency
                    ? CURRENCY_LABELS[profile.preferredCurrency] ?? profile.preferredCurrency
                    : "— non renseigné (utile pour l'international)"}
                </span>
              </li>
            </ul>
          )}
          <Button asChild variant="outline" size="sm" className="mt-4 gap-2 rounded-xl">
            <Link href="/dashboard/profile#freelance">
              <Edit3 className="h-4 w-4" />
              Compléter mon profil freelance
            </Link>
          </Button>
          {!loading && !profileComplete && profile && (
            <div className="mt-4 rounded-xl border border-[var(--accent-teal)]/30 bg-[var(--accent-teal-bg)]/50 p-3 text-sm text-[var(--foreground)]">
              <p className="font-medium">Conseil</p>
              <p className="mt-0.5 text-[var(--muted-foreground)]">
                Renseignez « Ouvert aux missions » et votre TJM pour être visible des recruteurs qui recherchent des profils freelance.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Missions count + CTA */}
      {!offersLoading && offersError && (
        <Card className="card-exsit overflow-hidden">
          <CardContent className="p-4">
            <p className="text-sm text-[var(--muted-foreground)]">Impossible de charger le nombre de missions.</p>
            <Button type="button" variant="outline" size="sm" className="mt-3 gap-1.5" onClick={fetchOffers}>
              <RefreshCw className="h-4 w-4" />
              Réessayer
            </Button>
          </CardContent>
        </Card>
      )}
      {!offersLoading && !offersError && missionsCount === 0 && (
        <Card className="card-exsit overflow-hidden">
          <CardContent className="p-4">
            <p className="text-sm text-[var(--foreground)]">Aucune mission pour le moment.</p>
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">Consultez toutes les offres ou revenez plus tard.</p>
            <Button asChild size="sm" variant="outline" className="mt-3 gap-1.5 rounded-xl">
              <Link href="/missions">Voir les missions (public)</Link>
            </Button>
          </CardContent>
        </Card>
      )}
      {missionsCount != null && missionsCount > 0 && (
        <Card className="card-exsit overflow-hidden border-[var(--primary)]/20 bg-[var(--primary)]/5">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium text-[var(--foreground)]">
                <span className="text-[var(--primary)] font-semibold">{missionsCount}</span> mission{missionsCount !== 1 ? "s" : ""} disponible{missionsCount !== 1 ? "s" : ""}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button asChild size="sm" className="gap-1.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)]">
                  <Link href="/dashboard/jobs?employmentType=contract">
                    Mes missions
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline" className="gap-1.5 rounded-xl">
                  <Link href="/missions">Voir sur le site public</Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Missions qui matchent votre profil (candidate scored missions) */}
      {(matchingLoading || matchingMissions.length > 0) && (
        <Card className="card-exsit overflow-hidden border-[var(--primary)]/15">
          <CardContent className="p-5">
            <h2 className="text-base font-semibold text-[var(--foreground)]">
              Missions qui matchent votre profil
            </h2>
            {matchingLoading ? (
              <div className="mt-3 space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-[var(--muted)]" />
                ))}
              </div>
            ) : matchingMissions.length > 0 ? (
              <>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Offres mission/freelance avec un score de compatibilité ≥ 50 %.
                </p>
                <ul className="mt-4 space-y-2" role="list">
                  {matchingMissions.map((m) => (
                    <li key={m.id}>
                      <Link
                        href={`/offres/${m.id}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 transition-colors hover:border-[var(--primary)]/30 hover:bg-[var(--secondary)]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
                      >
                        <span className="font-medium text-[var(--foreground)]">{m.title}</span>
                        <span className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
                          {m.companyName && <span>{m.companyName}</span>}
                          {m.matchScore != null && (
                            <span className="rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-xs font-semibold text-[var(--primary)]">
                              {m.matchScore} %
                            </span>
                          )}
                          <ChevronRight className="h-4 w-4 shrink-0" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Button asChild size="sm" variant="outline" className="mt-4 gap-1.5 rounded-xl">
                  <Link href="/dashboard/jobs?employmentType=contract">
                    Voir toutes les missions
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </Button>
              </>
            ) : (
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                Aucune mission ne matche encore à 50 % ou plus. Consultez toutes les missions ci-dessous.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Quick actions */}
      <div>
        <h2 className="mb-3 text-base font-semibold text-[var(--foreground)]">Actions rapides</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/dashboard/jobs?employmentType=contract"
            className="card-exsit flex items-center gap-3 rounded-xl p-4 transition-all hover:border-[var(--primary)]/30 hover:shadow-[var(--exsit-card-shadow-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/15 text-[var(--primary)]">
              <Briefcase className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-[var(--foreground)]">Voir les missions</p>
              <p className="text-xs text-[var(--muted-foreground)]">CDD, missions, freelance</p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted-foreground)]" />
          </Link>
          <Link
            href="/missions"
            className="card-exsit flex items-center gap-3 rounded-xl p-4 transition-all hover:border-[var(--primary)]/30 hover:shadow-[var(--exsit-card-shadow-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-teal-bg)] text-[var(--accent-teal)]">
              <Briefcase className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-[var(--foreground)]">Missions (public)</p>
              <p className="text-xs text-[var(--muted-foreground)]">Page dédiée missions</p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted-foreground)]" />
          </Link>
          <Link
            href="/dashboard/jobs?workMode=remote"
            className="card-exsit flex items-center gap-3 rounded-xl p-4 transition-all hover:border-[var(--primary)]/30 hover:shadow-[var(--exsit-card-shadow-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-teal-bg)] text-[var(--accent-teal)]">
              <Globe className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-[var(--foreground)]">Offres 100% télétravail</p>
              <p className="text-xs text-[var(--muted-foreground)]">Remote uniquement</p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted-foreground)]" />
          </Link>
          <Link
            href="/dashboard/tools/tjm"
            className="card-exsit flex items-center gap-3 rounded-xl p-4 transition-all hover:border-[var(--primary)]/30 hover:shadow-[var(--exsit-card-shadow-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--secondary)] text-[var(--primary)]">
              <Calculator className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-[var(--foreground)]">Simuler mon TJM</p>
              <p className="text-xs text-[var(--muted-foreground)]">Portage & freelance</p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted-foreground)]" />
          </Link>
        </div>
      </div>

      {/* Features reminder */}
      <Card className="card-exsit rounded-2xl border-[var(--primary)]/20 bg-[var(--primary)]/5">
        <CardContent className="p-6">
          <h2 className="text-base font-semibold text-[var(--foreground)]">
            Pour les freelances & nomades
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-[var(--muted-foreground)]" role="list">
            <li className="flex items-center gap-2">
              <FileText className="h-4 w-4 shrink-0 text-[var(--primary)]" />
              <strong className="text-[var(--foreground)]">Pre-Hire</strong> : mini-missions payées (50–150 €) même si vous n&apos;êtes pas retenu.
            </li>
            <li className="flex items-center gap-2">
              <Target className="h-4 w-4 shrink-0 text-[var(--primary)]" />
              <strong className="text-[var(--foreground)]">Bounties</strong> : récompenses scout quand un candidat que vous recommandez est embauché.
            </li>
            <li className="flex items-center gap-2">
              <Zap className="h-4 w-4 shrink-0 text-[var(--primary)]" />
              <strong className="text-[var(--foreground)]">Deals</strong> : réductions formations, outils et avantages membres.
            </li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline" className="gap-1.5 rounded-xl">
              <Link href="/aide/freelances-nomades">
                <BookOpen className="h-4 w-4" />
                Guide freelances & nomades
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="gap-1.5 rounded-xl">
              <Link href="/freelances">Voir les freelances (public)</Link>
            </Button>
            <Button asChild size="sm" variant="ghost" className="gap-1.5 rounded-xl text-[var(--muted-foreground)]">
              <Link href="/dashboard/deals">Voir les deals</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
