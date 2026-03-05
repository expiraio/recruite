import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { CompanyDetailBlock } from "@/components/dashboard/CompanyDetailBlock";
import { BackLink } from "@/components/dashboard/BackLink";

async function getCompany(id: string) {
  const base = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const res = await fetch(`${base}/api/companies/${id}`, { cache: "no-store" });
  if (!res.ok) return null;
  return res.json();
}

async function getSimilarCompanies(companyId: string, industry: string | null) {
  if (!industry?.trim()) return [];
  const base = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const params = new URLSearchParams({
    limit: "4",
    excludeId: companyId,
    industry: industry.trim(),
  });
  const res = await fetch(`${base}/api/companies?${params}`, { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return data.companies ?? [];
}

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "candidate") redirect("/dashboard");

  const { id } = await params;
  const company = await getCompany(id);
  if (!company) notFound();

  const similar = await getSimilarCompanies(id, company.industry ?? null);

  return (
    <div>
      <BackLink href="/dashboard/companies" label="Entreprises" />
      <div className="mt-2 flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
        <span className="truncate text-[var(--foreground)]">{company.companyName}</span>
        <span className="shrink-0" aria-hidden>·</span>
        <Link
          href={`/careers/${id}`}
          className="text-[var(--primary)] hover:underline shrink-0"
        >
          Page carrières (public)
        </Link>
      </div>
      <CompanyDetailBlock company={company} similarCompanies={similar} />
    </div>
  );
}
