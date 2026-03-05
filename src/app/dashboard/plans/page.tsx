import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { PlansPageActions, SubscriptionManagementActions } from "@/components/dashboard/PlansPageActions";
import { BillingInvoicesAndPayment } from "@/components/dashboard/BillingInvoicesAndPayment";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { CreditCard, Calendar, AlertCircle, ExternalLink, FileText, HelpCircle, Check, Sparkles } from "lucide-react";

const PLAN_LABELS: Record<string, string> = {
  starter: "Starter",
  pro: "Pro",
  enterprise: "Enterprise",
};

const STATUS_LABELS: Record<string, string> = {
  trial: "Période d'essai",
  active: "Actif",
  past_due: "Paiement en retard",
  canceled: "Résilié",
  paused: "En pause",
};

type PlanItem = {
  id: string;
  name: string;
  price: string;
  priceLabel?: string | null;
  period: string;
  description: string;
  badge?: string;
  trial?: string;
  features: string[];
  cta: string;
  ctaDisabled: boolean;
  highlighted: boolean;
};

const PLANS: PlanItem[] = [
  {
    id: "starter",
    name: "Starter",
    price: "0",
    priceLabel: "Gratuit",
    period: "",
    description: "Découvrez la plateforme sans engagement",
    badge: "Freemium",
    features: [
      "Recherche candidats (filtres avancés)",
      "5 révélations de contacts / mois",
      "3 recherches sauvegardées",
      "Favoris illimités",
      "Assistant IA : recherche en langage naturel",
      "Score de match candidat–offre sur les résultats",
    ],
    cta: "Actuel",
    ctaDisabled: true,
    highlighted: false,
  },
  {
    id: "pro",
    name: "Pro",
    price: "49",
    priceLabel: null,
    period: "€/mois",
    description: "Pour les recruteurs actifs",
    badge: "Populaire",
    trial: "14 jours gratuits",
    features: [
      "Tout Starter",
      "50 révélations de contacts / mois",
      "Recherches sauvegardées illimitées",
      "Assistant IA : réponses détaillées et priorité",
      "Explication détaillée du score de match (points forts, axes d’amélioration)",
      "Alertes recherche (à venir)",
      "Support prioritaire par email",
    ],
    cta: "Choisir Pro",
    ctaDisabled: false,
    highlighted: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "Sur devis",
    priceLabel: null,
    period: "",
    description: "Équipes et volumes importants",
    badge: "Sur mesure",
    features: [
      "Tout Pro",
      "Contacts illimités ou quotas sur mesure",
      "API & intégrations (ATS, RH)",
      "Gestion multi-utilisateurs et rôles",
      "Account manager dédié",
      "SLA et support sur mesure",
    ],
    cta: "Nous contacter",
    ctaDisabled: false,
    highlighted: false,
  },
];

const FEATURE_MATRIX: Array<{ feature: string; starter: string; pro: string; enterprise: string; section?: string }> = [
  { feature: "Révélations de contacts / mois", starter: "5", pro: "50", enterprise: "Illimité" },
  { feature: "Recherches sauvegardées", starter: "3", pro: "Illimité", enterprise: "Illimité" },
  { feature: "Favoris candidats", starter: "Illimité", pro: "Illimité", enterprise: "Illimité" },
  { feature: "Recherche par filtres avancés", starter: "Oui", pro: "Oui", enterprise: "Oui" },
  { feature: "", starter: "", pro: "", enterprise: "", section: "Fonctionnalités IA" },
  { feature: "Assistant IA (recherche en langage naturel)", starter: "Oui", pro: "Oui", enterprise: "Oui" },
  { feature: "Score de match candidat–offre", starter: "Oui", pro: "Oui", enterprise: "Oui" },
  { feature: "Explication détaillée du match (points forts, recommandations)", starter: "—", pro: "Oui", enterprise: "Oui" },
  { feature: "Priorité réponses Assistant IA", starter: "—", pro: "Oui", enterprise: "Oui" },
  { feature: "", starter: "", pro: "", enterprise: "", section: "Support & intégrations" },
  { feature: "Alertes recherche", starter: "—", pro: "À venir", enterprise: "Oui" },
  { feature: "Support", starter: "Communauté", pro: "Prioritaire", enterprise: "Dédié" },
  { feature: "API / Intégrations", starter: "—", pro: "—", enterprise: "Oui" },
  { feature: "Gestion équipe & rôles", starter: "—", pro: "—", enterprise: "Oui" },
];

