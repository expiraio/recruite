import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { PublicProfileView } from "./PublicProfileView";

const baseUrl = () => process.env.NEXTAUTH_URL ?? "https://cvtheque.example.com";

async function fetchPublicProfile(id: string) {
  const res = await fetch(
    `${baseUrl()}/api/candidates/profile/public/${id}`,
    { cache: "no-store" }
  );
  if (!res.ok) return null;
  return res.json();
}

type ProfileForMeta = {
  firstName: string;
  lastName: string;
  currentTitle: string | null;
  professionalSummary: string | null;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const profile = await fetchPublicProfile(id) as ProfileForMeta | null;
  if (!profile) return { title: "Profil" };
  const fullName = `${profile.firstName} ${profile.lastName}`.trim();
  const title = profile.currentTitle
    ? `${fullName} — ${profile.currentTitle}`
    : fullName;
  const description =
    profile.professionalSummary?.slice(0, 160)?.trim() ||
    `Profil public de ${fullName} sur CVthèque.`;
  const siteUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL ?? "https://cvtheque.fr";
  const url = `${siteUrl}/p/${id}`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      type: "profile",
      siteName: "CVthèque",
    },
    twitter: { card: "summary", title, description },
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    other: { "geo.region": "FR" },
  };
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await fetchPublicProfile(id);
  if (!profile) notFound();

  const fullName = `${profile.firstName ?? ""} ${profile.lastName ?? ""}`.trim();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: fullName,
    ...(profile.currentTitle && { jobTitle: profile.currentTitle }),
    ...(profile.location && { address: { "@type": "PostalAddress", addressLocality: profile.location } }),
    ...(profile.professionalSummary && { description: profile.professionalSummary }),
    ...(profile.linkedinUrl && { sameAs: [profile.linkedinUrl, profile.githubUrl, profile.portfolioUrl].filter(Boolean) }),
    url: `${baseUrl()}/p/${id}`,
  };

  return (
    <div className="min-h-screen bg-[var(--feed-bg)]">
      <a href="#main-content" className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-offset-2">
        Aller au contenu principal
      </a>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div id="main-content" className="feed-container px-4 py-6">
        <p className="mb-4 text-sm text-[var(--muted-foreground)]">
          <Link href="/" className="font-medium text-[var(--primary)] hover:underline">CVthèque</Link>
          <span className="mx-1.5">—</span>
          Profil public
        </p>
        <PublicProfileView profile={profile} />
      </div>
    </div>
  );
}
