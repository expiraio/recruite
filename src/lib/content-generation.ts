/**
 * Content generation via Ollama: summary, description enhancement, skills analysis,
 * skill suggestions, gap analysis, certification/soft-skill recommendations, message generation.
 */

import { isOllamaEnabled, ollamaGenerate } from "./ollama";

const SYS = "Tu es un assistant professionnel pour le recrutement et les CV. Réponds en français, de façon concise et professionnelle.";

function safeJson<T>(raw: string): T | null {
  const cleaned = raw.replace(/^[\s\S]*?(\{[\s\S]*\})[\s\S]*$/m, "$1").trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

/** Generate a professional summary from profile/cv text. */
export async function generateSummary(profileOrCvText: string): Promise<string | null> {
  if (!isOllamaEnabled() || !profileOrCvText?.trim()) return null;
  const text = profileOrCvText.trim().slice(0, 8000);
  try {
    const out = await ollamaGenerate({
      system: SYS,
      prompt: `À partir du texte de profil/CV suivant, rédige un résumé professionnel en 2 à 4 phrases (max 500 caractères), sans bullet points.\n\n---\n${text}`,
      temperature: 0.3,
    });
    return out?.trim()?.slice(0, 500) ?? null;
  } catch {
    return null;
  }
}

/** Enhance a short description (experience, education, project) with more impact. */
export async function enhanceDescription(
  description: string,
  context: { kind: "experience" | "education" | "project"; title?: string }
): Promise<string | null> {
  if (!isOllamaEnabled() || !description?.trim()) return null;
  const kindLabel = context.kind === "experience" ? "poste" : context.kind === "education" ? "formation" : "projet";
  try {
    const out = await ollamaGenerate({
      system: SYS,
      prompt: `Améliore la description suivante (${kindLabel}${context.title ? `: ${context.title}` : ""}) en gardant les faits, en rendant le style plus professionnel et percutant. Réponds uniquement avec la nouvelle description, sans préambule.\n\n${description.trim().slice(0, 2000)}`,
      temperature: 0.3,
    });
    return out?.trim()?.slice(0, 3000) ?? null;
  } catch {
    return null;
  }
}

export type SkillsAnalysisResult = {
  technical: string[];
  soft: string[];
  categories?: Record<string, string[]>;
};

/** Analyze skills: split technical vs soft and optionally categorize. */
export async function analyzeSkills(
  skillNames: string[],
  profileContext?: string
): Promise<SkillsAnalysisResult | null> {
  if (!isOllamaEnabled()) return null;
  const list = skillNames.slice(0, 80).join(", ");
  const ctx = profileContext?.trim().slice(0, 1500) ?? "";
  try {
    const out = await ollamaGenerate({
      system: SYS + " Réponds UNIQUEMENT avec un objet JSON valide.",
      prompt: `Pour les compétences suivantes, renvoie un JSON avec:
- technical: tableau des compétences techniques (langages, outils, frameworks, etc.)
- soft: tableau des compétences relationnelles/comportementales (leadership, communication, etc.)
${ctx ? `Contexte du profil:\n${ctx}\n\n` : ""}Compétences: ${list}`,
      format: "json",
      temperature: 0.1,
    });
    const parsed = safeJson<{ technical?: string[]; soft?: string[] }>(out);
    if (!parsed) return null;
    return {
      technical: Array.isArray(parsed.technical) ? parsed.technical : [],
      soft: Array.isArray(parsed.soft) ? parsed.soft : [],
    };
  } catch {
    return null;
  }
}

/** Suggest skills to add based on profile and optional target role. */
export async function suggestSkills(
  profileContext: string,
  targetRole?: string
): Promise<string[] | null> {
  if (!isOllamaEnabled() || !profileContext?.trim()) return null;
  const ctx = profileContext.trim().slice(0, 4000);
  try {
    const out = await ollamaGenerate({
      system: SYS + " Réponds UNIQUEMENT avec un objet JSON: { \"suggestions\": [\"compétence1\", \"compétence2\", ...] }. Maximum 10 suggestions.",
      prompt: `À partir du profil suivant, suggère des compétences pertinentes à ajouter (techniques ou soft).${targetRole ? ` Cible le rôle: ${targetRole}.` : ""}\n\n${ctx}`,
      format: "json",
      temperature: 0.3,
    });
    const parsed = safeJson<{ suggestions?: string[] }>(out);
    if (!parsed?.suggestions || !Array.isArray(parsed.suggestions)) return null;
    return parsed.suggestions.slice(0, 10).filter((s) => typeof s === "string" && s.trim().length > 0);
  } catch {
    return null;
  }
}

export type GapAnalysisResult = {
  missing: string[];
  level: "low" | "medium" | "high";
  comment?: string;
};

/** Gap analysis: missing skills vs target role or target skills list. */
export async function gapAnalysis(
  currentSkills: string[],
  targetRoleOrSkills: string
): Promise<GapAnalysisResult | null> {
  if (!isOllamaEnabled()) return null;
  const current = currentSkills.slice(0, 60).join(", ");
  try {
    const out = await ollamaGenerate({
      system: SYS + " Réponds UNIQUEMENT avec un objet JSON: { \"missing\": [\"compétence1\", ...], \"level\": \"low\"|\"medium\"|\"high\", \"comment\": \"phrase courte\" }.",
      prompt: `Compétences actuelles du candidat: ${current}\n\nCible (rôle ou liste de compétences): ${targetRoleOrSkills.trim().slice(0, 500)}\n\nListe les compétences manquantes ou à renforcer (max 8), le niveau de gap (low/medium/high) et un commentaire court.`,
      format: "json",
      temperature: 0.2,
    });
    const parsed = safeJson<{ missing?: string[]; level?: string; comment?: string }>(out);
    if (!parsed) return null;
    const level = ["low", "medium", "high"].includes(parsed.level ?? "") ? parsed.level : "medium";
    return {
      missing: Array.isArray(parsed.missing) ? parsed.missing.slice(0, 8) : [],
      level: level as "low" | "medium" | "high",
      comment: typeof parsed.comment === "string" ? parsed.comment : undefined,
    };
  } catch {
    return null;
  }
}

/** Certification recommendations based on profile and optional target role. */
export async function certificationRecommendations(
  profileContext: string,
  targetRole?: string
): Promise<string[] | null> {
  if (!isOllamaEnabled() || !profileContext?.trim()) return null;
  const ctx = profileContext.trim().slice(0, 3000);
  try {
    const out = await ollamaGenerate({
      system: SYS + " Réponds UNIQUEMENT avec un objet JSON: { \"recommendations\": [\"certification 1\", \"certification 2\", ...] }. Maximum 6.",
      prompt: `Profil:\n${ctx}\n\nSuggère des certifications pertinentes pour renforcer ce profil.${targetRole ? ` Rôle cible: ${targetRole}.` : ""}`,
      format: "json",
      temperature: 0.3,
    });
    const parsed = safeJson<{ recommendations?: string[] }>(out);
    if (!parsed?.recommendations || !Array.isArray(parsed.recommendations)) return null;
    return parsed.recommendations.slice(0, 6).filter((s) => typeof s === "string" && s.trim().length > 0);
  } catch {
    return null;
  }
}

/** Soft skills recommendations from profile. */
export async function softSkillsRecommendations(profileContext: string): Promise<string[] | null> {
  if (!isOllamaEnabled() || !profileContext?.trim()) return null;
  const ctx = profileContext.trim().slice(0, 3000);
  try {
    const out = await ollamaGenerate({
      system: SYS + " Réponds UNIQUEMENT avec un objet JSON: { \"recommendations\": [\"soft skill 1\", ...] }. Maximum 6.",
      prompt: `Profil:\n${ctx}\n\nSuggère des compétences relationnelles ou comportementales (soft skills) à mettre en avant ou à développer.`,
      format: "json",
      temperature: 0.3,
    });
    const parsed = safeJson<{ recommendations?: string[] }>(out);
    if (!parsed?.recommendations || !Array.isArray(parsed.recommendations)) return null;
    return parsed.recommendations.slice(0, 6).filter((s) => typeof s === "string" && s.trim().length > 0);
  } catch {
    return null;
  }
}

/** Generate an outreach/follow-up message. */
export async function generateMessage(context: {
  intent: "outreach" | "followUp";
  candidateFirstName: string;
  candidateTitle?: string;
  recruiterContext?: string;
  role?: string;
  companyName?: string;
}): Promise<string | null> {
  if (!isOllamaEnabled()) return null;
  const { intent, candidateFirstName, candidateTitle, role, companyName, recruiterContext } = context;
  const prompt = intent === "outreach"
    ? `Rédige un court message de prise de contact (3 à 5 phrases) pour un recruteur qui s'adresse au candidat ${candidateFirstName}${candidateTitle ? ` (${candidateTitle})` : ""}.${companyName ? ` Entreprise: ${companyName}.` : ""}${role ? ` Poste visé: ${role}.` : ""} Ton professionnel et courtois. Pas de pièce jointe.${recruiterContext ? ` Contexte: ${recruiterContext}` : ""}`
    : `Rédige un court message de relance (2 à 4 phrases) pour un recruteur qui avait déjà contacté ${candidateFirstName}. Ton professionnel et courtois.${recruiterContext ? ` Contexte: ${recruiterContext}` : ""}`;
  try {
    const out = await ollamaGenerate({
      system: SYS,
      prompt,
      temperature: 0.4,
    });
    return out?.trim()?.slice(0, 1500) ?? null;
  } catch {
    return null;
  }
}

/** Personalize an existing message with candidate name, role, company. */
export async function personalizeMessage(
  messageTemplate: string,
  personalization: {
    candidateFirstName: string;
    candidateLastName?: string;
    role?: string;
    companyName?: string;
  }
): Promise<string | null> {
  if (!isOllamaEnabled() || !messageTemplate?.trim()) return null;
  const { candidateFirstName, candidateLastName, role, companyName } = personalization;
  try {
    const out = await ollamaGenerate({
      system: SYS + " Réponds UNIQUEMENT avec le message personnalisé, sans guillemets ni préambule.",
      prompt: `Personnalise ce message en intégrant naturellement: prénom du candidat (${candidateFirstName}${candidateLastName ? ` ${candidateLastName}` : ""})${role ? `, poste (${role})` : ""}${companyName ? `, entreprise (${companyName})` : ""}. Garde le ton et la longueur.\n\nMessage:\n${messageTemplate.trim().slice(0, 2000)}`,
      temperature: 0.3,
    });
    return out?.trim()?.slice(0, 1500) ?? null;
  } catch {
    return null;
  }
}

/** Generate a short application/cover message for a candidate applying to a job. */
export async function generateApplicationMessage(context: {
  profileContext: string;
  jobTitle: string;
  companyName?: string;
  jobDescription?: string;
}): Promise<string | null> {
  if (!isOllamaEnabled() || !context.profileContext?.trim() || !context.jobTitle?.trim()) return null;
  const { profileContext, jobTitle, companyName, jobDescription } = context;
  const desc = jobDescription?.trim().slice(0, 3000) ?? "";
  try {
    const out = await ollamaGenerate({
      system: SYS + " Réponds UNIQUEMENT avec le message de candidature (3 à 6 phrases), sans titre ni préambule. Ton professionnel et personnalisé.",
      prompt: `Rédige un message de candidature court que le candidat pourra envoyer au recruteur. Utilise le profil suivant pour personnaliser, et la fiche poste pour montrer l'adéquation.\n\nProfil candidat:\n${profileContext.slice(0, 4000)}\n\nPoste: ${jobTitle}${companyName ? ` — ${companyName}` : ""}${desc ? `\n\nDescription du poste:\n${desc}` : ""}`,
      temperature: 0.4,
    });
    return out?.trim()?.slice(0, 2000) ?? null;
  } catch {
    return null;
  }
}

export type InterviewPrepResult = {
  tips: string[];
  questions: string[];
  /** When present, each item has one question and one tip (preferred for UI). */
  items?: { question: string; tip: string }[];
};

/** Generate interview preparation: tips and likely questions for a given job. */
export async function generateInterviewPrep(context: {
  jobTitle: string;
  companyName?: string;
  jobDescription?: string;
}): Promise<InterviewPrepResult | null> {
  if (!isOllamaEnabled() || !context.jobTitle?.trim()) return null;
  const { jobTitle, companyName, jobDescription } = context;
  const desc = jobDescription?.trim().slice(0, 2500) ?? "";
  try {
    const out = await ollamaGenerate({
      system:
        SYS +
        ' Réponds UNIQUEMENT avec un objet JSON: { "items": [ { "question": "question 1", "tip": "conseil court pour répondre" }, ... ] }. 5 à 8 paires question+tip. Questions types d\'entretien pour ce poste, conseils en une phrase. En français.',
      prompt: `Prépare des questions d'entretien typiques avec un conseil de réponse pour chaque question, pour un candidat qui postule au poste suivant.\n\nPoste: ${jobTitle}${companyName ? ` — ${companyName}` : ""}${desc ? `\n\nDescription:\n${desc}` : ""}`,
      format: "json",
      temperature: 0.3,
    });
    const parsed = safeJson<{ items?: Array<{ question?: string; tip?: string }>; tips?: string[]; questions?: string[] }>(out);
    if (!parsed) return null;
    const items = Array.isArray(parsed.items)
      ? parsed.items
          .slice(0, 10)
          .filter((x) => x && typeof x.question === "string" && typeof x.tip === "string" && x.question.trim() && x.tip.trim())
          .map((x) => ({ question: (x.question as string).trim(), tip: (x.tip as string).trim() }))
      : [];
    const questions = items.length > 0 ? items.map((i) => i.question) : Array.isArray(parsed.questions) ? parsed.questions.slice(0, 10).filter((s) => typeof s === "string" && (s as string).trim()) : [];
    const tips = items.length > 0 ? items.map((i) => i.tip) : Array.isArray(parsed.tips) ? parsed.tips.slice(0, 8).filter((s) => typeof s === "string" && (s as string).trim()) : [];
    return {
      tips,
      questions,
      items: items.length > 0 ? items : undefined,
    };
  } catch {
    return null;
  }
}

export type JobDecodeResult = {
  summary: string;
  keyRequirements: string[];
  redFlags: string[];
  niceToHaves: string[];
  whatTheyReallyWant: string;
};

/** AI Job Decoder: decode a job offer into summary, key requirements, red flags, nice-to-haves, and what they really want. */
export async function generateJobDecode(context: {
  jobTitle: string;
  companyName?: string;
  jobDescription?: string;
}): Promise<JobDecodeResult | null> {
  if (!isOllamaEnabled() || !context.jobTitle?.trim()) return null;
  const { jobTitle, companyName, jobDescription } = context;
  const desc = (jobDescription?.trim() ?? "").slice(0, 4000);
  try {
    const out = await ollamaGenerate({
      system:
        SYS +
        ' Réponds UNIQUEMENT avec un objet JSON: { "summary": "résumé en 2-3 phrases", "keyRequirements": ["exigence 1", ...], "redFlags": ["point de vigilance 1", ...], "niceToHaves": ["plus 1", ...], "whatTheyReallyWant": "une phrase sur ce qu\'ils cherchent vraiment" }. 4 à 8 keyRequirements, 0 à 4 redFlags, 2 à 5 niceToHaves. En français.',
      prompt: `Décode cette offre d'emploi pour un candidat : extrais l'essentiel, les vrais prérequis, les points de vigilance et ce que le recruteur cherche vraiment.\n\nPoste: ${jobTitle}${companyName ? ` — ${companyName}` : ""}${desc ? `\n\nDescription:\n${desc}` : ""}`,
      format: "json",
      temperature: 0.25,
    });
    const parsed = safeJson<{
      summary?: string;
      keyRequirements?: string[];
      redFlags?: string[];
      niceToHaves?: string[];
      whatTheyReallyWant?: string;
    }>(out);
    if (!parsed || typeof parsed.summary !== "string" || !parsed.summary.trim()) return null;
    return {
      summary: String(parsed.summary).trim().slice(0, 800),
      keyRequirements: Array.isArray(parsed.keyRequirements)
        ? parsed.keyRequirements.slice(0, 10).filter((s) => typeof s === "string" && (s as string).trim())
        : [],
      redFlags: Array.isArray(parsed.redFlags)
        ? parsed.redFlags.slice(0, 6).filter((s) => typeof s === "string" && (s as string).trim())
        : [],
      niceToHaves: Array.isArray(parsed.niceToHaves)
        ? parsed.niceToHaves.slice(0, 6).filter((s) => typeof s === "string" && (s as string).trim())
        : [],
      whatTheyReallyWant: (typeof parsed.whatTheyReallyWant === "string" && parsed.whatTheyReallyWant.trim()
        ? parsed.whatTheyReallyWant.trim()
        : ""
      ).slice(0, 500),
    };
  } catch {
    return null;
  }
}

export type DevisLineSuggestion = {
  description: string;
  quantity: number;
  unitPriceEuros: number;
  unit?: string;
};

/** Generate a short devis subject from client name and optional company. */
export async function generateDevisSubject(
  clientName: string,
  clientCompany?: string
): Promise<string | null> {
  if (!isOllamaEnabled() || !clientName?.trim()) return null;
  const name = clientName.trim().slice(0, 200);
  const company = clientCompany?.trim().slice(0, 200) ?? "";
  try {
    const out = await ollamaGenerate({
      system: SYS + " Réponds UNIQUEMENT avec l'objet du devis, une phrase courte (ex: Prestation de recrutement, Mission de conseil). Pas de guillemets ni préambule. Maximum 80 caractères.",
      prompt: `Suggère un objet de devis professionnel pour le client suivant.${company ? ` Société: ${company}.` : ""} Contact: ${name}.`,
      temperature: 0.3,
    });
    return out?.trim()?.slice(0, 150).replace(/^["']|["']$/g, "") ?? null;
  } catch {
    return null;
  }
}

/** Suggest devis line items (description, quantity, unit, price in euros) based on subject and optional client. */
export async function suggestDevisLineItems(context: {
  subject?: string;
  clientName?: string;
  clientCompany?: string;
}): Promise<DevisLineSuggestion[] | null> {
  if (!isOllamaEnabled()) return null;
  const { subject, clientName, clientCompany } = context;
  const ctx = [subject, clientName, clientCompany].filter(Boolean).join(" — ").trim().slice(0, 500) || "Prestation de service";
  try {
    const out = await ollamaGenerate({
      system:
        SYS +
        ' Réponds UNIQUEMENT avec un objet JSON: { "lines": [ { "description": "libellé court", "quantity": 1, "unitPriceEuros": 1500, "unit": "forfait" }, ... ] }. 1 à 4 lignes. unit: forfait, jour, heure, mois. unitPriceEuros: nombre entier ou décimal. Descriptions en français, professionnelles.',
      prompt: `Suggère 1 à 4 lignes de devis typiques pour: ${ctx}. Exemples: Prestation recrutement (forfait), Accompagnement (jour), Conseil (heure). Prix réalistes en euros.`,
      format: "json",
      temperature: 0.3,
    });
    const parsed = safeJson<{ lines?: Array<{ description?: string; quantity?: number; unitPriceEuros?: number; unit?: string }> }>(out);
    if (!parsed?.lines || !Array.isArray(parsed.lines)) return null;
    return parsed.lines
      .slice(0, 4)
      .filter((x) => x && typeof x.description === "string" && x.description.trim())
      .map((x) => ({
        description: String(x.description).trim().slice(0, 300),
        quantity: typeof x.quantity === "number" && x.quantity > 0 ? Math.min(100, Math.round(x.quantity)) : 1,
        unitPriceEuros: typeof x.unitPriceEuros === "number" && x.unitPriceEuros >= 0 ? Math.min(999999, x.unitPriceEuros) : 0,
        unit: typeof x.unit === "string" && x.unit.trim() ? x.unit.trim().slice(0, 20) : "forfait",
      }));
  } catch {
    return null;
  }
}