export default async function PlansPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard/plans");

  const role = (session.user as { role?: string }).role ?? "candidate";
  if (role !== "recruiter" && role !== "admin") {
    redirect("/dashboard");
  }

  let currentPlan: string | null = null;
  let currentStatus: string | null = null;
  let subscriptionEndDate: Date | null = null;
  let hasStripeSubscription = false;
  let cancelAtPeriodEnd = false;
  let contactsUsage: { used: number; limit: number | null } | null = null;
  if (role === "recruiter" && (session.user as { id?: string }).id) {
    const userId = (session.user as { id: string }).id;
    const profile = await prisma.recruiterProfile.findUnique({
      where: { userId },
      select: {
        subscriptionPlan: true,
        subscriptionStatus: true,
        subscriptionEndDate: true,
        stripeSubscriptionId: true,
        cancelAtPeriodEnd: true,
        contactsUsedThisMonth: true,
        monthlyContactLimit: true,
      } as {
        subscriptionPlan: true;
        subscriptionStatus: true;
        subscriptionEndDate: true;
        stripeSubscriptionId: true;
        cancelAtPeriodEnd: true;
        contactsUsedThisMonth: true;
        monthlyContactLimit: true;
      },
    });
    if (profile?.subscriptionPlan) currentPlan = profile.subscriptionPlan;
    if (profile?.subscriptionStatus) currentStatus = profile.subscriptionStatus;
    if (profile?.subscriptionEndDate) subscriptionEndDate = profile.subscriptionEndDate;
    if (profile && "stripeSubscriptionId" in profile && profile.stripeSubscriptionId) hasStripeSubscription = true;
    if (profile && "cancelAtPeriodEnd" in profile && profile.cancelAtPeriodEnd) cancelAtPeriodEnd = true;
    if (profile) contactsUsage = { used: profile.contactsUsedThisMonth, limit: profile.monthlyContactLimit };
  }
  const isBillingEnabled = Boolean(process.env.STRIPE_PRICE_ID_PRO);

  return (
    <div className="space-y-8 animate-fade-in">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4"
        title="Plans & tarification"
        description="Choisissez l'offre adaptée à votre usage. Les contacts correspondent aux révélations de coordonnées (email, téléphone) des candidats. Chaque plan inclut l'accès à l'Assistant IA."
      />

      {role === "recruiter" && (currentPlan || currentStatus) && (
        <Card className="overflow-hidden rounded-2xl border-2 border-[var(--primary)]/20 bg-gradient-to-br from-[var(--primary)]/5 to-transparent shadow-[var(--shadow-sm)]">
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/15">
                <CreditCard className="h-6 w-6 text-[var(--primary)]" aria-hidden />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-medium text-[var(--muted-foreground)]">Votre abonnement actuel</h2>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-lg font-semibold text-[var(--foreground)]">
                  {currentPlan ? PLAN_LABELS[currentPlan] ?? currentPlan : "—"}
                  {currentStatus && (
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                      currentStatus === "active" || currentStatus === "trial" ? "bg-[var(--status-success-bg)] text-[var(--status-success)]" :
                      currentStatus === "past_due" ? "bg-[var(--status-error-bg)] text-[var(--status-error)]" :
                      "bg-[var(--muted)] text-[var(--muted-foreground)]"
                    }`}>
                      {currentStatus === "past_due" && <AlertCircle className="mr-1 h-3 w-3" />}
                      {STATUS_LABELS[currentStatus] ?? currentStatus}
                    </span>
                  )}
                </p>
                {currentStatus === "past_due" && (
                  <p className="mt-2 flex items-center gap-2 text-sm text-[var(--status-error)]">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    Paiement en échec. Mettez à jour votre moyen de paiement ci‑dessous pour éviter l’interruption de votre accès.
                  </p>
                )}
                {cancelAtPeriodEnd && (
                  <p className="mt-2 text-sm text-amber-600 dark:text-amber-400">
                    Résiliation en fin de période. Vous pouvez réactiver ci‑dessous.
                  </p>
                )}
                {subscriptionEndDate && (
                  <p className="mt-2 flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
                    <Calendar className="h-4 w-4 shrink-0" />
                    {currentStatus === "trial" ? "Fin de l'essai : " : "Prochaine échéance : "}
                    <span className="font-medium text-[var(--foreground)]">
                      {subscriptionEndDate.toLocaleDateString("fr-FR", { dateStyle: "long" })}
                    </span>
                  </p>
                )}
                {contactsUsage != null && contactsUsage.limit != null && contactsUsage.limit > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-medium text-[var(--muted-foreground)]">
                      Révélations de contacts ce mois : {contactsUsage.used} / {contactsUsage.limit}
                    </p>
                    <div className="mt-1.5 h-2 w-full max-w-[200px] overflow-hidden rounded-full bg-[var(--muted)]">
                      <div
                        className="h-full rounded-full bg-[var(--primary)] transition-all"
                        style={{ width: `${Math.min(100, (contactsUsage.used / contactsUsage.limit) * 100)}%` }}
                        aria-hidden
                      />
                    </div>
                  </div>
                )}
                <SubscriptionManagementActions
                  hasStripeSubscription={hasStripeSubscription}
                  cancelAtPeriodEnd={cancelAtPeriodEnd}
                  isBillingEnabled={isBillingEnabled}
                  currentPlan={currentPlan}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Liens utiles */}
      {role === "recruiter" && (
        <Card className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
          <CardContent className="pt-6">
            <h2 className="text-base font-semibold tracking-tight text-[var(--foreground)]">Liens utiles</h2>
            <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
              Page tarifs publics, factures et support.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/tarifs"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)]/50 hover:border-[var(--primary)]/30"
              >
                <ExternalLink className="h-4 w-4 text-[var(--primary)]" />
                Voir la page Tarifs (version publique)
              </Link>
              <Link
                href="/dashboard/invoices"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)]/50 hover:border-[var(--primary)]/30"
              >
                <FileText className="h-4 w-4 text-[var(--primary)]" />
                Mes reçus & factures
              </Link>
              <Link
                href="/contact?subject=abonnement"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)]/50 hover:border-[var(--primary)]/30"
              >
                <HelpCircle className="h-4 w-4 text-[var(--primary)]" />
                Contacter le support
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 sm:grid-cols-3">
        {PLANS.map((plan) => (
          <Card
            key={plan.id}
            className={`relative flex flex-col overflow-hidden rounded-2xl border-2 shadow-[var(--shadow-sm)] transition-all duration-200 hover:shadow-[var(--shadow)] ${
              plan.highlighted
                ? "border-[var(--primary)]/40 bg-[var(--card)] ring-2 ring-[var(--primary)]/15"
                : "border-[var(--border)] bg-[var(--card)] hover:border-[var(--border)]"
            }`}
          >
            {plan.badge && (
              <div className={`px-4 py-1.5 text-center text-xs font-medium uppercase tracking-wide ${
                plan.highlighted ? "bg-[var(--primary)]/15 text-[var(--primary)]" : "bg-[var(--muted)] text-[var(--muted-foreground)]"
              }`}>
                {plan.badge}
              </div>
            )}
            {plan.highlighted && (
              <div className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-[var(--primary)] px-3 py-0.5 text-xs font-medium text-[var(--primary-foreground)]">
                <Sparkles className="h-3 w-3" /> Recommandé
              </div>
            )}
            <CardContent className="flex flex-1 flex-col pt-6">
              <h2 className="text-lg font-semibold text-[var(--foreground)]">{plan.name}</h2>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">{plan.description}</p>
              <div className="mt-4 flex flex-wrap items-baseline gap-1">
                <span className="text-3xl font-bold text-[var(--foreground)]">
                  {plan.priceLabel ?? plan.price}
                </span>
                {plan.period && (
                  <span className="text-sm text-[var(--muted-foreground)]">{plan.period}</span>
                )}
              </div>
              {plan.trial && (
                <p className="mt-1 text-xs font-medium text-[var(--primary)]">
                  {plan.trial}
                </p>
              )}
              <ul className="mt-4 flex-1 space-y-2.5 text-sm text-[var(--muted-foreground)]">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <PlansPageActions
                  planId={plan.id}
                  currentPlan={currentPlan}
                  hasStripeSubscription={hasStripeSubscription}
                  cancelAtPeriodEnd={cancelAtPeriodEnd}
                  isBillingEnabled={isBillingEnabled}
                  ctaLabel={plan.cta}
                  isCurrentPlan={plan.ctaDisabled}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
        <CardContent className="pt-6">
          <h2 className="text-lg font-semibold tracking-tight text-[var(--foreground)]">Comparatif des offres</h2>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Détail des fonctionnalités par plan, dont les outils IA.
          </p>
          <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--border)]">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--muted)]/50">
                  <th className="px-4 py-3 text-left font-medium text-[var(--foreground)]">Fonctionnalité</th>
                  <th className="px-4 py-3 text-center font-medium text-[var(--foreground)]">Starter</th>
                  <th className="px-4 py-3 text-center font-medium text-[var(--foreground)]">Pro</th>
                  <th className="px-4 py-3 text-center font-medium text-[var(--foreground)]">Enterprise</th>
                </tr>
              </thead>
              <tbody className="text-[var(--muted-foreground)]">
                {FEATURE_MATRIX.map((row, i) =>
                  row.section ? (
                    <tr key={row.section} className="border-b border-[var(--border)] bg-[var(--muted)]/30">
                      <td colSpan={4} className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[var(--foreground)]">
                        {row.section}
                      </td>
                    </tr>
                  ) : (
                    <tr key={row.feature} className="border-b border-[var(--border)]/50 last:border-b-0">
                      <td className="px-4 py-2.5 text-[var(--foreground)]">{row.feature}</td>
                      <td className="px-4 py-2.5 text-center">{row.starter}</td>
                      <td className="px-4 py-2.5 text-center">{row.pro}</td>
                      <td className="px-4 py-2.5 text-center">{row.enterprise}</td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {role === "recruiter" && isBillingEnabled && (
        <BillingInvoicesAndPayment />
      )}

      {!isBillingEnabled && role === "recruiter" && (
        <p className="text-center text-sm text-[var(--muted-foreground)]">
          Configurez STRIPE_SECRET_KEY et STRIPE_PRICE_ID_PRO pour activer la souscription Pro.
        </p>
      )}
    </div>
  );
}
