"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { LayoutTemplate, Plus, FileText, Trash2, Copy, ChevronRight, Pencil, HelpCircle, Download, Search as SearchIcon, Type } from "lucide-react";
import { toast } from "sonner";

type CvTemplate = {
  id: string;
  name: string;
  slug: string;
  category: string;
  tier: string;
  layout: string;
  thumbnailUrl?: string | null;
};

type CvDocument = {
  id: string;
  name: string;
  templateId: string;
  template: CvTemplate;
  updatedAt: string;
  createdAt: string;
};

const MAX_CVS_FREE = 5;

export default function MesCvsPage() {
  const [list, setList] = useState<CvDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [cvToDelete, setCvToDelete] = useState<CvDocument | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [cvToRename, setCvToRename] = useState<CvDocument | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [pdfDownloadId, setPdfDownloadId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"date-desc" | "date-asc" | "name-asc" | "name-desc">("date-desc");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetch("/api/candidates/cvs")
      .then((r) => {
        if (!r.ok) throw new Error("Erreur chargement");
        return r.json();
      })
      .then(setList)
      .catch(() => setError("Impossible de charger la liste."))
      .finally(() => setLoading(false));
  }, []);

  function handleCreate(templateId: string) {
    setCreating(true);
    fetch("/api/candidates/cvs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ templateId }),
    })
      .then((r) => {
        if (!r.ok) return r.json().then((d) => { throw new Error(d.error || "Erreur"); });
        return r.json();
      })
      .then((cv: CvDocument) => {
        toast.success("CV créé à partir de votre profil.");
        window.location.href = `/dashboard/cvs/${cv.id}`;
      })
      .catch((e) => {
        toast.error(e.message || "Erreur lors de la création.");
        setCreating(false);
      });
  }

  function handleDuplicate(cv: CvDocument) {
    if (list.length >= MAX_CVS_FREE) {
      toast.error(`Limite de ${MAX_CVS_FREE} CV atteinte. Supprimez un CV pour pouvoir dupliquer.`);
      return;
    }
    fetch("/api/candidates/cvs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ templateId: cv.templateId, sourceCvId: cv.id, name: `${cv.name} (copie)` }),
    })
      .then((r) => {
        if (!r.ok) return r.json().then((d) => { throw new Error(d.error || "Erreur"); });
        return r.json();
      })
      .then((newCv: CvDocument) => {
        toast.success("CV dupliqué.");
        setList((prev) => [newCv, ...prev]);
      })
      .catch((e) => toast.error(e.message || "Erreur"));
  }

  function handleDelete(cv: CvDocument) {
    setCvToDelete(cv);
  }

  function confirmDelete() {
    if (!cvToDelete) return;
    setDeleting(true);
    fetch(`/api/candidates/cvs/${cvToDelete.id}`, { method: "DELETE" })
      .then((r) => {
        if (!r.ok) throw new Error("Erreur");
        return r.json();
      })
      .then(() => {
        setList((prev) => prev.filter((c) => c.id !== cvToDelete.id));
        toast.success("CV supprimé.");
        setCvToDelete(null);
      })
      .catch(() => {
        toast.error("Erreur lors de la suppression.");
      })
      .finally(() => setDeleting(false));
  }

  function openRename(cv: CvDocument) {
    setCvToRename(cv);
    setRenameValue(cv.name);
  }

  function confirmRename() {
    if (!cvToRename || !renameValue.trim()) return;
    setRenaming(true);
    fetch(`/api/candidates/cvs/${cvToRename.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: renameValue.trim() }),
    })
      .then((r) => {
        if (!r.ok) return r.json().then((d) => { throw new Error((d as { error?: string }).error || "Erreur"); });
        return r.json();
      })
      .then((updated: CvDocument) => {
        setList((prev) => prev.map((c) => (c.id === cvToRename.id ? { ...c, name: updated.name } : c)));
        toast.success("CV renommé.");
        setCvToRename(null);
      })
      .catch((e) => toast.error(e.message || "Erreur lors du renommage."))
      .finally(() => setRenaming(false));
  }

  function handleDownloadPdf(cv: CvDocument) {
    setPdfDownloadId(cv.id);
    fetch(`/api/candidates/cvs/${cv.id}/pdf`, { credentials: "include" })
      .then((r) => {
        if (!r.ok) throw new Error("Erreur");
        return r.blob();
      })
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `CV_${(cv.name || "CV").replace(/[^\w\s-]/g, "").replace(/\s+/g, "_")}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Téléchargement démarré.");
      })
      .catch(() => toast.error("Impossible de générer le PDF."))
      .finally(() => setPdfDownloadId(null));
  }

  const filteredAndSortedList = useMemo(() => {
    let result = list;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.template?.name && c.template.name.toLowerCase().includes(q))
      );
    }
    result = [...result].sort((a, b) => {
      if (sortBy === "date-desc") return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      if (sortBy === "date-asc") return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      if (sortBy === "name-asc") return (a.name || "").localeCompare(b.name || "");
      if (sortBy === "name-desc") return (b.name || "").localeCompare(a.name || "");
      return 0;
    });
    return result;
  }, [list, searchQuery, sortBy]);

  if (loading) {
    return (
      <div className="flex min-h-0 flex-1 flex-col animate-fade-in bg-gradient-to-b from-[var(--content-bg)] via-[var(--card)]/20 to-[var(--content-bg)] p-4 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="h-12 w-12 shrink-0 animate-pulse rounded-xl bg-[var(--muted)]" />
          <div className="space-y-2">
            <div className="h-6 w-52 animate-pulse rounded-lg bg-[var(--muted)]" style={{ animationDelay: "0.05s" }} />
            <div className="h-4 w-72 max-w-full animate-pulse rounded bg-[var(--muted)]/70" style={{ animationDelay: "0.1s" }} />
          </div>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex overflow-hidden rounded-2xl border border-[var(--border)]/40 bg-[var(--card)]/60" style={{ animationDelay: `${i * 0.08}s` }}>
              <div className="w-1 shrink-0 rounded-l-2xl bg-[var(--muted)]" />
              <div className="flex-1 p-5">
                <div className="h-5 w-3/4 max-w-[200px] animate-pulse rounded bg-[var(--muted)]" />
                <div className="mt-2 h-4 w-1/2 max-w-[140px] animate-pulse rounded bg-[var(--muted)]/70" />
                <div className="mt-2 h-3 w-1/3 max-w-[100px] animate-pulse rounded bg-[var(--muted)]/50" />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-[var(--muted-foreground)]" role="status" aria-live="polite">Chargement de vos CV…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col animate-fade-in bg-gradient-to-b from-[var(--content-bg)] via-[var(--card)]/20 to-[var(--content-bg)] p-4 sm:p-6">
      <BackLink href="/dashboard" label="Retour au tableau de bord" className="mb-4" />
      <PageHeader
        title="Mes CV"
        description={
          <span className="text-[var(--muted-foreground)]">
            Créez, dupliquez et gérez vos CV à partir de modèles. Jusqu&apos;à {MAX_CVS_FREE} CV avec le compte gratuit.
            {list.length > 0 && (
              <span className="ml-1.5 inline-flex items-center gap-1 rounded-full bg-[var(--muted)]/80 px-2 py-0.5 text-xs font-semibold text-[var(--foreground)]">
                {list.length} / {MAX_CVS_FREE}
              </span>
            )}
          </span>
        }
        actions={
          <CreateCvButton
            onSelectTemplate={handleCreate}
            creating={creating}
            disabled={list.length >= MAX_CVS_FREE}
            atLimitMessage={`Vous avez atteint la limite de ${MAX_CVS_FREE} CV. Supprimez un CV pour en créer un nouveau.`}
          />
        }
      />

      {list.length > 0 && (
        <div className="mb-6 card-exsit rounded-xl border-[var(--primary)]/20 bg-[var(--primary)]/5 p-4">
          <div className="flex gap-3">
            <HelpCircle className="h-5 w-5 shrink-0 text-[var(--primary)]" aria-hidden />
            <div className="min-w-0 text-sm text-[var(--muted-foreground)]">
              <p className="font-medium text-[var(--foreground)]">En bref</p>
              <ul className="mt-1 list-inside list-disc space-y-0.5">
                <li><strong>Créer</strong> : choisissez un modèle, votre profil pré-remplit le CV.</li>
                <li><strong>Modifier</strong> : ouvrez un CV puis cliquez sur « Éditer » ou appuyez sur <kbd className="rounded border border-[var(--border)] bg-[var(--muted)]/60 px-1 font-mono text-[10px]">E</kbd>.</li>
                <li><strong>Exporter</strong> : téléchargez en PDF ou imprimez depuis la page du CV. Dupliquez un CV pour une autre version.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {list.length > 0 && (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" aria-hidden />
            <input
              type="search"
              placeholder="Rechercher par nom ou modèle…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] py-2 pl-9 pr-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
              aria-label="Rechercher dans mes CV"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--muted-foreground)]">Trier :</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-sm text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
              aria-label="Ordre d’affichage"
            >
              <option value="date-desc">Plus récent</option>
              <option value="date-asc">Plus ancien</option>
              <option value="name-asc">Nom A → Z</option>
              <option value="name-desc">Nom Z → A</option>
            </select>
          </div>
        </div>
      )}

      {error && (
        <Card className="card-exsit overflow-hidden">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--destructive)]/10 text-[var(--destructive)]" aria-hidden>
              <FileText className="h-7 w-7" strokeWidth={1.5} />
            </div>
            <p className="font-medium text-[var(--foreground)]">{error}</p>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Vérifiez votre connexion et réessayez.</p>
            <Button variant="outline" size="sm" className="mt-4 rounded-full" onClick={() => { setError(null); setLoading(true); window.location.reload(); }} aria-label="Réessayer de charger la liste">
              Réessayer
            </Button>
          </CardContent>
        </Card>
      )}

      {!error && list.length === 0 && (
        <Card className="card-exsit overflow-hidden">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--primary)]/25 to-[var(--primary)]/5 shadow-inner">
              <FileText className="h-10 w-10 text-[var(--primary)]" strokeWidth={1.5} aria-hidden />
            </div>
            <h2 className="text-xl font-semibold text-[var(--foreground)]">Aucun CV pour l&apos;instant</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--muted-foreground)]">
              Créez votre premier CV en un clic : choisissez un modèle, votre profil sera pré-rempli. Ensuite modifiez le résumé, exportez en PDF ou dupliquez pour d&apos;autres versions.
            </p>
            <div className="mt-8 rounded-xl border border-[var(--primary)]/20 bg-[var(--primary)]/5 p-4 text-left">
              <p className="text-xs font-medium text-[var(--foreground)]">En bref</p>
              <ul className="mt-1.5 list-inside list-disc space-y-0.5 text-xs text-[var(--muted-foreground)]">
                <li>Créer → choisir un modèle</li>
                <li>Modifier → éditer le contenu (onglets Expériences, Formation, etc.)</li>
                <li>Exporter → télécharger en PDF depuis la page du CV</li>
              </ul>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <CreateCvButton onSelectTemplate={handleCreate} creating={creating} className="mt-0" disabled={list.length >= MAX_CVS_FREE} atLimitMessage={`Vous avez atteint la limite de ${MAX_CVS_FREE} CV.`} />
              <Link
                href="/dashboard/cv"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border)]/60 bg-[var(--card)]/80 px-4 py-2.5 text-sm text-[var(--muted-foreground)] transition-colors hover:border-[var(--primary)]/30 hover:text-[var(--foreground)]"
                aria-label="Voir Mon CV généré depuis votre profil"
              >
                <FileText className="h-4 w-4 text-[var(--primary)]" />
                Voir Mon CV généré
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {!error && list.length > 0 && (
        <ul className="space-y-4">
          {filteredAndSortedList.length === 0 ? (
            <li className="card-exsit rounded-2xl p-6 text-center">
              <p className="text-[var(--muted-foreground)]">Aucun CV ne correspond à votre recherche.</p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-2 text-sm font-medium text-[var(--primary)] hover:underline"
              >
                Effacer la recherche
              </button>
            </li>
          ) : (
            filteredAndSortedList.map((cv) => (
            <li key={cv.id} className="transition-transform duration-200 hover:-translate-y-0.5">
              <Card className="group card-exsit overflow-hidden transition-all duration-200 hover:border-[var(--primary)]/30 hover:shadow-[var(--exsit-card-shadow-hover)]">
                <div className="flex">
                  <div className="w-1 shrink-0 rounded-l-2xl bg-[var(--primary)]/60 transition-colors duration-200 group-hover:bg-[var(--primary)]" aria-hidden />
                  <CardContent className="flex-1 p-4 sm:p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-[var(--foreground)] truncate">{cv.name}</h3>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--muted-foreground)]">
                          <span>Modèle {cv.template.name}</span>
                          <span className="rounded-md border border-[var(--border)]/80 bg-[var(--muted)]/40 px-1.5 py-0.5 text-xs">
                            {cv.template.layout === "two_columns" ? "2 colonnes" : "1 colonne"}
                          </span>
                          {cv.template.tier === "premium" && (
                            <span className="rounded-md bg-[var(--primary)]/15 px-1.5 py-0.5 text-xs font-medium text-[var(--primary)]">Premium</span>
                          )}
                        </p>
                        <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                          Modifié le {new Date(cv.updatedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button variant="default" size="sm" asChild className="gap-1.5 rounded-full shadow-sm transition-transform active:scale-[0.98]">
                          <Link href={`/dashboard/cvs/${cv.id}`}>
                            Voir <ChevronRight className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild className="gap-1.5 rounded-full">
                          <Link href={`/dashboard/cvs/${cv.id}/edit`}>
                            <Pencil className="h-4 w-4" />
                            Éditer
                          </Link>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 rounded-full"
                          onClick={() => handleDownloadPdf(cv)}
                          disabled={pdfDownloadId === cv.id}
                          aria-label="Télécharger en PDF"
                        >
                          {pdfDownloadId === cv.id ? (
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                          PDF
                        </Button>
                        <div className="flex items-center rounded-lg border border-[var(--border)]/60 bg-[var(--muted)]/30 p-0.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0 rounded-md transition-colors"
                            onClick={() => openRename(cv)}
                            title="Renommer ce CV"
                            aria-label="Renommer ce CV"
                          >
                            <Type className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0 rounded-md transition-colors"
                            onClick={() => handleDuplicate(cv)}
                            title="Dupliquer ce CV"
                            aria-label="Dupliquer ce CV"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0 rounded-md text-[var(--muted-foreground)] transition-colors hover:text-[var(--destructive)] hover:bg-[var(--destructive)]/10"
                            onClick={() => handleDelete(cv)}
                            title="Supprimer ce CV"
                            aria-label="Supprimer ce CV"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </div>
              </Card>
            </li>
          )))}
        </ul>
      )}

      {list.length > 0 && (
        <div className="mt-8 text-center">
          <Link
            href="/dashboard/cv"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border)]/60 bg-[var(--card)]/60 px-4 py-2 text-sm text-[var(--muted-foreground)] shadow-sm transition-colors hover:border-[var(--primary)]/30 hover:text-[var(--foreground)] hover:bg-[var(--card)]/80 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:ring-offset-2"
            aria-label="Voir Mon CV généré (aperçu depuis votre profil)"
          >
            <FileText className="h-4 w-4 text-[var(--primary)]" />
            Voir Mon CV généré (aperçu depuis votre profil)
          </Link>
          <p className="mt-2 text-xs text-[var(--muted-foreground)]">
            Astuce : ouvrez un CV puis appuyez sur <kbd className="rounded border border-[var(--border)] bg-[var(--muted)]/60 px-1.5 py-0.5 font-mono text-[10px]">E</kbd> pour l’éditer rapidement.
          </p>
        </div>
      )}

      <Dialog
        open={cvToDelete !== null}
        onOpenChange={(open) => !open && setCvToDelete(null)}
        title="Supprimer ce CV ?"
        description="Cette action est irréversible. Vous pourrez créer un nouveau CV à la place si besoin."
      >
        {cvToDelete && (
          <>
            <p className="text-sm text-[var(--muted-foreground)]">
              Supprimer le CV « <span className="font-medium text-[var(--foreground)]">{cvToDelete.name}</span> » ? Cette action est irréversible.
            </p>
            <p className="mt-2 text-xs text-[var(--muted-foreground)]">
              Vous pourrez créer un nouveau CV ou dupliquer un autre à tout moment.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button variant="outline" size="default" className="rounded-full" onClick={() => setCvToDelete(null)} disabled={deleting}>
                Annuler
              </Button>
              <Button variant="destructive" size="default" className="rounded-full" onClick={confirmDelete} disabled={deleting} aria-busy={deleting}>
                {deleting ? "Suppression…" : "Supprimer"}
              </Button>
            </div>
          </>
        )}
      </Dialog>

      <Dialog
        open={cvToRename !== null}
        onOpenChange={(open) => !open && setCvToRename(null)}
        title="Renommer le CV"
        description="Choisissez un nom pour identifier ce CV."
      >
        {cvToRename && (
          <>
            <label htmlFor="rename-cv-input" className="sr-only">Nom du CV</label>
            <input
              id="rename-cv-input"
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              placeholder="ex. CV Développeur Full Stack"
              maxLength={200}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
              onKeyDown={(e) => e.key === "Enter" && confirmRename()}
            />
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">{renameValue.length}/200</p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button variant="outline" size="default" className="rounded-full" onClick={() => setCvToRename(null)} disabled={renaming}>
                Annuler
              </Button>
              <Button size="default" className="rounded-full" onClick={confirmRename} disabled={renaming || !renameValue.trim()} aria-busy={renaming}>
                {renaming ? "Enregistrement…" : "Enregistrer"}
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </div>
  );
}

