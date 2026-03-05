"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog } from "@/components/ui/dialog";
import {
  Building2,
  MapPin,
  Users,
  Briefcase,
  ExternalLink,
  Globe,
  Calendar,
  Pencil,
} from "lucide-react";
import { toast } from "sonner";

const COMPANY_SIZE_OPTIONS = [
  { value: "", label: "—" },
  { value: "1-10", label: "1-10 salariés" },
  { value: "11-50", label: "11-50 salariés" },
  { value: "51-200", label: "51-200 salariés" },
  { value: "201-500", label: "201-500 salariés" },
  { value: "500+", label: "500+ salariés" },
];

const COMPANY_SIZE_LABELS: Record<string, string> = {
  "1-10": "1-10 salariés",
  "11-50": "11-50 salariés",
  "51-200": "51-200 salariés",
  "201-500": "201-500 salariés",
  "500+": "500+ salariés",
};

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

const DESCRIPTION_PREVIEW_LENGTH = 280;

type Offer = {
  id: string;
  title: string;
  location: string | null;
  employmentType: string | null;
  seniority: string | null;
  publishedAt: string | null;
  status?: string;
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
  glassdoorUrl?: string | null;
  reviewsWidgetUrl?: string | null;
  createdAt?: string | null;
  jobOffers?: Offer[];
};

type EditingSection = "general" | "description" | null;

