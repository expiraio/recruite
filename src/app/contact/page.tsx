import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { ContactForm } from "@/components/public/ContactForm";
import { Mail, MessageSquare, Building2 } from "lucide-react";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://cvtheque.fr";

export const metadata: Metadata = {
  title: "Contact | CVthèque — Nous contacter",
  description: "Contactez l'équipe CVthèque pour toute question : support, partenariats, plan Enterprise.",
  openGraph: {
    title: "Contact | CVthèque",
    description: "Nous contacter pour le support, les partenariats ou le plan Enterprise.",
    url: `${SITE_URL}/contact`,
    type: "website",
    siteName: "CVthèque",
  },
  alternates: { canonical: `${SITE_URL}/contact` },
  robots: { index: true, follow: true },
  other: { "geo.region": "FR" },
};

type SubjectParam = "enterprise" | "support" | "partenaire" | "other" | "candidate_devis";

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const params = await searchParams;
  const subject = params.subject === "enterprise" || params.subject === "support" || params.subject === "partenaire" || params.subject === "other" || params.subject === "candidate_devis"
    ? (params.subject as SubjectParam)
    : null;

  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
        Aller au contenu principal
      </a>
      <PublicHeader />
      <main id="main-content" className="py-12 sm:py-16">
        <div className="layout-container max-w-2xl">
          <p className="section-label-exsit">Support</p>
          <h1 className="section-title-exsit mt-2">
            Nous contacter
          </h1>
          <p className="section-subtitle-exsit mt-3">
            Une question sur la plateforme, le support, les partenariats ou le plan Enterprise ? Envoyez-nous un message ci-dessous.
          </p>

          <div className="mt-10 card-exsit p-6">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Envoyer un message</h2>
            <p className="mt-1 text-sm text-[var(--gray-500)]">
              Nous vous recontacterons sous 48 h ouvrées.
            </p>
            <div className="mt-6">
              <ContactForm defaultSubject={subject} defaultCompany={null} />
            </div>
          </div>

          <div className="mt-10 space-y-6">
            <div className="card-exsit flex gap-4 p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                <Mail className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-semibold text-[var(--foreground)]">Email direct</h2>
                <p className="mt-1 text-sm text-[var(--gray-500)]">
                  Vous pouvez aussi nous écrire à l&apos;adresse ci-dessous.
                </p>
                <a
                  href="mailto:contact@cvtheque.com"
                  className="mt-2 inline-block text-sm font-medium text-[var(--primary)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded"
                >
                  contact@cvtheque.com
                </a>
              </div>
            </div>

            <div className="card-exsit flex gap-4 p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-teal-bg)] text-[var(--accent-teal)]">
                <MessageSquare className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-semibold text-[var(--foreground)]">Support recruteurs</h2>
                <p className="mt-1 text-sm text-[var(--gray-500)]">
                  Si vous avez un compte recruteur, le support prioritaire (plan Pro) est disponible depuis votre tableau de bord, section Plans.
                </p>
                <Link href="/login" className="mt-2 inline-block text-sm font-medium text-[var(--primary)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
                  Se connecter →
                </Link>
              </div>
            </div>

            <div className="card-exsit flex gap-4 p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--muted)] text-[var(--muted-foreground)]">
                <Building2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-semibold text-[var(--foreground)]">Plan Enterprise</h2>
                <p className="mt-1 text-sm text-[var(--gray-500)]">
                  Devis, démo dédiée, API et intégrations : choisissez le sujet « Plan Enterprise » dans le formulaire ci-dessus.
                </p>
              </div>
            </div>
          </div>

          <p className="mt-10">
            <Link href="/" className="text-sm font-medium text-[var(--primary)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded">
              ← Retour à l&apos;accueil
            </Link>
          </p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