function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    professional: "Pro",
    creative: "Créatif",
    minimalist: "Minimaliste",
    technical: "Tech",
    executive: "Cadre",
    academic: "Académique",
    contemporary: "Contemporain",
  };
  return labels[category] ?? category;
}

function getTemplatePreviewClass(slug: string): string {
  // Palettes from docs/features/gen/color
  switch (slug) {
    case "classique-elegant":
      return "bg-white dark:bg-[#1a1a2e]";
    case "moderne-bicolonne":
      return "bg-[#ebf8ff] dark:bg-[#2d3748]";
    case "minimaliste-light":
      return "bg-[#fafafa] dark:bg-[#222]";
    case "tech-stack":
      return "bg-[#d8f3dc] dark:bg-[#2d6a4f]";
    case "creative-sidebar":
      return "bg-[#f5f0e8] dark:bg-[#2c2c2c]";
    default:
      return "bg-[var(--muted)]/60";
  }
}

function TemplatePreview({ slug }: { slug: string }) {
  if (slug === "classique-elegant") {
    return (
      <div className="flex h-full flex-col p-2">
        <div className="h-1.5 w-8 rounded-full bg-[#1a1a2e]" />
        <div className="mt-2 h-2 w-3/4 max-w-[140px] rounded bg-[#1a1a2e]/20" />
        <div className="mt-1 h-1.5 w-1/2 max-w-[90px] rounded bg-[#e0dbd0]" />
        <div className="mt-2 flex gap-1">
          <div className="h-1 w-12 rounded bg-[#e0e0e0]" />
          <div className="h-1 w-16 rounded bg-[#e0e0e0]" />
        </div>
      </div>
    );
  }
  if (slug === "moderne-bicolonne") {
    return (
      <div className="flex h-full">
        <div className="w-1/3 bg-[#2d3748] p-1.5">
          <div className="h-2 w-2 rounded-full bg-[#4a90d9]" />
          <div className="mt-1 h-1 w-full rounded bg-white/20" />
          <div className="mt-2 h-1 w-2/3 rounded bg-white/15" />
        </div>
        <div className="flex flex-1 flex-col bg-[#fff] p-2">
          <div className="h-2 w-full max-w-[100px] rounded bg-[#2d3748]" />
          <div className="mt-1 h-1 w-full rounded bg-[#4a90d9]/40" />
          <div className="mt-1 h-1 w-4/5 rounded bg-[#e0e0e0]" />
        </div>
      </div>
    );
  }
  if (slug === "minimaliste-light") {
    return (
      <div className="flex h-full flex-col justify-center p-3">
        <div className="h-px w-full bg-[#ddd]" />
        <div className="mt-3 h-2 w-2/5 max-w-[80px] rounded-sm bg-[#111]" />
        <div className="mt-2 h-px w-4/5 max-w-[120px] bg-[#ddd]" />
        <div className="mt-2 h-1.5 w-1/3 max-w-[60px] rounded-sm bg-[#999]" />
      </div>
    );
  }
  if (slug === "tech-stack") {
    return (
      <div className="flex h-full flex-col justify-center p-2">
        <div className="h-2 w-1/2 max-w-[70px] rounded bg-[#2d6a4f]" />
        <div className="mt-2 flex flex-wrap gap-1">
          {["React", "TS", "Node"].map((label, i) => (
            <span key={i} className="rounded-full bg-[#52b788]/30 px-1.5 py-0.5 text-[10px] font-medium text-[#1b4332]">
              {label}
            </span>
          ))}
        </div>
        <div className="mt-1.5 h-1 w-full rounded bg-[#d8f3dc]" />
      </div>
    );
  }
  if (slug === "creative-sidebar") {
    return (
      <div className="flex h-full">
        <div className="w-1/4 bg-[#c9a84c]/20" />
        <div className="flex flex-1 flex-col p-2">
          <div className="h-2 w-3/4 max-w-[100px] rounded bg-[#2c2c2c]" />
          <div className="mt-2 h-1 w-full rounded bg-[#c9a84c]/50" />
          <div className="mt-1 h-1 w-1/2 rounded bg-[#e0dbd0]" />
        </div>
      </div>
    );
  }
  return (
    <div className="flex h-full items-center justify-center p-2">
      <div className="h-3 w-2/3 max-w-[100px] rounded bg-[var(--border)]" />
    </div>
  );
}

