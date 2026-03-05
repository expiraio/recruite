"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Building2,
  MapPin,
  Users,
  Briefcase,
  ExternalLink,
  MoreHorizontal,
  Globe,
  Calendar,
  Share2,
  Flag,
  Bell,
  BellOff,
} from "lucide-react";
import { toast } from "sonner";

const EMPLOYMENT_LABELS: Record<string, string> = {
  full_time: "CDI",
  part_time: "Temps partiel",
  contract: "CDD / Mission",
  internship: "Stage",
};

const SENIORITY_LABELS: Record<string, string> = {
  internship: "Stage",
  entry: "Débutant",
  associate: "Associé",
  mid_senior: "Confirmé / Senior",
  director: "Directeur",
  executive: "Direction",
};

const COMPANY_SIZE_LABELS: Record<string, string> = {
  "1-10": "1-10 salariés",
  "11-50": "11-50 salariés",
  "51-200": "51-200 salariés",
  "201-500": "201-500 salariés",
  "500+": "500+ salariés",
};

const DESCRIPTION_PREVIEW_LENGTH = 280;

type Offer = {
  id: string;
  title: string;
  location: string | null;
  employmentType: string | null;
  seniority: string | null;
  publishedAt: string | null;
};

type Company = {
  id: string;
  companyName: string;
  companyWebsite: string | null;
  industry: string | null;
  companySize: string | null;
  headquarters: string | null;
  specializations: string | null;
  address: string | null;
  description: string | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
  createdAt: string | null;
  offers: Offer[];
};

type SimilarCompany = {
  id: string;
  companyName: string;
  logoUrl: string | null;
  industry: string | null;
  publishedOffersCount?: number;
};

