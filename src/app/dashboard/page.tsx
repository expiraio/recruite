import { auth } from "@/auth";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Users, Search, Heart, Phone, LayoutDashboard, FileText, Briefcase, Building2, UserCheck, MapPin, Sparkles, Target, MessageSquare, Zap, CheckSquare, Clock, Bookmark, Euro } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getRelevantOffersForCandidate, type RelevantOfferItem } from "@/lib/relevant-offers";
import { LazyCandidateBlocks } from "@/components/dashboard/LazyCandidateBlocks";
import { OnboardingBanner } from "@/components/dashboard/OnboardingBanner";

const QUICK_LINK_CLASS = "flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-3.5 text-left shadow-[var(--shadow-sm)] transition-all duration-200 hover:border-[var(--primary)]/25 hover:shadow-[var(--shadow)]";

export default async function DashboardPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role ?? "candidate";

  if (role === "agency") redirect("/dashboard/agency");

  const userId = (session?.user as { id?: string } | undefined)?.id;

  const candidateCount =
    role === "recruiter"
      ? await prisma.candidateProfile.count({ where: { status: "active" } })
      : null;

  let savedSearchesCount: number | null = null;
  let favoritesCount: number | null = null;
  let contactsUsedThisMonth: number | null = null;
  let monthlyContactLimit: number | null = null;
  let subscriptionPlan: string | null = null;
  let subscriptionStatus: string | null = null;
  let subscriptionEndDate: Date | null = null;
  let recruiterOffersCount: number | null = null;
  let recruiterPublishedOffersCount: number | null = null;
  let recruiterConnectionsCount: number | null = null;
  let pendingConnectionsCount: number | null = null;
  let applicationsCount: number | null = null;
  if (role === "recruiter" && userId) {
    const recruiterProfile = await prisma.recruiterProfile.findUnique({
      where: { userId },
      select: {
        id: true,
        contactsUsedThisMonth: true,
        monthlyContactLimit: true,
        subscriptionPlan: true,
        subscriptionStatus: true,
        subscriptionEndDate: true,
      },
    });
    if (recruiterProfile) {
      try {
        const db = prisma as unknown as {
          savedSearch: { count: (args: { where: { recruiterId: string } }) => Promise<number> };
          recruiterFavorite: { count: (args: { where: { recruiterId: string } }) => Promise<number> };
          jobOffer: { count: (args: { where: { recruiterId: string } }) => Promise<number> };
          recruiterConnection: { count: (args: { where: { recruiterId: string; status: string } }) => Promise<number> };
        };
        const [savedSearches, favorites, offers, publishedOffers, connections, pending, applications] = await Promise.all([
          db.savedSearch.count({ where: { recruiterId: recruiterProfile.id } }),
          db.recruiterFavorite.count({ where: { recruiterId: recruiterProfile.id } }),
          db.jobOffer.count({ where: { recruiterId: recruiterProfile.id } }),
          prisma.jobOffer.count({ where: { recruiterId: recruiterProfile.id, status: "published" } }),
          db.recruiterConnection.count({ where: { recruiterId: recruiterProfile.id, status: "accepted" } }),
          db.recruiterConnection.count({ where: { recruiterId: recruiterProfile.id, status: "pending" } }),
          prisma.jobApplication.count({ where: { jobOffer: { recruiterId: recruiterProfile.id } } }),
        ]);
        savedSearchesCount = savedSearches;
        favoritesCount = favorites;
        recruiterOffersCount = offers;
        recruiterPublishedOffersCount = publishedOffers;
        recruiterConnectionsCount = connections;
        pendingConnectionsCount = pending;
        applicationsCount = applications;
      } catch {
        savedSearchesCount = 0;
        favoritesCount = 0;
        recruiterOffersCount = 0;
        recruiterPublishedOffersCount = 0;
        recruiterConnectionsCount = 0;
        pendingConnectionsCount = 0;
        applicationsCount = 0;
      }
      contactsUsedThisMonth = recruiterProfile.contactsUsedThisMonth;
      monthlyContactLimit = recruiterProfile.monthlyContactLimit;
      subscriptionPlan = recruiterProfile.subscriptionPlan;
      subscriptionStatus = recruiterProfile.subscriptionStatus;
      subscriptionEndDate = recruiterProfile.subscriptionEndDate;
    }
  }

  const [candidateProfile, relevantOffers, userCount] = await Promise.all([
    role === "candidate" && userId
      ? prisma.candidateProfile.findUnique({
          where: { userId },
          select: { profileCompleteness: true, cvFileUrl: true },
        })
      : null,
    role === "candidate" && userId ? getRelevantOffersForCandidate(userId, 6) : [],
    role === "admin" ? prisma.user.count({ where: { deletedAt: null } }) : null,
  ]);

  const greetingName = session?.user?.name ?? session?.user?.email ?? "Utilisateur";
  const firstName = greetingName.split(/[\s@]/)[0];
  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="dashboard-greeting">
          Bonjour, {firstName}
        </h1>
        <p className="dashboard-subtitle">
          {role === "admin" ? "Administration" : role === "recruiter" ? "Espace recruteur" : "Espace candidat"}
        </p>
        <Link href="/aide" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-[var(--primary)] hover:underline">
          Découvrir la plateforme et l&apos;aide
        </Link>
      </div>

      {role === "candidate" && (
        <OnboardingBanner
          variant="candidate"
          candidateHasCv={!!candidateProfile?.cvFileUrl}
          candidateCompleteness={candidateProfile?.profileCompleteness ?? 0}
        />
      )}
      {role === "recruiter" && (
        <OnboardingBanner
          variant="recruiter"
          recruiterOffersCount={recruiterPublishedOffersCount ?? 0}
        />
      )}

      {/* Raccourcis / Quick actions */}
      {role === "candidate" && (
        <section className="mb-8" aria-label="Raccourcis">
          <h2 className="dashboard-section-heading mb-1 flex items-center gap-2">
            <Zap className="h-5 w-5 text-[var(--primary)]" />
            Raccourcis
          </h2>
          <p className="dashboard-card-desc mb-3">Accédez rapidement aux principales fonctionnalités de votre espace.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <Link href="/dashboard/profile" className={QUICK_LINK_CLASS} aria-label="Aller à Mon profil">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--secondary)] text-[var(--primary)]">
                <LayoutDashboard className="h-5 w-5" />
              </div>
              <div>
                <span className="dashboard-card-desc font-medium text-[var(--foreground)]">Mon profil</span>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Compléter vos infos et CV</p>
              </div>
            </Link>
            <Link href="/dashboard/jobs" className={QUICK_LINK_CLASS} aria-label="Voir les offres d'emploi">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--secondary)] text-[var(--primary)]">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <span className="dashboard-card-desc font-medium text-[var(--foreground)]">Offres</span>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Parcourir et postuler</p>
              </div>
            </Link>
            <Link href="/dashboard/companies" className={QUICK_LINK_CLASS} aria-label="Voir l'annuaire des entreprises">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success)]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <span className="dashboard-card-desc font-medium text-[var(--foreground)]">Entreprises</span>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Annuaire qui recrutent</p>
              </div>
            </Link>
            <Link href="/dashboard/jobs/applications" className={QUICK_LINK_CLASS} aria-label="Voir mes candidatures">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--status-amber-bg)] text-[var(--status-amber)]">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <span className="dashboard-card-desc font-medium text-[var(--foreground)]">Candidatures</span>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Enregistrées et postulées</p>
              </div>
            </Link>
            <Link href="/dashboard/saved-offers" className={QUICK_LINK_CLASS} aria-label="Voir les offres enregistrées">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]">
                <Bookmark className="h-5 w-5" />
              </div>
              <div>
                <span className="dashboard-card-desc font-medium text-[var(--foreground)]">Enregistrées</span>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Offres à postuler plus tard</p>
              </div>
            </Link>
            <Link href="/dashboard/chat" className={QUICK_LINK_CLASS} aria-label="Ouvrir l'assistant IA">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-violet-bg)] text-[var(--accent-violet)]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <span className="dashboard-card-desc font-medium text-[var(--foreground)]">Assistant</span>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Conseils CV et entretien</p>
              </div>
            </Link>
            <Link href="/dashboard/tools" className={QUICK_LINK_CLASS} aria-label="Outils freelance et portage">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/15 text-[var(--primary)]">
                <Euro className="h-5 w-5" />
              </div>
              <div>
                <span className="dashboard-card-desc font-medium text-[var(--foreground)]">Freelance & portage</span>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">TJM, simulateur, offres</p>
              </div>
            </Link>
          </div>
        </section>
      )}
      {role === "candidate" && candidateProfile != null && (candidateProfile.profileCompleteness < 100 || !candidateProfile.cvFileUrl) && (
        <section className="mb-8" aria-label="À faire">
          <h2 className="dashboard-section-heading mb-3 flex items-center gap-2">
            <CheckSquare className="h-5 w-5 text-[var(--status-amber)]" />
            À faire
          </h2>
          <div className="flex flex-wrap gap-3">
            {candidateProfile.profileCompleteness < 100 && (
              <Link href="/dashboard/profile" className="flex items-center gap-3 rounded-2xl border border-[var(--status-amber)]/40 bg-[var(--status-amber-bg)]/50 px-4 py-3.5 transition-colors hover:bg-[var(--status-amber-bg)]">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--status-amber)]/20 text-[var(--status-amber)]">
                  <LayoutDashboard className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium text-[var(--foreground)]">Compléter mon profil</p>
                  <p className="text-sm text-[var(--muted-foreground)]">{candidateProfile.profileCompleteness ?? 0}% complété</p>
                </div>
              </Link>
            )}
            {!candidateProfile.cvFileUrl && (
              <Link href="/dashboard/profile" className="flex items-center gap-3 rounded-xl border border-[var(--primary)]/30 bg-[var(--secondary)]/50 px-4 py-3 transition-colors hover:bg-[var(--secondary)]">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/20 text-[var(--primary)]">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium text-[var(--foreground)]">Déposer mon CV</p>
                  <p className="text-sm text-[var(--muted-foreground)]">Visible par les recruteurs</p>
                </div>
              </Link>
            )}
          </div>
        </section>
      )}
      {role === "recruiter" && (
        <section className="mb-8" aria-label="Raccourcis">
          <h2 className="dashboard-section-heading mb-1 flex items-center gap-2">
            <Zap className="h-5 w-5 text-[var(--primary)]" />
            Raccourcis
          </h2>
          <p className="dashboard-card-desc mb-3">Accédez rapidement aux outils de recrutement.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <Link href="/dashboard/search" className={QUICK_LINK_CLASS}>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--secondary)] text-[var(--primary)]">
                <Search className="h-5 w-5" />
              </div>
              <div>
                <span className="dashboard-card-desc font-medium text-[var(--foreground)]">Recherche</span>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Trouver des candidats</p>
              </div>
            </Link>
            <Link href="/dashboard/offers" className={QUICK_LINK_CLASS}>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--secondary)] text-[var(--primary)]">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <span className="dashboard-card-desc font-medium text-[var(--foreground)]">Mes offres</span>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Publier et gérer</p>
              </div>
            </Link>
            <Link href="/dashboard/applications" className={QUICK_LINK_CLASS}>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--status-amber-bg)] text-[var(--status-amber)]">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <span className="dashboard-card-desc font-medium text-[var(--foreground)]">Candidatures</span>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Reçues sur vos offres</p>
              </div>
            </Link>
            <Link href="/dashboard/connections" className={QUICK_LINK_CLASS}>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success)]">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <span className="dashboard-card-desc font-medium text-[var(--foreground)]">Réseau</span>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Connexions candidats</p>
              </div>
            </Link>
            <Link href="/dashboard/messages" className={QUICK_LINK_CLASS}>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-violet-bg)] text-[var(--accent-violet)]">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div>
                <span className="dashboard-card-desc font-medium text-[var(--foreground)]">Messages</span>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Échanger avec les candidats</p>
              </div>
            </Link>
          </div>
        </section>
      )}
      {role === "recruiter" && pendingConnectionsCount != null && pendingConnectionsCount > 0 && (
        <section className="mb-8" aria-label="À faire">
          <h2 className="dashboard-section-heading mb-3 flex items-center gap-2">
            <Clock className="h-5 w-5 text-[var(--status-amber)]" />
            À faire
          </h2>
          <Link href="/dashboard/connections#invitations" className="flex items-center gap-3 rounded-2xl border border-[var(--status-amber)]/40 bg-[var(--status-amber-bg)]/50 px-4 py-3.5 transition-colors hover:bg-[var(--status-amber-bg)]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--status-amber)]/20 text-[var(--status-amber)]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="font-medium text-[var(--foreground)]">
                {pendingConnectionsCount} invitation{pendingConnectionsCount > 1 ? "s" : ""} en attente
              </p>
              <p className="text-sm text-[var(--muted-foreground)]">Répondre aux candidats</p>
            </div>
          </Link>
        </section>
      )}

          {role === "admin" && (
        <div className="space-y-8">
          {userCount != null && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow)]">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--secondary)] text-[var(--primary)] shadow-sm">
                      <Users className="h-6 w-6" />
                    </div>
                    <div>
                      <p className=" font-medium text-[var(--muted-foreground)]">Utilisateurs actifs</p>
                      <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">{userCount}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
          <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow duration-150">
            <CardContent className="pt-6">
              <h2 className="dashboard-section-heading">Administration</h2>
              <p className="dashboard-card-desc mt-2">
                Gestion des utilisateurs, modération et journaux d’activité.
              </p>
              <Button asChild className="mt-4 bg-[var(--primary)] hover:bg-[var(--primary-hover)]">
                <Link href="/dashboard/admin">Accéder à l’admin</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {role === "candidate" && (
        <div className="space-y-8">
          <div>
            <h2 className="dashboard-section-heading">Vue d&apos;ensemble</h2>
            <p className="dashboard-card-desc mt-1">Résumé de votre activité et accès aux principales sections.</p>
          </div>
          {candidateProfile != null && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow)]">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--secondary)] text-[var(--primary)] shadow-sm">
                      <LayoutDashboard className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="dashboard-stat-label">Complétude du profil</p>
                      <div className="mt-3 flex items-center gap-3">
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--muted)]">
                          <div
                            className="h-full rounded-full bg-[var(--primary)] transition-all duration-500"
                            style={{
                              width: `${Math.min(100, Math.max(0, candidateProfile.profileCompleteness ?? 0))}%`,
                            }}
                          />
                        </div>
                        <span className="dashboard-stat-value">
                          {candidateProfile.profileCompleteness ?? 0}%
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow)]">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success)] shadow-sm">
                      <FileText className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="dashboard-stat-label">CV déposé</p>
                      <p className="dashboard-stat-value mt-1">
                        {candidateProfile.cvFileUrl ? "Oui" : "Non"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/dashboard/jobs" aria-label="Voir les offres d'emploi">
              <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] h-full transition-shadow duration-200 hover:shadow-[var(--shadow)]">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--secondary)] text-[var(--primary)] shadow-sm">
                      <Briefcase className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="dashboard-card-title">Voir les offres</p>
                      <p className="dashboard-card-desc">Parcourir et postuler</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/dashboard/jobs/applications" aria-label="Voir mes candidatures">
              <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] h-full transition-shadow duration-200 hover:shadow-[var(--shadow)]">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--status-amber-bg)] text-[var(--status-amber)] shadow-sm">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="dashboard-card-title">Mes candidatures</p>
                      <p className="dashboard-card-desc">Sauvegardées et postulées</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/dashboard/companies" aria-label="Voir les entreprises">
              <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] h-full transition-shadow duration-200 hover:shadow-[var(--shadow)]">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success)] shadow-sm">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="dashboard-card-title">Entreprises</p>
                      <p className="dashboard-card-desc">Voir les recruteurs</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/dashboard/talent-broker" aria-label="Talent Broker, devenir scout">
              <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] h-full transition-shadow duration-200 hover:shadow-[var(--shadow)]">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-violet-bg)] text-[var(--accent-violet)] shadow-sm">
                      <Target className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="dashboard-card-title">Talent Broker</p>
                      <p className="dashboard-card-desc">Devenir scout, gagner des récompenses</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>

          {relevantOffers.length > 0 && (
            <div className="space-y-4">
              <h2 className="dashboard-section-heading">
                Offres les plus pertinentes
              </h2>
              <p className="dashboard-card-desc">
                Offres qui correspondent à votre profil (poste, lieu, compétences).
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {relevantOffers.map((offer: RelevantOfferItem) => (
                  <Link key={offer.id} href={`/dashboard/jobs/${offer.id}`}>
                    <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] h-full transition-shadow duration-150 hover:shadow-md">
                      <CardContent className="pt-4 pb-4">
                        <div className="flex items-start gap-3">
                          {offer.company && (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--muted)]/50">
                              {offer.company.logoUrl ? (
                                <Image
                                  src={offer.company.logoUrl}
                                  alt=""
                                  className="h-full w-full object-contain"
                                  width={40}
                                  height={40}
                                  unoptimized
                                />
                              ) : (
                                <Building2 className="h-5 w-5 text-[var(--muted-foreground)]" />
                              )}
                            </div>
                          )}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="dashboard-card-title line-clamp-2">
                                  {offer.title}
                                </p>
                              {offer.matchScore != null && (
                                <span
                                  className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[var(--accent-violet-bg)] px-2 py-0.5 text-xs font-medium text-[var(--accent-violet)]"
                                  title="Correspondance avec votre profil"
                                >
                                  <Sparkles className="h-3 shrink-0" />
                                  {offer.matchScore}%
                                </span>
                              )}
                            </div>
                            {offer.company?.companyName && (
                              <p className="dashboard-card-desc mt-1">
                                {offer.company.companyName}
                              </p>
                            )}
                          </div>
                        </div>
                        {offer.location && (
                          <p className="mt-0.5 flex items-center gap-1.5 dashboard-card-desc">
                            <MapPin className="h-4 w-4 shrink-0" />
                            {offer.location}
                          </p>
                        )}
                        <p className="mt-2 dashboard-card-desc font-medium text-[var(--primary)]">
                          Voir l&apos;offre →
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
              <Button variant="outline" asChild className="btn-secondary-li">
                <Link href="/dashboard/jobs">Voir toutes les offres</Link>
              </Button>
            </div>
          )}

          <LazyCandidateBlocks />

          <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow)]">
            <CardContent className="pt-6">
              <h2 className="dashboard-section-heading">Espace candidat</h2>
              <p className="dashboard-card-desc mt-2">
                Complétez votre profil et déposez votre CV pour être visible
                auprès des recruteurs. Plus votre profil est complet, plus vous
                apparaissez dans les recherches.
              </p>
              <p className="dashboard-card-desc mt-1 text-sm text-[var(--muted-foreground)]">
                Freelance ou en portage ? Simulez votre TJM dans <Link href="/dashboard/tools" className="font-medium text-[var(--primary)] hover:underline">Outils</Link>.
              </p>
              <Button asChild className="mt-4 rounded-full bg-[var(--primary)] px-6 hover:bg-[var(--primary-hover)]">
                <Link href="/dashboard/profile">Mon profil</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {role === "recruiter" && (
        <div className="space-y-8">
          <div>
            <h2 className="dashboard-section-heading">Vue d&apos;ensemble</h2>
            <p className="dashboard-card-desc mt-1">Vos indicateurs et accès rapides à la recherche et aux offres.</p>
          </div>
          {recruiterPublishedOffersCount != null && recruiterPublishedOffersCount >= 5 && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--primary)]/25 bg-[var(--primary)]/8 px-4 py-3.5 shadow-sm">
              <span className="rounded-full bg-[var(--primary)]/20 px-3 py-1 dashboard-card-desc font-semibold text-[var(--primary)]">
                Super recruteur
              </span>
              <span className="dashboard-card-desc">
                Vous avez {recruiterPublishedOffersCount} offres publiées — votre profil est mis en avant.
              </span>
            </div>
          )}
          {subscriptionStatus === "past_due" && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3  text-red-900 dark:bg-red-950/40 dark:border-red-800 dark:text-red-200" role="alert">
              <strong>Paiement en échec.</strong> Veuillez{" "}
              <Link href="/dashboard/plans" className="underline font-medium">mettre à jour votre moyen de paiement</Link> pour continuer à révéler les coordonnées des candidats.
            </div>
          )}
          {monthlyContactLimit != null && monthlyContactLimit > 0 && contactsUsedThisMonth != null && (() => {
            const ratio = contactsUsedThisMonth / monthlyContactLimit;
            if (ratio < 0.8) return null;
            const level = ratio >= 1 ? "full" : ratio >= 0.9 ? "warning" : "info";
            const config = {
              info: { msg: "Vous avez utilisé 80% de vos contacts ce mois. Pensez à gérer vos révélations de coordonnées.", className: "border-blue-200 bg-blue-50 text-blue-900 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-200" },
              warning: { msg: "Vous avez utilisé 90% de vos contacts ce mois. Il ne vous reste que peu de révélations.", className: "border-amber-200 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200" },
              full: { msg: "Vous avez atteint la limite de contacts ce mois. Les révélations de coordonnées seront à nouveau disponibles au prochain cycle.", className: "border-red-200 bg-red-50 text-red-900 dark:bg-red-950/40 dark:border-red-800 dark:text-red-200" },
            }[level];
            return (
              <div className={`rounded-lg border px-4 py-3  ${config.className}`} role="alert">
                {config.msg}
              </div>
            );
          })()}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {candidateCount != null && (
              <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow)]">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--secondary)] text-[var(--primary)] shadow-sm">
                      <Users className="h-6 w-6" />
                    </div>
                    <div>
                      <p className=" font-medium text-[var(--muted-foreground)]">Candidats actifs</p>
                      <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">{candidateCount}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
            {recruiterOffersCount != null && (
              <Link href="/dashboard/offers">
                <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow)] hover:shadow-[var(--shadow-card-hover)]">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--secondary)] text-[var(--primary)] shadow-sm">
                        <Briefcase className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="dashboard-stat-label">Mes offres</p>
                        <p className="dashboard-stat-value mt-1">{recruiterOffersCount}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )}
            {applicationsCount != null && (
              <Link href="/dashboard/applications">
                <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow)] hover:shadow-[var(--shadow-card-hover)]">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--status-amber-bg)] text-[var(--status-amber)] shadow-sm">
                        <FileText className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="dashboard-stat-label">Candidatures reçues</p>
                        <p className="dashboard-stat-value mt-1">{applicationsCount}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )}
            {recruiterConnectionsCount != null && (
              <Link href="/dashboard/connections">
                <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow)] hover:shadow-[var(--shadow-card-hover)]">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success)] shadow-sm">
                        <UserCheck className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="dashboard-stat-label">Connexions</p>
                        <p className="dashboard-stat-value mt-1">{recruiterConnectionsCount}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )}
            {savedSearchesCount != null && (
              <Link href="/dashboard/search">
                <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow)] hover:shadow-[var(--shadow-card-hover)]">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--secondary)] text-[var(--primary)] shadow-sm">
                        <Search className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="dashboard-stat-label">Recherches sauvegardées</p>
                        <p className="dashboard-stat-value mt-1">{savedSearchesCount}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )}
            {favoritesCount != null && (
              <Link href="/dashboard/favorites">
                <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow)] hover:shadow-[var(--shadow-card-hover)]">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--status-amber-bg)] text-[var(--status-amber)] shadow-sm">
                        <Heart className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="dashboard-stat-label">Favoris</p>
                        <p className="dashboard-stat-value mt-1">{favoritesCount}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )}
            {(contactsUsedThisMonth != null || monthlyContactLimit != null) && (
              <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow)]">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--muted)] text-[var(--muted-foreground)] shadow-sm">
                      <Phone className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="dashboard-stat-label">Contacts ce mois</p>
                      <p className="dashboard-stat-value mt-1">
                        {contactsUsedThisMonth ?? 0}
                        {monthlyContactLimit != null ? ` / ${monthlyContactLimit}` : " (illimité)"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
          <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow duration-150">
            <CardContent className="pt-6">
            <h2 className="dashboard-section-heading">
              Espace recruteur
            </h2>
            {(subscriptionPlan != null || subscriptionStatus != null) && (
              <p className="dashboard-card-desc mt-2">
                Abonnement :{" "}
                <Link href="/dashboard/plans" className="font-medium text-[var(--primary)] hover:underline">
                  {subscriptionPlan ?? "—"} {subscriptionStatus ? `· ${subscriptionStatus}` : ""}
                </Link>
                {subscriptionEndDate && (
                  <> · Prochaine échéance : {subscriptionEndDate.toLocaleDateString("fr-FR", { dateStyle: "medium" })}</>
                )}
              </p>
            )}
            <p className="dashboard-card-desc mt-2">
              Recherchez des profils tech par mots-clés, localisation,
              expérience et compétences. Consultez les profils détaillés et
              téléchargez les CV.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild className="rounded-full px-6 btn-primary-li">
                <Link href="/dashboard/search">Rechercher des candidats</Link>
              </Button>
              <Button variant="outline" asChild className="btn-secondary-li rounded-full px-6">
                <Link href="/dashboard/analytics">Statistiques recrutement</Link>
              </Button>
              <Button variant="outline" asChild className="btn-secondary-li rounded-full px-6">
                <Link href="/dashboard/plans">Voir les plans</Link>
              </Button>
            </div>
          </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