function CreateCvButton({
  onSelectTemplate,
  creating,
  className = "",
  disabled = false,
  atLimitMessage,
}: {
  onSelectTemplate: (templateId: string) => void;
  creating: boolean;
  className?: string;
  disabled?: boolean;
  atLimitMessage?: string;
}) {
  const [open, setOpen] = useState(false);
  const [templates, setTemplates] = useState<CvTemplate[]>([]);
  const [loadingTpl, setLoadingTpl] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch("/api/candidates/cv-templates")
      .then((r) => (r.ok ? r.json() : Promise.resolve([])))
      .then((data) => setTemplates(Array.isArray(data) ? data : []))
      .catch(() => setTemplates([]))
      .finally(() => setLoadingTpl(false));
  }, [open]);

  const handleOpen = () => {
    setOpen(true);
    setLoadingTpl(true);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className={className}>
      <Button
        type="button"
        onClick={handleOpen}
        disabled={creating || disabled}
        className="gap-2 rounded-full shadow-md transition-all hover:shadow-lg active:scale-[0.98] disabled:opacity-70"
        size="lg"
        aria-busy={creating}
        title={disabled ? atLimitMessage : undefined}
      >
        {creating ? (
          <>
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
            Création…
          </>
        ) : (
          <>
            <Plus className="h-5 w-5" />
            Créer un nouveau CV
          </>
        )}
      </Button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div
            className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--border)]/80 bg-[var(--card)] shadow-2xl animate-in zoom-in-95 fade-in duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 border-b border-[var(--border)]/60 bg-[var(--muted)]/30 px-5 py-4">
              <h2 id="modal-title" className="text-lg font-semibold text-[var(--foreground)]">Choisir un modèle</h2>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">Votre profil sera pré-rempli. Vous pourrez modifier le résumé et le contenu après la création.</p>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {loadingTpl ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <div className="h-9 w-9 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
                  <p className="text-sm text-[var(--muted-foreground)]">Chargement des modèles…</p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {(Array.isArray(templates) ? templates : []).map((t) => (
                    <li key={t.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTemplate(t.id);
                          setOpen(false);
                        }}
                        disabled={creating}
                        className="group/card flex w-full flex-col overflow-hidden rounded-xl border-2 border-[var(--border)] bg-[var(--card)] text-left shadow-sm transition-all duration-200 hover:border-[var(--primary)]/50 hover:shadow-lg hover:ring-2 hover:ring-[var(--primary)]/10 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:ring-offset-2 disabled:opacity-50 active:scale-[0.99]"
                      >
                        <div className={`relative h-28 shrink-0 ${getTemplatePreviewClass(t.slug)}`}>
                          <TemplatePreview slug={t.slug} />
                          <div className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] opacity-0 transition-opacity group-hover/card:opacity-100">
                            <ChevronRight className="h-4 w-4" />
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/50 bg-[var(--background)]/50 p-3">
                          <div>
                            <span className="font-semibold text-[var(--foreground)]">{t.name}</span>
                            <span className="ml-2 text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
                              {getCategoryLabel(t.category)}
                            </span>
                            <span className="ml-2 text-xs text-[var(--muted-foreground)]">
                              · {t.layout === "two_columns" ? "2 colonnes" : "1 colonne"}
                              {t.tier === "premium" ? " · Premium" : ""}
                            </span>
                          </div>
                          <span className="rounded-full bg-[var(--primary)]/10 px-2.5 py-1 text-xs font-medium text-[var(--primary)]">
                            Utiliser ce modèle
                          </span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="shrink-0 border-t border-[var(--border)]/60 bg-[var(--muted)]/20 p-4">
              <Button type="button" variant="outline" className="w-full rounded-full border-[var(--border)]" onClick={() => setOpen(false)}>
                Annuler
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
