/**
 * AI-powered job search: parse natural language query into structured filters (Ollama).
 * Used by candidates to search job offers with phrases like "emplois marketing débutant à Paris".
 */

import { isOllamaEnabled, ollamaGenerate } from "./ollama";

export type JobSearchExtractedFilters = {
  title?: string | null;
  location?: string | null;
  employmentType?: string | null; // full_time | part_time | contract | internship
  seniority?: string | null;     // internship | entry | associate | mid_senior | director | executive
  workMode?: string | null;       // remote | hybrid | onsite | flexible
  skillsKeywords?: string | null; // comma-separated or single phrase
};

const EMPLOYMENT_VALUES = ["full_time", "part_time", "contract", "internship"] as const;
const SENIORITY_VALUES = ["internship", "entry", "associate", "mid_senior", "director", "executive"] as const;
const WORK_MODE_VALUES = ["remote", "hybrid", "onsite", "flexible"] as const;

function normalizeEmploymentType(s: string | null | undefined): string | null {
  if (!s || typeof s !== "string") return null;
  const lower = s.trim().toLowerCase();
  const map: Record<string, string> = {
    "cdi": "full_time", "temps plein": "full_time", "full time": "full_time",
    "temps partiel": "part_time", "part time": "part_time", "part_time": "part_time",
    "cdd": "contract", "mission": "contract", "contract": "contract",
    "stage": "internship", "internship": "internship",
  };
  return map[lower] ?? (EMPLOYMENT_VALUES.includes(lower as typeof EMPLOYMENT_VALUES[number]) ? lower : null);
}

function normalizeSeniority(s: string | null | undefined): string | null {
  if (!s || typeof s !== "string") return null;
  const lower = s.trim().toLowerCase();
  const map: Record<string, string> = {
    "junior": "entry", "débutant": "entry", "entry": "entry",
    "associé": "associate", "associate": "associate",
    "confirmé": "mid_senior", "senior": "mid_senior", "mid_senior": "mid_senior", "mid": "mid_senior",
    "directeur": "director", "director": "director",
    "direction": "executive", "executive": "executive", "c-level": "executive",
    "stage": "internship", "internship": "internship",
  };
  return map[lower] ?? (SENIORITY_VALUES.includes(lower as typeof SENIORITY_VALUES[number]) ? lower : null);
}

function normalizeWorkMode(s: string | null | undefined): string | null {
  if (!s || typeof s !== "string") return null;
  const lower = s.trim().toLowerCase();
  const map: Record<string, string> = {
    "télétravail": "remote", "remote": "remote", "full remote": "remote", "distanciel": "remote",
    "hybride": "hybrid", "hybrid": "hybrid",
    "sur site": "onsite", "présentiel": "onsite", "onsite": "onsite", "on-site": "onsite",
    "flexible": "flexible",
  };
  return map[lower] ?? (WORK_MODE_VALUES.includes(lower as typeof WORK_MODE_VALUES[number]) ? lower : null);
}

/**
 * Extract job search filters from a natural language query using Ollama.
 * Returns null if Ollama is disabled or parsing fails; caller can fall back to using query as title search.
 */
export async function parseJobSearchIntent(query: string): Promise<JobSearchExtractedFilters | null> {
  const q = query?.trim();
  if (!q) return null;

  if (!isOllamaEnabled()) {
    return fallbackExtractQuery(q);
  }

  try {
    const out = await ollamaGenerate({
      system: `Tu extrais des critères de recherche d'emploi depuis un message. Réponds UNIQUEMENT avec un JSON valide, sans texte avant ou après:
{
  "title": string ou null (intitulé du poste ou mots-clés, ex: "Coordinateur marketing", "développeur React"),
  "location": string ou null (ville, région ou "remote", ex: "Paris", "Lyon", "France"),
  "employmentType": string ou null (un parmi: full_time, part_time, contract, internship),
  "seniority": string ou null (un parmi: internship, entry, associate, mid_senior, director, executive),
  "workMode": string ou null (un parmi: remote, hybrid, onsite, flexible),
  "skillsKeywords": string ou null (compétences clés, séparées par des virgules si plusieurs)
}
Si une info n'est pas mentionnée, mets null. Pour employmentType: CDI = full_time, temps partiel = part_time, CDD/mission = contract, stage = internship.
Pour seniority: débutant/junior = entry, confirmé/senior = mid_senior, directeur = director, direction = executive.`,
      prompt: `Message: ${q.slice(0, 600)}`,
      format: "json",
      temperature: 0.1,
    });

    const raw = out.replace(/^[\s\S]*?(\{[\s\S]*\})[\s\S]*$/m, "$1").trim();
    const parsed = JSON.parse(raw) as Record<string, unknown>;

    const title = typeof parsed.title === "string" && parsed.title.trim() ? parsed.title.trim() : null;
    const location = typeof parsed.location === "string" && parsed.location.trim() ? parsed.location.trim() : null;
    const employmentType = normalizeEmploymentType(typeof parsed.employmentType === "string" ? parsed.employmentType : null);
    const seniority = normalizeSeniority(typeof parsed.seniority === "string" ? parsed.seniority : null);
    const workMode = normalizeWorkMode(typeof parsed.workMode === "string" ? parsed.workMode : null);
    const skillsKeywords = typeof parsed.skillsKeywords === "string" && parsed.skillsKeywords.trim()
      ? parsed.skillsKeywords.trim()
      : null;

    return {
      title: title ?? null,
      location: location ?? null,
      employmentType,
      seniority,
      workMode,
      skillsKeywords,
    };
  } catch {
    return fallbackExtractQuery(q);
  }
}

/**
 * Fallback when Ollama is disabled or errors: use full query as title/keywords search.
 */
function fallbackExtractQuery(query: string): JobSearchExtractedFilters {
  const q = query.trim();
  if (!q) return {};
  return {
    title: q,
    location: null,
    employmentType: null,
    seniority: null,
    workMode: null,
    skillsKeywords: null,
  };
}
