/**
 * AI-powered CV parsing via Ollama (Llama 3.1 or similar).
 * Extracts structured data from CV text; falls back to null if Ollama is unavailable or errors.
 */

import { isOllamaEnabled, ollamaGenerate } from "./ollama";

const CV_TEXT_MAX_CHARS = 12000;

export type ParsedExperience = {
  companyName: string;
  position: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  isCurrent?: boolean;
  description?: string;
};

export type ParsedEducation = {
  institutionName: string;
  degree?: string;
  fieldOfStudy?: string;
  startDate?: string;
  endDate?: string;
  isCurrent?: boolean;
};

export type ParsedCertification = {
  name: string;
  issuingOrganization?: string;
  date?: string;
};

export type ParsedProject = {
  name: string;
  description?: string;
  technologies?: string[];
  url?: string;
};

export type ParsedLanguage = {
  name: string;
  proficiency?: string;
};

export type ParsedCv = {
  personalInfo?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    location?: string;
    linkedinUrl?: string;
    githubUrl?: string;
  };
  currentTitle?: string;
  professionalSummary?: string;
  skills: string[];
  experience: ParsedExperience[];
  education: ParsedEducation[];
  certifications: ParsedCertification[];
  projects: ParsedProject[];
  languages: ParsedLanguage[];
  confidence: number; // 0-100
};

const SYSTEM_PROMPT = `Tu es un assistant qui extrait des données structurées d'un CV (texte brut).
Réponds UNIQUEMENT avec un objet JSON valide, sans markdown ni texte autour.
Utilise exactement les clés suivantes (utilise des tableaux vides [] si rien trouvé):
- personalInfo: { firstName?, lastName?, email?, phone?, location?, linkedinUrl?, githubUrl? }
- currentTitle?: string
- professionalSummary?: string (résumé professionnel en 1-3 phrases)
- skills: string[] (liste de compétences techniques et soft skills, sans doublons)
- experience: [{ companyName, position, location?, startDate?, endDate?, isCurrent?, description? }]
- education: [{ institutionName, degree?, fieldOfStudy?, startDate?, endDate?, isCurrent? }]
- certifications: [{ name, issuingOrganization?, date? }]
- projects: [{ name, description?, technologies?, url? }]
- languages: [{ name, proficiency? }]
- confidence: number (0-100, estimation de la fiabilité de l'extraction)
Dates au format YYYY-MM ou YYYY quand possible. Pas de champs null, omet les clés vides.`;

function normalizeText(s: string | undefined): string {
  if (s == null || typeof s !== "string") return "";
  return s.replace(/\s+/g, " ").trim().slice(0, 5000);
}

function normalizeSkills(arr: unknown): string[] {
  if (!Array.isArray(arr)) return [];
  const out = new Set<string>();
  for (const x of arr) {
    const s = typeof x === "string" ? x.trim() : String(x).trim();
    if (s.length >= 1 && s.length <= 120) out.add(s);
  }
  return Array.from(out).slice(0, 50);
}

