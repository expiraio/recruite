"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { AvatarCropModal } from "@/components/dashboard/AvatarCropModal";
import {
  TIMEZONE_OPTIONS,
  getDefaultTimezone,
  getTimezoneGroups,
  getTimezoneOffsetLabel,
} from "@/lib/timezones";
import { User, Mail, Calendar, Shield, ExternalLink, BarChart3, Copy, CheckCircle, AlertCircle, Building2, Download, FileText, Bell } from "lucide-react";

type Me = {
  id: string;
  email: string;
  role: string;
  emailVerified?: boolean;
  has2fa?: boolean;
  createdAt?: string;
  lastLoginAt?: string | null;
  preferences: {
    locale?: string;
    timezone?: string;
    emailNotifications?: boolean;
    newOffersNewsletter?: "off" | "daily" | "weekly";
    goals?: { profile_views_week?: number; profile_views_month?: number };
  } | null;
  candidateProfile?: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    location: string | null;
    currentTitle: string | null;
    profilePhotoUrl: string | null;
    profileCompleteness: number;
  };
  recruiterProfile?: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    position: string | null;
    companyId: string | null;
    notificationSettings?: { notifyOnHire?: boolean } | null;
    company?: { companyName: string; logoUrl: string | null } | null;
  };
};

export function AccountSettingsBlock({ className = "" }: { className?: string }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loadingMe, setLoadingMe] = useState(true);
  const [profileForm, setProfileForm] = useState({ firstName: "", lastName: "", phone: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [preferences, setPreferences] = useState<{
    locale?: string;
    timezone?: string;
    emailNotifications?: boolean;
    goals?: { profile_views_week?: number; profile_views_month?: number };
  }>({});
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [lastLoginAt, setLastLoginAt] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [profileLinkCopied, setProfileLinkCopied] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [notifyOnHire, setNotifyOnHire] = useState(false);
  const [savingNotifyOnHire, setSavingNotifyOnHire] = useState(false);

  useEffect(() => {
    fetch("/api/users/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setMe(data);
          if (data.lastLoginAt != null) setLastLoginAt(data.lastLoginAt);
          const profile = data.candidateProfile ?? data.recruiterProfile;
          if (profile) {
            setProfileForm({
              firstName: profile.firstName ?? "",
              lastName: profile.lastName ?? "",
              phone: profile.phone ?? "",
            });
          }
          setPreferences((data.preferences as typeof preferences) ?? {});
          if (data.recruiterProfile) {
            const s = data.recruiterProfile.notificationSettings as { notifyOnHire?: boolean } | null | undefined;
            setNotifyOnHire(s?.notifyOnHire ?? false);
          }
        }
      })
      .finally(() => setLoadingMe(false));
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      if (res.ok) {
        const data = await res.json();
        setMe((prev) => (prev ? { ...prev, candidateProfile: data.candidateProfile ?? prev.candidateProfile, recruiterProfile: data.recruiterProfile ?? prev.recruiterProfile } : null));
        toast.success("Profil enregistré");
      } else {
        toast.error("Erreur lors de l'enregistrement");
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePreferences(e: React.FormEvent) {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await fetch("/api/users/me/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preferences),
      });
      if (res.ok) {
        const data = await res.json();
        setPreferences(data);
        setMe((prev) => (prev ? { ...prev, preferences: data } : null));
        toast.success("Préférences enregistrées");
      } else {
        toast.error("Erreur lors de l'enregistrement");
      }
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleAvatarCropped(blob: Blob) {
    const file = new File([blob], "avatar.jpg", { type: "image/jpeg" });
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/users/me/avatar", { method: "POST", body: fd });
      if (res.ok) {
        const data = await res.json();
        setMe((prev) =>
          prev?.candidateProfile ? { ...prev, candidateProfile: { ...prev.candidateProfile, profilePhotoUrl: data.avatarUrl } } : prev
        );
        setAvatarFile(null);
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error ?? "Erreur upload");
      }
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleCompanyLogoUpload(file: File) {
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/recruiters/company/logo", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMe((prev) =>
          prev?.recruiterProfile?.company
            ? {
                ...prev,
                recruiterProfile: {
                  ...prev.recruiterProfile,
                  company: { ...prev.recruiterProfile.company!, logoUrl: data.logoUrl },
                },
              }
            : prev
        );
        toast.success("Logo mis à jour");
      } else {
        toast.error(data.error ?? "Erreur lors de l’upload");
      }
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      const res = await fetch("/api/users/me/export-data");
      if (!res.ok) throw new Error("Export failed");
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cvtheque-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Erreur lors de l'export.");
    } finally {
      setExporting(false);
    }
  }

  async function handleDeleteAccount() {
    if (deleteConfirm !== "SUPPRIMER") {
      toast.error("Tapez SUPPRIMER pour confirmer.");
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch("/api/gdpr/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Erreur lors de la suppression.");
        setDeleting(false);
        return;
      }
      await signOut({ redirect: false });
      window.location.href = "/";
    } catch {
      toast.error("Erreur lors de la suppression.");
      setDeleting(false);
    }
  }

  if (loadingMe) {
    return (
      <div className={className}>
        <div className="space-y-6">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
              <CardContent className="pt-6">
                <div className="h-6 w-48 rounded-xl bg-[var(--muted)] animate-pulse" />
                <div className="mt-3 h-4 w-64 rounded-xl bg-[var(--muted)]/70 animate-pulse" />
                <div className="mt-6 space-y-3">
                  <div className="h-10 rounded-xl bg-[var(--muted)]/50 animate-pulse" />
                  <div className="h-10 rounded-xl bg-[var(--muted)]/50 animate-pulse" />
                  <div className="h-10 w-32 rounded-xl bg-[var(--muted)]/50 animate-pulse" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const isCandidate = !!me?.candidateProfile;

  return (
    <div className={`space-y-8 ${className}`}>
      <nav
        className="rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-4 shadow-[var(--shadow-sm)]"
        aria-label="Sur cette page"
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-3">Sur cette page</p>
        <ul className="flex flex-wrap gap-x-1 gap-y-1 text-sm">
          <li>
            <a href="#profil-utilisateur" className="inline-block rounded-lg px-3 py-2 text-[var(--primary)] hover:bg-[var(--muted)]/50 hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:ring-offset-2">Profil utilisateur</a>
          </li>
          {isCandidate && (
            <li>
              <a href="#photo-profil" className="inline-block rounded-lg px-3 py-2 text-[var(--primary)] hover:bg-[var(--muted)]/50 hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:ring-offset-2">Photo de profil</a>
            </li>
          )}
          {me?.role === "recruiter" && (
            <>
              <li>
                <a href="#logo-entreprise" className="inline-block rounded-lg px-3 py-2 text-[var(--primary)] hover:bg-[var(--muted)]/50 hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:ring-offset-2">Logo entreprise</a>
              </li>
              <li>
                <a href="#notifications-recrutement" className="inline-block rounded-lg px-3 py-2 text-[var(--primary)] hover:bg-[var(--muted)]/50 hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:ring-offset-2">Notifications</a>
              </li>
            </>
          )}
          <li>
            <a href="#preferences" className="inline-block rounded-lg px-3 py-2 text-[var(--primary)] hover:bg-[var(--muted)]/50 hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:ring-offset-2">Préférences</a>
          </li>
          <li>
            <a href="#securite" className="inline-block rounded-lg px-3 py-2 text-[var(--primary)] hover:bg-[var(--muted)]/50 hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:ring-offset-2">Sécurité</a>
          </li>
          <li>
            <a href="#export" className="inline-block rounded-lg px-3 py-2 text-[var(--primary)] hover:bg-[var(--muted)]/50 hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:ring-offset-2">Export données</a>
          </li>
          <li>
            <a href="#suppression" className="inline-block rounded-lg px-3 py-2 text-[var(--primary)] hover:bg-[var(--muted)]/50 hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:ring-offset-2">Suppression compte</a>
          </li>
        </ul>
      </nav>
      <Card id="profil-utilisateur" className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] scroll-mt-6">
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
                <User className="h-5 w-5 text-[var(--muted-foreground)]" />
                Profil utilisateur
              </h2>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">Identité et coordonnées de votre compte.</p>
            </div>
            {isCandidate && me?.candidateProfile?.profilePhotoUrl && (
              <Image
                src={me.candidateProfile.profilePhotoUrl}
                alt=""
                width={56}
                height={56}
                className="size-14 rounded-full border-2 border-[var(--border)] object-cover shrink-0"
                unoptimized
              />
            )}
          </div>
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[var(--muted)]/30 px-3 py-2 text-sm">
              <Mail className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />
              <span className="text-[var(--muted-foreground)]">Email :</span>
              <span className="font-medium text-[var(--foreground)]">{me?.email ?? "—"}</span>
              {me?.emailVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-success-bg)] px-2 py-0.5 text-xs font-medium text-[var(--status-success)]">
                  <CheckCircle className="h-3.5 w-3.5" /> Vérifié
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/30 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                  <AlertCircle className="h-3.5 w-3.5" /> Non vérifié
                </span>
              )}
              <span className="text-xs text-[var(--muted-foreground)]">(non modifiable)</span>
            </div>
            {isCandidate && me?.candidateProfile && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[var(--muted)]/30 px-3 py-2 text-sm">
                  <BarChart3 className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />
                  <span className="text-[var(--muted-foreground)]">Complétion du profil :</span>
                  <div className="flex flex-1 min-w-[120px] max-w-[200px] h-2 rounded-full bg-[var(--muted)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--primary)] transition-all"
                      style={{ width: `${Math.min(100, me.candidateProfile.profileCompleteness ?? 0)}%` }}
                    />
                  </div>
                  <span className="font-medium tabular-nums">{me.candidateProfile.profileCompleteness ?? 0} %</span>
                  <Button variant="outline" size="sm" className="shrink-0 rounded-full gap-1.5" asChild>
                    <Link href="/dashboard/profile">
                      Compléter mon profil <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0 rounded-full gap-1.5 text-[var(--muted-foreground)]"
                    onClick={() => {
                      const url = typeof window !== "undefined" ? `${window.location.origin}/p/${me.candidateProfile!.id}` : "";
                      if (url) {
                        void navigator.clipboard.writeText(url).then(() => {
                          setProfileLinkCopied(true);
                          toast.success("Lien copié dans le presse-papier");
                          setTimeout(() => setProfileLinkCopied(false), 2000);
                        });
                      }
                    }}
                  >
                    {profileLinkCopied ? <CheckCircle className="h-3.5 w-3.5 text-[var(--status-success)]" /> : <Copy className="h-3.5 w-3.5" />}
                    {profileLinkCopied ? "Copié" : "Copier le lien"}
                  </Button>
                  <Button variant="ghost" size="sm" className="shrink-0 rounded-full gap-1.5 text-[var(--muted-foreground)]" asChild>
                    <Link href={`/p/${me.candidateProfile.id}`} target="_blank" rel="noopener noreferrer">
                      Voir mon profil public
                    </Link>
                  </Button>
                </div>
                {(me.candidateProfile.profileCompleteness ?? 0) < 100 && (
                  <p className="text-xs text-[var(--muted-foreground)] px-1">
                    Astuce : ajoutez un CV, des compétences et votre localisation sur la page Mon profil pour améliorer votre visibilité auprès des recruteurs.
                  </p>
                )}
              </div>
            )}
            {me?.recruiterProfile?.company && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[var(--muted)]/30 px-3 py-2 text-sm">
                <Building2 className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />
                <span className="text-[var(--muted-foreground)]">Entreprise :</span>
                <span className="font-medium text-[var(--foreground)]">{me.recruiterProfile.company.companyName}</span>
                {me.recruiterProfile.position && (
                  <>
                    <span className="text-[var(--muted-foreground)]">·</span>
                    <span className="text-[var(--muted-foreground)]">{me.recruiterProfile.position}</span>
                  </>
                )}
                <Button variant="outline" size="sm" className="shrink-0 rounded-full gap-1.5 ml-auto" asChild>
                  <Link href="/dashboard/company">
                    Modifier la fiche entreprise <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            )}
          </div>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="firstName">Prénom</Label>
                <Input id="firstName" value={profileForm.firstName} onChange={(e) => setProfileForm((f) => ({ ...f, firstName: e.target.value }))} placeholder="Prénom" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Nom</Label>
                <Input id="lastName" value={profileForm.lastName} onChange={(e) => setProfileForm((f) => ({ ...f, lastName: e.target.value }))} placeholder="Nom" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Téléphone</Label>
              <Input id="phone" type="tel" value={profileForm.phone} onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+33 6 12 34 56 78" />
            </div>
            <Button type="submit" disabled={savingProfile} size="sm" className="bg-[var(--primary)] hover:bg-[var(--primary-hover)]">
              {savingProfile ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {isCandidate && (
        <Card id="photo-profil" className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] scroll-mt-6">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold tracking-tight">Photo de profil</h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Visible sur votre profil public. JPEG, PNG ou WebP, max 2 Mo.</p>
            <div className="mt-4 flex flex-wrap items-center gap-6">
              <div className="relative shrink-0 size-24">
                {me?.candidateProfile?.profilePhotoUrl ? (
                  <Image
                    src={me.candidateProfile.profilePhotoUrl}
                    alt=""
                    fill
                    className="rounded-full object-cover border-2 border-[var(--border)]"
                    sizes="96px"
                    unoptimized
                  />
                ) : (
                  <div className="flex size-24 flex-col items-center justify-center gap-1 rounded-full border-2 border-dashed border-[var(--border)] bg-[var(--muted)]/30 text-[var(--muted-foreground)]">
                    <User className="h-10 w-10 opacity-60" />
                    <span className="text-[10px] font-medium">Aucune photo</span>
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2 min-w-0">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)}
                  className="hidden"
                  id="avatar-upload"
                  aria-label="Choisir une photo de profil"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full gap-2 w-fit"
                  onClick={() => document.getElementById("avatar-upload")?.click()}
                >
                  {me?.candidateProfile?.profilePhotoUrl ? "Changer la photo" : "Choisir une photo"}
                </Button>
                {uploadingAvatar && <span className="text-xs text-[var(--muted-foreground)]">Envoi en cours…</span>}
              </div>
            </div>
            <AvatarCropModal
              file={avatarFile}
              open={!!avatarFile}
              onClose={() => setAvatarFile(null)}
              onConfirm={handleAvatarCropped}
            />
          </CardContent>
        </Card>
      )}

      {me?.role === "recruiter" && me?.recruiterProfile?.company && (
        <Card id="logo-entreprise" className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] scroll-mt-6">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold tracking-tight">Logo entreprise</h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              Logo de {me.recruiterProfile.company.companyName}. JPEG, PNG ou WebP, max 2 Mo.
            </p>
            <div className="mt-4 flex items-center gap-4">
              {me.recruiterProfile.company.logoUrl ? (
                <div className="relative size-20 shrink-0 rounded-xl border border-[var(--input)] overflow-hidden">
                  <Image
                    src={me.recruiterProfile.company.logoUrl}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="80px"
                    unoptimized
                  />
                </div>
              ) : (
                <div className="flex size-20 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-[var(--border)] bg-[var(--muted)]/30 text-[var(--muted-foreground)]">
                  <Building2 className="h-8 w-8 opacity-60" />
                  <span className="text-xs font-medium">Aucun logo</span>
                </div>
              )}
              <div className="flex flex-col gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploadingLogo}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleCompanyLogoUpload(f);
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
                  {uploadingLogo ? "Envoi…" : me.recruiterProfile.company.logoUrl ? "Changer le logo" : "Ajouter un logo"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {me?.role === "recruiter" && me?.recruiterProfile?.companyId && (
        <Card id="notifications-recrutement" className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] scroll-mt-6">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-[var(--muted-foreground)]" aria-hidden />
              <h2 className="text-lg font-semibold tracking-tight">Notifications recrutement</h2>
            </div>
            <p id="notify-on-hire-desc" className="mt-1 text-sm text-[var(--muted-foreground)]">
              Recevez une notification dans l&apos;application à chaque embauche dans votre entreprise.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <Checkbox
                id="notifyOnHire"
                aria-describedby="notify-on-hire-desc"
                checked={notifyOnHire}
                disabled={savingNotifyOnHire}
                onCheckedChange={async (checked) => {
                  const value = checked === true;
                  setNotifyOnHire(value);
                  setSavingNotifyOnHire(true);
                  try {
                    const res = await fetch("/api/users/me", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ notificationSettings: { notifyOnHire: value } }),
                    });
                    if (res.ok) {
                      const data = await res.json();
                      setMe((prev) =>
                        prev?.recruiterProfile
                          ? {
                              ...prev,
                              recruiterProfile: {
                                ...prev.recruiterProfile,
                                notificationSettings: data.recruiterProfile?.notificationSettings ?? { notifyOnHire: value },
                              },
                            }
                          : prev
                      );
                      toast.success(value ? "Notifications d'embauche activées" : "Notifications d'embauche désactivées");
                    } else {
                      setNotifyOnHire(!value);
                      toast.error("Une erreur s'est produite. Réessayez.");
                    }
                  } finally {
                    setSavingNotifyOnHire(false);
                  }
                }}
              />
              <Label htmlFor="notifyOnHire" className="cursor-pointer text-sm font-normal">
                Recevoir une notification à chaque embauche dans mon entreprise
              </Label>
            </div>
          </CardContent>
        </Card>
      )}

      <Card id="preferences" className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] scroll-mt-6">
        <CardContent className="pt-6">
          <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
            <Calendar className="h-5 w-5 text-[var(--muted-foreground)]" />
            Préférences
          </h2>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">Langue, fuseau horaire et notifications.</p>
          <form onSubmit={handleSavePreferences} className="mt-4 space-y-3">
            <div className="space-y-2">
              <Label>Langue</Label>
              <select
                value={preferences.locale ?? "fr"}
                onChange={(e) => setPreferences((p) => ({ ...p, locale: e.target.value }))}
                className="flex h-9 w-full max-w-xs rounded-md border border-[var(--input)] bg-transparent px-3 py-1 text-sm shadow-xs"
              >
                <option value="fr">Français</option>
                <option value="en">English</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="timezone">Fuseau horaire</Label>
              <select
                id="timezone"
                value={preferences.timezone ?? getDefaultTimezone()}
                onChange={(e) => setPreferences((p) => ({ ...p, timezone: e.target.value }))}
                className="flex h-9 w-full max-w-md rounded-md border border-[var(--input)] bg-transparent px-3 py-1 text-sm shadow-xs"
              >
                {(() => {
                  const current = preferences.timezone ?? getDefaultTimezone();
                  const inList = TIMEZONE_OPTIONS.some((o) => o.value === current);
                  const groups = getTimezoneGroups();
                  const opts: React.ReactNode[] = [];
                  if (!inList && current) {
                    opts.push(
                      <option key="_current" value={current}>
                        Personnalisé : {current} ({getTimezoneOffsetLabel(current)})
                      </option>
                    );
                  }
                  const order = ["Europe", "Afrique", "Amériques", "Asie", "Pacifique", "UTC"];
                  order.forEach((groupName) => {
                    const items = groups.get(groupName);
                    if (!items?.length) return;
                    opts.push(
                      <optgroup key={groupName} label={groupName}>
                        {items.map(({ value, label }) => (
                          <option key={value} value={value}>
                            {label} ({getTimezoneOffsetLabel(value)})
                          </option>
                        ))}
                      </optgroup>
                    );
                  });
                  return opts;
                })()}
              </select>
              <p className="text-xs text-[var(--muted-foreground)]">
                Utilisé pour l’affichage des dates et heures dans votre tableau de bord.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="emailNotif"
                checked={preferences.emailNotifications ?? true}
                onCheckedChange={(checked) => setPreferences((p) => ({ ...p, emailNotifications: checked === true }))}
              />
              <Label htmlFor="emailNotif" className="text-sm font-normal">Recevoir les notifications par email</Label>
            </div>
            {isCandidate && (
              <div className="space-y-2">
                <Label htmlFor="newOffersNewsletter">Newsletter nouvelles offres</Label>
                <select
                  id="newOffersNewsletter"
                  value={preferences.newOffersNewsletter ?? "off"}
                  onChange={(e) => setPreferences((p) => ({ ...p, newOffersNewsletter: e.target.value as "off" | "daily" | "weekly" }))}
                  className="flex h-9 w-full max-w-xs rounded-md border border-[var(--input)] bg-transparent px-3 py-1 text-sm shadow-xs"
                >
                  <option value="off">Désactivée</option>
                  <option value="daily">Quotidienne (résumé des offres du jour)</option>
                  <option value="weekly">Hebdomadaire (résumé de la semaine)</option>
                </select>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Recevez un email avec les offres récemment publiées sur la CVthèque.
                </p>
              </div>
            )}
            {isCandidate && (
              <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                <p className="text-sm font-medium text-[var(--foreground)]">Objectifs de vues profil</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Définissez un objectif de vues pour suivre vos statistiques (affiché sur la page Statistiques).
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="goalWeek" className="text-xs">Objectif vues / semaine</Label>
                    <Input
                      id="goalWeek"
                      type="number"
                      min={0}
                      step={1}
                      placeholder="Ex. 10"
                      value={preferences.goals?.profile_views_week ?? ""}
                      onChange={(e) => {
                        const v = e.target.value === "" ? undefined : parseInt(e.target.value, 10);
                        setPreferences((p) => ({
                          ...p,
                          goals: {
                            ...p.goals,
                            profile_views_week: v !== undefined && !Number.isNaN(v) ? v : undefined,
                          },
                        }));
                      }}
                      className="max-w-[120px]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="goalMonth" className="text-xs">Objectif vues / mois</Label>
                    <Input
                      id="goalMonth"
                      type="number"
                      min={0}
                      step={1}
                      placeholder="Ex. 40"
                      value={preferences.goals?.profile_views_month ?? ""}
                      onChange={(e) => {
                        const v = e.target.value === "" ? undefined : parseInt(e.target.value, 10);
                        setPreferences((p) => ({
                          ...p,
                          goals: {
                            ...p.goals,
                            profile_views_month: v !== undefined && !Number.isNaN(v) ? v : undefined,
                          },
                        }));
                      }}
                      className="max-w-[120px]"
                    />
                  </div>
                </div>
              </div>
            )}
            <Button type="submit" disabled={savingPrefs} size="sm" className="bg-[var(--primary)] hover:bg-[var(--primary-hover)]">
              {savingPrefs ? "Enregistrement…" : "Enregistrer les préférences"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card id="securite" className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] scroll-mt-6">
        <CardContent className="pt-6">
          <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
            <Shield className="h-5 w-5 text-[var(--muted-foreground)]" />
            Sessions et sécurité
          </h2>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">Connexion et authentification.</p>
          <div className="mt-4 space-y-3">
            {lastLoginAt && (
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />
                <span className="text-[var(--muted-foreground)]">Dernière connexion :</span>
                <span className="font-medium">{new Date(lastLoginAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}</span>
              </div>
            )}
            {me?.createdAt && (
              <div className="flex items-center gap-2 text-sm">
                <User className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />
                <span className="text-[var(--muted-foreground)]">Membre depuis :</span>
                <span className="font-medium">{new Date(me.createdAt).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm">
              <Shield className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />
              <span className="text-[var(--muted-foreground)]">Authentification à deux facteurs :</span>
              <span className={`font-medium ${me?.has2fa ? "text-[var(--status-success)]" : "text-[var(--muted-foreground)]"}`}>
                {me?.has2fa ? "Activée" : "Désactivée"}
              </span>
            </div>
            <p className="text-xs text-[var(--muted-foreground)]">
              Pour changer votre mot de passe, utilisez « Mot de passe oublié » sur la{" "}
              <Link href="/login" className="text-[var(--primary)] hover:underline">page de connexion</Link>.
            </p>
          </div>
          <Button type="button" variant="secondary" onClick={() => signOut({ callbackUrl: "/login" })} className="mt-4">
            Se déconnecter
          </Button>
        </CardContent>
      </Card>

      <Card id="export" className="rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] scroll-mt-6">
        <CardContent className="pt-6">
          <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
            <Download className="h-5 w-5 text-[var(--muted-foreground)]" />
            Export des données (RGPD)
          </h2>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">Téléchargez une copie de toutes vos données personnelles.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={handleExport}
              disabled={exporting}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              {exporting ? "Export…" : "Télécharger JSON"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={() => window.open("/api/users/me/export-data?format=pdf", "_blank", "noopener")}
            >
              <FileText className="h-4 w-4" />
              Ouvrir pour impression PDF
            </Button>
          </div>
          <p className="mt-3 text-xs text-[var(--muted-foreground)]">
            JSON : données brutes (machine). PDF : page à imprimer ou enregistrer en PDF depuis le navigateur.
          </p>
        </CardContent>
      </Card>

      <Card id="suppression" className="rounded-2xl border border-destructive/50 shadow-[var(--shadow-sm)] scroll-mt-6">
        <CardContent className="pt-6">
          <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2 text-[var(--destructive)]">
            <AlertCircle className="h-5 w-5" />
            Suppression du compte
          </h2>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">
            Votre compte sera désactivé (réversible via le lien « Réactiver » sur la page de connexion). Tapez <strong>SUPPRIMER</strong> pour confirmer.
          </p>
          <Input
            type="text"
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            placeholder="SUPPRIMER"
            className="mt-3 max-w-xs font-mono"
            aria-label="Confirmer la suppression"
            aria-describedby="delete-hint"
          />
          <p id="delete-hint" className="mt-1 text-xs text-[var(--muted-foreground)]">Saisissez exactement : SUPPRIMER</p>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDeleteAccount}
            disabled={deleting || deleteConfirm !== "SUPPRIMER"}
            className="mt-3"
          >
            {deleting ? "Suppression…" : "Supprimer mon compte"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