export function RecruiterCompanyForm({ className = "" }: { className?: string }) {
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savingCover, setSavingCover] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<EditingSection>(null);
  const [coverUrlInput, setCoverUrlInput] = useState("");
  const [activeTab, setActiveTab] = useState<"home" | "about" | "jobs">("home");
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [jobFilters, setJobFilters] = useState({
    location: "",
    employmentType: "",
    seniority: "",
  });
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    companyName: "",
    companyWebsite: "",
    glassdoorUrl: "",
    reviewsWidgetUrl: "",
    industry: "",
    companySize: "",
    headquarters: "",
    specializations: "",
    address: "",
    description: "",
  });

  const offers = useMemo(() => company?.jobOffers ?? [], [company?.jobOffers]);

  function loadCompany() {
    setLoading(true);
    fetch("/api/recruiters/company")
      .then((r) => (r.status === 404 ? null : r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setCompany(data);
          setCoverUrlInput(data.coverImageUrl ?? "");
          setForm({
            companyName: data.companyName ?? "",
            companyWebsite: data.companyWebsite ?? "",
            glassdoorUrl: data.glassdoorUrl ?? "",
            reviewsWidgetUrl: data.reviewsWidgetUrl ?? "",
            industry: data.industry ?? "",
            companySize: data.companySize ?? "",
            headquarters: data.headquarters ?? "",
            specializations: data.specializations ?? "",
            address: data.address ?? "",
            description: data.description ?? "",
          });
        } else setCompany(null);
      })
      .catch(() => {
        setCompany(null);
        toast.error("Impossible de charger l'entreprise");
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadCompany();
  }, []);

  function openModal(section: "general" | "description") {
    if (company) {
      setForm({
        companyName: company.companyName ?? "",
        companyWebsite: company.companyWebsite ?? "",
        glassdoorUrl: company.glassdoorUrl ?? "",
        reviewsWidgetUrl: company.reviewsWidgetUrl ?? "",
        industry: company.industry ?? "",
        companySize: company.companySize ?? "",
        headquarters: company.headquarters ?? "",
        specializations: company.specializations ?? "",
        address: company.address ?? "",
        description: company.description ?? "",
      });
    }
    setEditingSection(section);
    setModalOpen(true);
  }

  async function patchCompany(data: Partial<Company>) {
    if (!company) return false;
    const res = await fetch("/api/recruiters/company", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const updated = await res.json();
      setCompany((prev) => (prev ? { ...prev, ...updated, jobOffers: prev.jobOffers ?? [] } : null));
      return true;
    }
    const err = await res.json().catch(() => ({}));
    toast.error(err.error ?? "Une erreur s'est produite. Réessayez.");
    return false;
  }

  async function handleSubmitGeneral(e: React.FormEvent) {
    e.preventDefault();
    if (!company) return;
    setSaving(true);
    try {
      const ok = await patchCompany({
        companyName: form.companyName.trim() || undefined,
        companyWebsite: form.companyWebsite.trim() || null,
        glassdoorUrl: form.glassdoorUrl.trim() || null,
        industry: form.industry.trim() || null,
        companySize: form.companySize || null,
        headquarters: form.headquarters.trim() || null,
        address: form.address.trim() || null,
      });
      if (ok) {
        setModalOpen(false);
        setEditingSection(null);
        toast.success("Informations enregistrées");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitDescription(e: React.FormEvent) {
    e.preventDefault();
    if (!company) return;
    setSaving(true);
    try {
      const ok = await patchCompany({
        specializations: form.specializations.trim() || null,
        description: form.description.trim() || null,
      });
      if (ok) {
        setModalOpen(false);
        setEditingSection(null);
        toast.success("Description enregistrée");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleLogoUpload(file: File) {
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/recruiters/company/logo", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.ok && company) {
        setCompany({ ...company, logoUrl: data.logoUrl });
        toast.success("Logo mis à jour");
      } else toast.error(data.error ?? "Erreur lors de l'upload");
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleSaveCover() {
    if (!company) return;
    setSavingCover(true);
    try {
      const res = await fetch("/api/recruiters/company", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ coverImageUrl: coverUrlInput.trim() || null }),
      });
      if (res.ok) {
        const updated = await res.json();
        setCompany((prev) => (prev ? { ...prev, ...updated, jobOffers: prev.jobOffers ?? [] } : null));
        setCoverUrlInput(updated.coverImageUrl ?? "");
        toast.success("Bannière enregistrée");
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setSavingCover(false);
    }
  }

  const quickInfos = [
    company?.industry && { label: company.industry, key: "industry" },
    company?.companySize && {
      label: COMPANY_SIZE_LABELS[company.companySize] ?? company.companySize,
      key: "size",
    },
    (company?.headquarters || company?.address) && {
      label: company.headquarters || company.address,
      key: "hq",
    },
    company?.companyWebsite && { label: "Site web", key: "web" },
  ].filter(Boolean) as { label: string; key: string }[];

  const descriptionPreview =
    company?.description && company.description.length > DESCRIPTION_PREVIEW_LENGTH
      ? company.description.slice(0, DESCRIPTION_PREVIEW_LENGTH).trim() + "…"
      : company?.description ?? "";
  const showVoirPlus = company?.description && company.description.length > DESCRIPTION_PREVIEW_LENGTH;

  const filteredOffers = useMemo(() => {
    let list = offers;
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
  }, [offers, jobFilters]);

  const recentOffers = offers.slice(0, 3);
  const specializationsList = company?.specializations
    ? company.specializations.split(/[,;]/).map((s) => s.trim()).filter(Boolean) ?? []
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

  if (loading) {
    return (
      <div className={className}>
        <div className="h-10 w-48 animate-pulse rounded bg-muted" />
        <div className="mt-6 h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (!company) {
    return (
      <Card className={`rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)] ${className}`}>
        <CardContent className="py-12 text-center">
          <Building2 className="mx-auto h-12 w-12 text-[var(--muted-foreground)]/50" />
          <p className="mt-3 font-medium">Aucune entreprise associée à votre compte.</p>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Votre entreprise a été créée lors de l&apos;inscription. Contactez le support si vous ne voyez pas votre fiche.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`space-y-0 ${className}`}>
      <div className="rounded-none lg:rounded-[var(--radius-lg)] overflow-hidden">
        {/* Header / Bannière (même rendu que fiche candidat) */}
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
            {/* Recruteur : barre "Changer la bannière" en overlay en bas de la bannière */}
            <div className="absolute bottom-0 left-0 right-0 flex flex-wrap items-center gap-2 bg-background/95 px-3 py-2 border-t border-[var(--border)]">
              <Label htmlFor="cover-url-recruiter" className="text-xs font-medium text-[var(--muted-foreground)] shrink-0">
                Bannière (URL)
              </Label>
              <Input
                id="cover-url-recruiter"
                type="url"
                value={coverUrlInput}
                onChange={(e) => setCoverUrlInput(e.target.value)}
                placeholder="https://... (1128×191px)"
                className="h-8 flex-1 min-w-[140px] text-sm"
              />
              <Button type="button" size="sm" disabled={savingCover} onClick={handleSaveCover}>
                {savingCover ? "Envoi…" : "Changer la bannière"}
              </Button>
            </div>
          </div>
          <div className="absolute bottom-[-0.75rem] left-4 right-4 sm:left-6 lg:left-8">
            <div className="flex flex-wrap items-end gap-4 pb-0 pt-4">
              <div className="flex flex-col items-start gap-2">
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
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploadingLogo}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleLogoUpload(f);
                    e.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingLogo}
                  onClick={() => logoInputRef.current?.click()}
                >
                  {uploadingLogo ? "Envoi…" : "Changer le logo"}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Nom + infos rapides + boutons (Visiter le site, Modifier) */}
        <div className="p-6 bg-background flex flex-wrap items-end gap-4 border-b border-[var(--border)]">
          <div className="min-w-0 flex-1 pb-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl capitalize font-bold text-[var(--foreground)] sm:text-3xl">
                {company.companyName}
              </h1>
              {offers.length >= 3 && (
                <span className="rounded-full bg-[var(--primary)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--primary)]">
                  Entreprise active
                </span>
              )}
            </div>
            {quickInfos.length > 0 && (
              <p className="mt-2 flex flex-wrap gap-x-1 text-[var(--muted-foreground)] capitalize">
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
            {company.companyWebsite && (
              <Button asChild size="sm" className="gap-1.5">
                <a href={company.companyWebsite} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  Visiter le site web
                </a>
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => openModal("general")}
            >
              <Pencil className="h-3.5 w-3.5" />
              Modifier les infos
            </Button>
          </div>
        </div>

        {/* Barre d'onglets */}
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
                {tab.id === "jobs" && offers.length > 0 && (
                  <span className="ml-1.5 text-[var(--muted-foreground)]">({offers.length})</span>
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold">À propos</h2>
                    <Button variant="outline" size="sm" className="gap-1.5" onClick={() => openModal("description")}>
                      <Pencil className="h-3.5 w-3.5" />
                      Modifier
                    </Button>
                  </div>
                  <div className="mt-3 text-[var(--muted-foreground)]">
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
            <div className="lg:sticky lg:top-6 lg:self-start space-y-4">
              <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
                <CardContent className="pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-[var(--foreground)]">Informations générales</h3>
                    <Button variant="outline" size="sm" className="gap-1.5" onClick={() => openModal("general")}>
                      <Pencil className="h-3.5 w-3.5" />
                      Modifier
                    </Button>
                  </div>
                  <ul className="mt-3 space-y-2">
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
                <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
                  <CardContent className="pt-6">
                    <h3 className="font-semibold text-[var(--foreground)]">Offres d&apos;emploi récentes</h3>
                    <ul className="mt-3 space-y-2">
                      {recentOffers.map((offer) => (
                        <li key={offer.id}>
                          <Link
                            href={`/dashboard/offers/${offer.id}`}
                            className="block rounded-md py-1.5 text-[var(--foreground)] hover:bg-muted/50 hover:text-[var(--primary)]"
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
                      Voir toutes les offres ({offers.length})
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}

        {activeTab === "about" && (
          <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
            <CardContent className="pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">À propos</h2>
                <Button variant="outline" size="sm" className="gap-1.5" onClick={() => openModal("description")}>
                  <Pencil className="h-3.5 w-3.5" />
                  Modifier
                </Button>
              </div>
              <div className="mt-4 text-[var(--muted-foreground)]">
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
            {offers.length > 0 ? (
              <>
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
                        className="h-9 rounded-md border border-input bg-background px-3"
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
                        className="h-9 rounded-md border border-input bg-background px-3"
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
                          <Link href={`/dashboard/offers/${offer.id}`} className="block group">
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
                                {offer.status && (
                                  <span className="mt-1.5 inline-block rounded bg-muted px-2 py-0.5 text-xs font-medium text-[var(--muted-foreground)]">
                                    {offer.status === "published" ? "Publiée" : "Brouillon"}
                                  </span>
                                )}
                              </div>
                              <span className="font-medium text-[var(--primary)]">Modifier l&apos;offre →</span>
                            </div>
                          </Link>
                        </CardContent>
                      </Card>
                    </li>
                  ))}
                </ul>
                {filteredOffers.length === 0 && (
                  <p className="text-center text-[var(--muted-foreground)]">
                    Aucune offre ne correspond aux filtres.
                  </p>
                )}
              </>
            ) : (
              <Card className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
                <CardContent className="py-12 text-center text-[var(--muted-foreground)]">
                  <Briefcase className="mx-auto h-12 w-12 opacity-50" />
                  <p className="mt-3 font-medium">Aucune offre pour le moment.</p>
                  <Button asChild variant="outline" size="sm" className="mt-3">
                    <Link href="/dashboard/offers/new">Publier une offre</Link>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* Modale Informations générales */}
      <Dialog
        open={modalOpen && editingSection === "general"}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditingSection(null);
        }}
        title="Modifier les informations générales"
        description="Nom, site web, secteur, taille, adresses"
        className="max-w-lg"
      >
        <form onSubmit={handleSubmitGeneral} className="space-y-4">
          <div>
            <Label htmlFor="g-companyName">Nom de l&apos;entreprise *</Label>
            <Input
              id="g-companyName"
              value={form.companyName}
              onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
              className="mt-1"
              required
            />
          </div>
          <div>
            <Label htmlFor="g-companyWebsite">Site web</Label>
            <Input
              id="g-companyWebsite"
              type="url"
              value={form.companyWebsite}
              onChange={(e) => setForm((f) => ({ ...f, companyWebsite: e.target.value }))}
              placeholder="https://..."
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="g-glassdoorUrl">Avis employeur (Glassdoor / Indeed / Kununu)</Label>
            <Input
              id="g-glassdoorUrl"
              type="url"
              value={form.glassdoorUrl}
              onChange={(e) => setForm((f) => ({ ...f, glassdoorUrl: e.target.value }))}
              placeholder="https://www.glassdoor.fr/..."
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="g-reviewsWidgetUrl">Widget avis (iframe)</Label>
            <Input
              id="g-reviewsWidgetUrl"
              type="url"
              value={form.reviewsWidgetUrl}
              onChange={(e) => setForm((f) => ({ ...f, reviewsWidgetUrl: e.target.value }))}
              placeholder="https://... (URL d'embed iframe pour afficher les avis sur le site carrières)"
              className="mt-1"
            />
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Si votre plateforme d&apos;avis fournit une URL d&apos;embed (iframe), collez-la ici pour afficher le widget sur la page carrières.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="g-industry">Secteur</Label>
              <Input
                id="g-industry"
                value={form.industry}
                onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value }))}
                placeholder="Ex. Technologie"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="g-companySize">Taille</Label>
              <select
                id="g-companySize"
                value={form.companySize}
                onChange={(e) => setForm((f) => ({ ...f, companySize: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {COMPANY_SIZE_OPTIONS.map((o) => (
                  <option key={o.value || "e"} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <Label htmlFor="g-headquarters">Siège social</Label>
            <Input
              id="g-headquarters"
              value={form.headquarters}
              onChange={(e) => setForm((f) => ({ ...f, headquarters: e.target.value }))}
              placeholder="Adresse du siège"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="g-address">Adresse (autre)</Label>
            <Input
              id="g-address"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              placeholder="Complément d'adresse"
              className="mt-1"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modale Spécialisations & description */}
      <Dialog
        open={modalOpen && editingSection === "description"}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditingSection(null);
        }}
        title="Modifier la description et les spécialisations"
        description="Spécialisations et présentation de l'entreprise"
        className="max-w-lg"
      >
        <form onSubmit={handleSubmitDescription} className="space-y-4">
          <div>
            <Label htmlFor="d-specializations">Spécialisations</Label>
            <Input
              id="d-specializations"
              value={form.specializations}
              onChange={(e) => setForm((f) => ({ ...f, specializations: e.target.value }))}
              placeholder="Ex. SaaS, Recrutement tech"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="d-description">Description</Label>
            <textarea
              id="d-description"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Présentation, activités, culture…"
              className="mt-1 w-full min-h-[120px] rounded-md border border-input bg-background px-3 py-2 text-sm"
              maxLength={10000}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