export function CompanyDetailBlock({
  company,
  similarCompanies = [],
}: {
  company: Company;
  similarCompanies?: SimilarCompany[];
}) {
  const [activeTab, setActiveTab] = useState<"home" | "about" | "jobs">("home");
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [jobAlertActive, setJobAlertActive] = useState(false);
  const plusMenuRef = useRef<HTMLDivElement>(null);
  const [jobFilters, setJobFilters] = useState({
    location: "",
    employmentType: "",
    seniority: "",
  });

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (plusMenuRef.current && !plusMenuRef.current.contains(e.target as Node)) {
        setPlusMenuOpen(false);
      }
    }
    if (plusMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [plusMenuOpen]);

  const handleShare = () => {
    setPlusMenuOpen(false);
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (navigator.share) {
      navigator.share({
        title: company.companyName,
        url,
        text: `Découvrez les offres de ${company.companyName}`,
      }).then(() => toast.success("Lien partagé")).catch(() => copyShareLink(url));
    } else {
      copyShareLink(url);
    }
  };

  function copyShareLink(url: string) {
    navigator.clipboard?.writeText(url).then(
      () => toast.success("Lien copié dans le presse-papier"),
      () => toast.error("Impossible de copier le lien")
    );
  }

  const handleReport = () => {
    setPlusMenuOpen(false);
    toast.info("Signaler un contenu : bientôt disponible.");
  };

  const quickInfos = [
    company.industry && { label: company.industry, key: "industry" },
    company.companySize && {
      label: COMPANY_SIZE_LABELS[company.companySize] ?? company.companySize,
      key: "size",
    },
    (company.headquarters || company.address) && {
      label: company.headquarters || company.address,
      key: "hq",
    },
    company.companyWebsite && { label: "Site web", key: "web" },
  ].filter(Boolean) as { label: string; key: string }[];

  const descriptionPreview =
    company.description && company.description.length > DESCRIPTION_PREVIEW_LENGTH
      ? company.description.slice(0, DESCRIPTION_PREVIEW_LENGTH).trim() + "…"
      : company.description;
  const showVoirPlus = company.description && company.description.length > DESCRIPTION_PREVIEW_LENGTH;

  const filteredOffers = useMemo(() => {
    let list = company.offers;
    if (jobFilters.location.trim()) {
      const q = jobFilters.location.toLowerCase();
      list = list.filter((o) => (o.location ?? "").toLowerCase().includes(q));
    }
    if (jobFilters.employmentType) {
      list = list.filter((o) => o.employmentType === jobFilters.employmentType);
    }
    if (jobFilters.seniority) {
      list = list.filter((o) => o.seniority === jobFilters.seniority);
    }
    return list;
  }, [company.offers, jobFilters]);

  const recentOffers = company.offers.slice(0, 3);
  const specializationsList = company.specializations
    ? company.specializations.split(/[,;]/).map((s) => s.trim()).filter(Boolean)
    : [];

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const tabs = [
    { id: "home" as const, label: "Accueil" },
    { id: "about" as const, label: "À propos" },
    { id: "jobs" as const, label: "Offres d'emploi" },
  ];

  return (
    <div className="space-y-0">
      <div className="rounded-none lg:rounded-[var(--radius-lg)] overflow-hidden">
      {/* Header / Bannière */}
      <div className="relative">
        <div
          className="overflow-hidden h-32 w-full bg-muted sm:h-40 md:h-48"
          style={{
            aspectRatio: "1128/191",
            maxHeight: "191px",
            backgroundImage: company.coverImageUrl ? `url(${company.coverImageUrl})` : undefined,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          {!company.coverImageUrl && (
            <div className="h-full w-full bg-gradient-to-br from-[var(--primary)]/20 via-muted to-[var(--primary)]/10" />
          )}
        </div>
        <div className="absolute bottom-[-0.75rem] left-4 right-4 sm:left-6 lg:left-8">
          <div className="flex flex-wrap items-end gap-4 pb-0 pt-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border-4 border-background bg-muted shadow-md sm:h-24 sm:w-24">
              {company.logoUrl ? (
                <img
                  src={company.logoUrl}
                  alt=""
                  className="h-full w-full object-contain"
                  width={96}
                  height={96}
                />
              ) : (
                <Building2 className="h-10 w-10 text-[var(--muted-foreground)] sm:h-12 sm:w-12" />
              )}
            </div>
            
          </div>
        </div>
      </div>
              <div className="p-6 bg-background flex flex-wrap items-end gap-4 border-b border-[var(--border)]">
              <div className="min-w-0 flex-1 pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl capitalize font-bold text-[var(--foreground)] sm:text-3xl">{company.companyName}</h1>
                {company.offers.length >= 3 && (
                  <span className="rounded-full bg-[var(--primary)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--primary)]">
                    Entreprise active
                  </span>
                )}
              </div>
              {quickInfos.length > 0 && (
                <p className="mt-2 flex flex-wrap gap-x-1  text-[var(--muted-foreground)] capitalize">
                  {quickInfos.map((info, i) => (
                    <span key={info.key}>
                      {i > 0 && " · "}
                      {info.key === "web" ? (
                        <a
                          href={company.companyWebsite!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[var(--primary)] hover:underline"
                        >
                          {info.label}
                        </a>
                      ) : (
                        info.label
                      )}
                    </span>
                  ))}
                </p>
              )}
            </div>
            <div className="flex shrink-0 gap-2 pb-1">
              {company.offers.length > 0 && (
                <Button asChild size="sm" className="gap-1.5">
                  <Link href={`/dashboard/jobs?companyId=${encodeURIComponent(company.id)}`}>
                    <Briefcase className="h-4 w-4" />
                    Voir les {company.offers.length} offre{company.offers.length > 1 ? "s" : ""}
                  </Link>
                </Button>
              )}
              {company.companyWebsite && (
                <Button asChild size="sm" className="gap-1.5">
                  <a
                    href={company.companyWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Visiter le site web
                  </a>
                </Button>
              )}
              <Button
                variant={isFollowing ? "secondary" : "outline"}
                size="sm"
                className="gap-1.5"
                onClick={() => {
                  setIsFollowing((v) => !v);
                  toast.success(!isFollowing ? "Vous suivez cette entreprise" : "Vous ne suivez plus cette entreprise");
                }}
              >
                {isFollowing ? (
                  <>
                    <BellOff className="h-4 w-4" />
                    Ne plus suivre
                  </>
                ) : (
                  <>
                    <Bell className="h-4 w-4" />
                    Suivre
                  </>
                )}
              </Button>
              <div className="relative shrink-0" ref={plusMenuRef}>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setPlusMenuOpen((v) => !v)}
                  title="Plus"
                  aria-expanded={plusMenuOpen}
                  aria-haspopup="true"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
                {plusMenuOpen && (
                  <div className="absolute right-0 top-full z-50 mt-1 min-w-[180px] rounded-md border border-[var(--border)] bg-background py-1 shadow-lg">
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
                      onClick={handleShare}
                    >
                      <Share2 className="h-4 w-4 text-[var(--muted-foreground)]" />
                      Partager
                    </button>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
                      onClick={handleReport}
                    >
                      <Flag className="h-4 w-4 text-[var(--muted-foreground)]" />
                      Signaler
                    </button>
                  </div>
                )}
              </div>
            </div>
              </div>
      {/* Barre de navigation (tabs) */}
      <nav className="border-b border-[var(--border)] bg-background" aria-label="Sections de la fiche">
        <div className="flex gap-0 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative shrink-0 px-4 py-4 font-medium transition-colors ${
                activeTab === tab.id
                  ? "text-[var(--primary)]"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {tab.label}
              {tab.id === "jobs" && company.offers.length > 0 && (
                <span className="ml-1.5 text-[var(--muted-foreground)]">({company.offers.length})</span>
              )}
              {activeTab === tab.id && (
                <span
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--primary)]"
                  aria-hidden
                />
              )}
            </button>
          ))}
        </div>
      </nav>
      </div>
      <div className="mt-6">
        {activeTab === "home" && (
          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <div className="min-w-0">
              <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
                <CardContent className="pt-6">
                  <h2 className="text-lg font-semibold">À propos</h2>
                  <div className="mt-3  text-[var(--muted-foreground)]">
                    {descriptionExpanded ? (
                      <p className="whitespace-pre-wrap">{company.description}</p>
                    ) : (
                      <p className="whitespace-pre-wrap">
                        {descriptionPreview || "Aucune description renseignée."}
                      </p>
                    )}
                    {showVoirPlus && (
                      <button
                        type="button"
                        onClick={() => setDescriptionExpanded((v) => !v)}
                        className="mt-2 font-medium text-[var(--primary)] hover:underline"
                      >
                        {descriptionExpanded ? "Voir moins" : "Voir plus"}
                      </button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
            <div className="lg:sticky lg:top-6 lg:self-start">
              <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
                <CardContent className="pt-6">
                  <h3 className="font-semibold text-[var(--foreground)]">Informations générales</h3>
                  <ul className="mt-3 space-y-2 ">
                    {company.companyWebsite && (
                      <li className="flex items-center gap-2">
                        <Globe className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                        <a
                          href={company.companyWebsite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[var(--primary)] hover:underline"
                        >
                          Site web
                        </a>
                      </li>
                    )}
                    {company.industry && (
                      <li className="flex items-center gap-2">
                        <Briefcase className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                        <span>{company.industry}</span>
                      </li>
                    )}
                    {company.companySize && (
                      <li className="flex items-center gap-2">
                        <Users className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                        <span>{COMPANY_SIZE_LABELS[company.companySize] ?? company.companySize}</span>
                      </li>
                    )}
                    {(company.headquarters || company.address) && (
                      <li className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                        <span>{company.headquarters || company.address}</span>
                      </li>
                    )}
                    {company.createdAt && (
                      <li className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                        <span>Créée le {formatDate(company.createdAt)}</span>
                      </li>
                    )}
                  </ul>
                  {specializationsList.length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs font-medium text-[var(--muted-foreground)]">Spécialités</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {specializationsList.map((s) => (
                          <span
                            key={s}
                            className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-[var(--foreground)]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
              {recentOffers.length > 0 && (
                <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] mt-4">
                  <CardContent className="pt-6">
                    <h3 className="font-semibold text-[var(--foreground)]">Offres d&apos;emploi récentes</h3>
                    <ul className="mt-3 space-y-2">
                      {recentOffers.map((offer) => (
                        <li key={offer.id}>
                          <Link
                            href={`/dashboard/jobs/${offer.id}`}
                            className="block rounded-md py-1.5  text-[var(--foreground)] hover:bg-muted/50 hover:text-[var(--primary)]"
                          >
                            <span className="font-medium">{offer.title}</span>
                            <p className="text-xs text-[var(--muted-foreground)]">
                              {[offer.location, offer.publishedAt && formatDate(offer.publishedAt)]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3 w-full"
                      type="button"
                      onClick={() => setActiveTab("jobs")}
                    >
                      Voir tous les emplois ({company.offers.length})
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
            {similarCompanies.length > 0 && (
              <div className="mt-8 lg:col-span-2">
                <h3 className="mb-3 font-semibold text-[var(--foreground)]">Entreprises similaires</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {similarCompanies.map((similar) => (
                    <Link
                      key={similar.id}
                      href={`/dashboard/companies/${similar.id}`}
                      className="flex items-center gap-3 rounded-lg border border-[var(--border)] bg-card p-3 transition-colors hover:bg-muted/50"
                    >
                      {similar.logoUrl ? (
                        <img
                          src={similar.logoUrl}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-lg object-contain"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                          <Building2 className="h-5 w-5 text-[var(--muted-foreground)]" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[var(--foreground)] truncate">{similar.companyName}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {similar.industry}
                          {similar.publishedOffersCount != null && similar.publishedOffersCount > 0 && (
                            <> · {similar.publishedOffersCount} offre{similar.publishedOffersCount > 1 ? "s" : ""}</>
                          )}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "about" && (
          <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
            <CardContent className="pt-6">
              <h2 className="text-lg font-semibold">À propos</h2>
              <div className="mt-4  text-[var(--muted-foreground)]">
                {company.description ? (
                  <p className="whitespace-pre-wrap">{company.description}</p>
                ) : (
                  <p>Aucune description renseignée.</p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === "jobs" && (
          <div className="space-y-4">
            {company.offers.length > 0 ? (
              <>
                {company.offers.length >= 1 && (
                  <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] border-[var(--primary)]/20">
                    <CardContent className="py-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm text-[var(--muted-foreground)]">
                          Recevez des notifications pour les nouvelles offres de cette entreprise.
                        </p>
                        <Button
                          variant={jobAlertActive ? "secondary" : "outline"}
                          size="sm"
                          className="gap-1.5"
                          onClick={() => {
                            setJobAlertActive((v) => !v);
                            toast.success(!jobAlertActive ? "Alerte activée pour cette entreprise" : "Alerte désactivée");
                          }}
                        >
                          {jobAlertActive ? (
                            <>
                              <BellOff className="h-4 w-4" />
                              Désactiver l&apos;alerte
                            </>
                          ) : (
                            <>
                              <Bell className="h-4 w-4" />
                              Créer une alerte emploi
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
                <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
                  <CardContent className="pt-6">
                    <h3 className="font-semibold">Filtres</h3>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <Input
                        type="text"
                        placeholder="Lieu"
                        value={jobFilters.location}
                        onChange={(e) => setJobFilters((f) => ({ ...f, location: e.target.value }))}
                        className="h-9 w-40"
                      />
                      <select
                        value={jobFilters.employmentType}
                        onChange={(e) =>
                          setJobFilters((f) => ({ ...f, employmentType: e.target.value }))
                        }
                        className="h-9 rounded-md border border-input bg-background px-3 "
                      >
                        <option value="">Type de contrat</option>
                        {Object.entries(EMPLOYMENT_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                      <select
                        value={jobFilters.seniority}
                        onChange={(e) =>
                          setJobFilters((f) => ({ ...f, seniority: e.target.value }))
                        }
                        className="h-9 rounded-md border border-input bg-background px-3 "
                      >
                        <option value="">Niveau d&apos;expérience</option>
                        {Object.entries(SENIORITY_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </div>
                  </CardContent>
                </Card>
                <ul className="space-y-2">
                  {filteredOffers.map((offer) => (
                    <li key={offer.id}>
                      <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] transition-shadow hover:shadow-md">
                        <CardContent className="p-4">
                          <Link href={`/dashboard/jobs/${offer.id}`} className="block group">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <h3 className="font-semibold text-[var(--foreground)] group-hover:text-[var(--primary)]">
                                  {offer.title}
                                </h3>
                                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                                  {[offer.location, offer.employmentType && EMPLOYMENT_LABELS[offer.employmentType], offer.seniority && SENIORITY_LABELS[offer.seniority], offer.publishedAt && formatDate(offer.publishedAt)]
                                    .filter(Boolean)
                                    .join(" · ")}
                                </p>
                                <span className="mt-1.5 inline-block rounded bg-[var(--status-success-bg)] px-2 py-0.5 text-xs font-medium text-[var(--status-success)]">
                                  Candidature simplifiée
                                </span>
                              </div>
                              <span className=" font-medium text-[var(--primary)]">
                                Voir l&apos;offre →
                              </span>
                            </div>
                          </Link>
                        </CardContent>
                      </Card>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Button asChild size="sm" className="gap-1.5">
                    <Link href={`/dashboard/jobs?companyId=${encodeURIComponent(company.id)}`}>
                      <Briefcase className="h-4 w-4" />
                      Voir toutes les offres dans la recherche
                    </Link>
                  </Button>
                </div>
                {filteredOffers.length === 0 && (
                  <p className="text-center  text-[var(--muted-foreground)]">
                    Aucune offre ne correspond aux filtres.
                  </p>
                )}
              </>
            ) : (
              <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
                <CardContent className="py-12 text-center text-[var(--muted-foreground)]">
                  <Briefcase className="mx-auto h-12 w-12 opacity-50" />
                  <p className="mt-3 font-medium">Aucune offre ouverte pour le moment.</p>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
