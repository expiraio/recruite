import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { ContactForm } from "@/components/public/ContactForm";
import { Mail, MessageSquare, Building2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact | CVthèque — Nous contacter",
  description: "Contactez l'équipe CVthèque pour toute question : support, partenariats, plan Enterprise.",
  openGraph: {
    title: "Contact | CVthèque",
    description: "Nous contacter pour le support, les partenariats ou le plan Enterprise.",
  },
};

type SubjectParam = "enterprise" | "support" | "other";

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const params = await searchParams;
  const subject = params.subject === "enterprise" || params.subject === "support" || params.subject === "other"
    ? (params.subject as SubjectParam)
    : null;

  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <PublicHeader />
      <main className="py-12 sm:py-16">
        <div className="layout-container max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
            Nous contacter
          </h1>
          <p className="mt-3 text-[var(--gray-500)]">
            Une question sur la plateforme, le support ou le plan Enterprise ? Envoyez-nous un message ci-dessous.
          </p>

          <div className="mt-10 rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Envoyer un message</h2>
            <p className="mt-1 text-sm text-[var(--gray-500)]">
              Nous vous recontacterons sous 48 h ouvrées.
            </p>
            <div className="mt-6">
              <ContactForm defaultSubject={subject} defaultCompany={null} />
            </div>
          </div>

          <div className="mt-10 space-y-6">
            <div className="flex gap-4 rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6">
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
                  className="mt-2 inline-block text-sm font-medium text-[var(--primary)] hover:underline"
                >
                  contact@cvtheque.com
                </a>
              </div>
            </div>

            <div className="flex gap-4 rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-teal-bg)] text-[var(--accent-teal)]">
                <MessageSquare className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-semibold text-[var(--foreground)]">Support recruteurs</h2>
                <p className="mt-1 text-sm text-[var(--gray-500)]">
                  Si vous avez un compte recruteur, le support prioritaire (plan Pro) est disponible depuis votre tableau de bord, section Plans.
                </p>
                <Link href="/login" className="mt-2 inline-block text-sm font-medium text-[var(--primary)] hover:underline">
                  Se connecter →
                </Link>
              </div>
            </div>

            <div className="flex gap-4 rounded-2xl border border-[var(--gray-200)] bg-[var(--white)] p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--muted)] text-[var(--gray-500)]">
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
            <Link href="/" className="text-sm font-medium text-[var(--primary)] hover:underline">
              ← Retour à l&apos;accueil
            </Link>
          </p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
