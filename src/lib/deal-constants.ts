import type { LucideIcon } from "lucide-react";
import { GraduationCap, Wrench, Heart, Tag } from "lucide-react";

/** Category options for deal forms (value + label). */
export const DEAL_CATEGORY_OPTIONS = [
  { value: "formation", label: "Formation" },
  { value: "outils", label: "Outils" },
  { value: "coaching", label: "Coaching" },
  { value: "autre", label: "Autre" },
] as const;

/** Audience options for deal forms. */
export const DEAL_AUDIENCE_OPTIONS = [
  { value: "both", label: "Candidats & recruteurs" },
  { value: "candidate", label: "Candidats" },
  { value: "recruiter", label: "Recruteurs" },
] as const;

/** Human-readable category labels. */
export const DEAL_CATEGORY_LABELS: Record<string, string> = {
  formation: "Formation",
  outils: "Outils",
  coaching: "Coaching",
  autre: "Autre",
};

/** Human-readable audience labels. */
export const DEAL_AUDIENCE_LABELS: Record<string, string> = {
  candidate: "Candidats",
  recruiter: "Recruteurs",
  both: "Tous / Candidats & recruteurs",
};

/** Icons per deal category. */
export const DEAL_CATEGORY_ICONS: Record<string, LucideIcon> = {
  formation: GraduationCap,
  outils: Wrench,
  coaching: Heart,
  autre: Tag,
};