function normalizeExperience(arr: unknown): ParsedExperience[] {
  if (!Array.isArray(arr)) return [];
  const out: ParsedExperience[] = [];
  for (const x of arr) {
    if (x == null || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    const companyName = String(o.companyName ?? o.company ?? "").trim();
    const position = String(o.position ?? o.title ?? "").trim();
    if (!companyName && !position) continue;
    out.push({
      companyName: companyName || "—",
      position: position || "—",
      location: o.location != null ? String(o.location).trim() : undefined,
      startDate: o.startDate != null ? String(o.startDate).trim() : undefined,
      endDate: o.endDate != null ? String(o.endDate).trim() : undefined,
      isCurrent: o.isCurrent === true,
      description: o.description != null ? normalizeText(String(o.description)) : undefined,
    });
  }
  return out.slice(0, 20);
}

function normalizeEducation(arr: unknown): ParsedEducation[] {
  if (!Array.isArray(arr)) return [];
  const out: ParsedEducation[] = [];
  for (const x of arr) {
    if (x == null || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    const institutionName = String(o.institutionName ?? o.institution ?? o.school ?? "").trim();
    if (!institutionName) continue;
    out.push({
      institutionName,
      degree: o.degree != null ? String(o.degree).trim() : undefined,
      fieldOfStudy: o.fieldOfStudy != null ? String(o.fieldOfStudy).trim() : undefined,
      startDate: o.startDate != null ? String(o.startDate).trim() : undefined,
      endDate: o.endDate != null ? String(o.endDate).trim() : undefined,
      isCurrent: o.isCurrent === true,
    });
  }
  return out.slice(0, 15);
}

function normalizeCertifications(arr: unknown): ParsedCertification[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((x) => x != null && typeof x === "object" && String((x as Record<string, unknown>).name ?? "").trim())
    .map((x) => {
      const o = x as Record<string, unknown>;
      return {
        name: String(o.name).trim(),
        issuingOrganization: o.issuingOrganization != null ? String(o.issuingOrganization).trim() : undefined,
        date: o.date != null ? String(o.date).trim() : undefined,
      };
    })
    .slice(0, 15);
}

function normalizeProjects(arr: unknown): ParsedProject[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((x) => x != null && typeof x === "object" && String((x as Record<string, unknown>).name ?? "").trim())
    .map((x) => {
      const o = x as Record<string, unknown>;
      return {
        name: String(o.name).trim(),
        description: o.description != null ? normalizeText(String(o.description)) : undefined,
        technologies: Array.isArray(o.technologies) ? o.technologies.map(String).filter(Boolean) : undefined,
        url: o.url != null ? String(o.url).trim() : undefined,
      };
    })
    .slice(0, 15);
}

function normalizeLanguages(arr: unknown): ParsedLanguage[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((x) => x != null && typeof x === "object" && String((x as Record<string, unknown>).name ?? "").trim())
    .map((x) => {
      const o = x as Record<string, unknown>;
      return {
        name: String(o.name).trim(),
        proficiency: o.proficiency != null ? String(o.proficiency).trim() : undefined,
      };
    })
    .slice(0, 10);
}

function parseJsonResponse(raw: string): ParsedCv | null {
  const trimmed = raw.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
    const personalInfo = parsed.personalInfo as Record<string, unknown> | undefined;
    const confidence = typeof parsed.confidence === "number" ? Math.max(0, Math.min(100, parsed.confidence)) : 70;

    return {
      personalInfo: personalInfo
        ? {
            firstName: personalInfo.firstName != null ? String(personalInfo.firstName).trim() : undefined,
            lastName: personalInfo.lastName != null ? String(personalInfo.lastName).trim() : undefined,
            email: personalInfo.email != null ? String(personalInfo.email).trim() : undefined,
            phone: personalInfo.phone != null ? String(personalInfo.phone).trim() : undefined,
            location: personalInfo.location != null ? String(personalInfo.location).trim() : undefined,
            linkedinUrl: personalInfo.linkedinUrl != null ? String(personalInfo.linkedinUrl).trim() : undefined,
            githubUrl: personalInfo.githubUrl != null ? String(personalInfo.githubUrl).trim() : undefined,
          }
        : undefined,
      currentTitle: parsed.currentTitle != null ? normalizeText(String(parsed.currentTitle)) : undefined,
      professionalSummary:
        parsed.professionalSummary != null ? normalizeText(String(parsed.professionalSummary)) : undefined,
      skills: normalizeSkills(parsed.skills),
      experience: normalizeExperience(parsed.experience),
      education: normalizeEducation(parsed.education),
      certifications: normalizeCertifications(parsed.certifications),
      projects: normalizeProjects(parsed.projects),
      languages: normalizeLanguages(parsed.languages),
      confidence,
    };
  } catch {
    return null;
  }
}

/**
 * Parse CV text with Ollama. Returns structured data or null on failure (caller can fall back to heuristic).
 */
export async function parseCvWithOllama(cvText: string): Promise<ParsedCv | null> {
  if (!isOllamaEnabled()) return null;
  const text = cvText.slice(0, CV_TEXT_MAX_CHARS);
  if (!text.trim()) return null;

  const prompt = `Extrait les informations structurées du CV suivant. Réponds uniquement en JSON.\n\n---\n${text}`;

  try {
    const response = await ollamaGenerate({
      prompt,
      system: SYSTEM_PROMPT,
      format: "json",
      stream: false,
      temperature: 0.1,
    });
    return parseJsonResponse(response);
  } catch (e) {
    console.error("[cv-parse-ai] Ollama parse error:", e);
    return null;
  }
}

/**
 * Map ParsedCv to the shape expected by upload-cv (summary, skills, score).
 */
export function parsedCvToAnalysis(parsed: ParsedCv): { summary: string; skills: string[]; score: number } {
  const summary = parsed.professionalSummary ?? "";
  const skills = parsed.skills ?? [];
  let score = parsed.confidence ?? 50;
  if (summary.length >= 100) score = Math.min(100, score + 10);
  if (skills.length >= 5) score = Math.min(100, score + 10);
  return {
    summary: summary.slice(0, 2000),
    skills,
    score: Math.min(100, Math.max(0, score)),
  };
}
