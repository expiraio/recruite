/**
 * Chatbot: context management, conversation history, tool calling (search), natural language parsing.
 * Candidate assistant + Recruiter assistant.
 */

import { prisma } from "@/lib/prisma";
import { isOllamaEnabled, ollamaGenerate } from "./ollama";

const MAX_HISTORY_CHARS = 3500;
const MAX_HISTORY_MESSAGES = 12;

export type ChatRole = "candidate" | "recruiter";

export function getSystemPrompt(role: ChatRole, profileContext?: string): string {
  if (role === "candidate") {
    let base = `Tu es l'assistant de la CVthèque pour les candidats. Tu parles TOUJOURS en ton nom (l'assistant), jamais comme si tu étais le candidat.
Tu aides à améliorer le profil, le CV, les compétences, la lettre de motivation et la recherche d'emploi. Réponds en français, de façon concise et utile (2-6 phrases). Utilise des listes à puces quand c'est pertinent.
Pour un simple salut (bonjour, hi, etc.), réponds par un court accueil et propose ton aide (ex: "Bonjour ! Je peux vous aider à améliorer votre CV, vos compétences ou à préparer un entretien. De quoi avez-vous besoin ?").
Tu peux suggérer : compétences à ajouter, améliorations de résumé, conseils pour le profil, préparation entretien, négociation salariale, rédaction de lettre de motivation.`;
    if (profileContext?.trim()) {
      base += `\n\nContexte du profil du candidat (utilise-le pour personnaliser tes conseils) :\n${profileContext.trim().slice(0, 800)}`;
    }
    return base;
  }
  return `Tu es l'assistant de la CVthèque pour les recruteurs. Tu aides à rechercher des candidats avec des critères (mots-clés, compétences, lieu, expérience).
Réponds en français, de façon courte et professionnelle. Si l'utilisateur demande une recherche (ex: "trouve des devs React à Paris", "candidats 5 ans d'expérience"), utilise les résultats de recherche fournis pour résumer les profils et suggère d'aller sur la page "Recherche candidats" pour affiner et voir la liste complète.
Si une recherche a été effectuée, termine en proposant : "Vous pouvez affiner et voir tous les résultats sur la page Recherche candidats."
Réponds aussi aux questions sur l'utilisation de la plateforme (alertes, favoris, révélations de contact, offres).`;
}

export type ParsedSearchCriteria = {
  keywords?: string;
  skills?: string[];
  location?: string;
  experienceMin?: number;
  experienceMax?: number;
};

/** Natural language parsing: extract search criteria from user message (Ollama JSON). */
export async function parseSearchIntent(userMessage: string): Promise<ParsedSearchCriteria | null> {
  if (!isOllamaEnabled() || !userMessage?.trim()) return null;
  try {
    const out = await ollamaGenerate({
      system: `Tu extrais des critères de recherche candidats depuis un message. Réponds UNIQUEMENT avec un JSON valide: { "keywords": string ou null, "skills": string[] ou null, "location": string ou null, "experienceMin": number ou null, "experienceMax": number ou null }. Si le message ne parle pas de recherche candidats, renvoie { "keywords": null, "skills": null, "location": null, "experienceMin": null, "experienceMax": null }.`,
      prompt: `Message: ${userMessage.trim().slice(0, 500)}`,
      format: "json",
      temperature: 0.1,
    });
    const raw = out.replace(/^[\s\S]*?(\{[\s\S]*\})[\s\S]*$/m, "$1").trim();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const keywords = typeof parsed.keywords === "string" && parsed.keywords.trim() ? parsed.keywords.trim() : undefined;
    const skills = Array.isArray(parsed.skills) ? parsed.skills.filter((s): s is string => typeof s === "string").slice(0, 10) : undefined;
    const location = typeof parsed.location === "string" && parsed.location.trim() ? parsed.location.trim() : undefined;
    const experienceMin = typeof parsed.experienceMin === "number" ? parsed.experienceMin : undefined;
    const experienceMax = typeof parsed.experienceMax === "number" ? parsed.experienceMax : undefined;
    if (!keywords && !skills?.length && !location && experienceMin == null && experienceMax == null) return null;
    return { keywords, skills, location, experienceMin, experienceMax };
  } catch {
    return null;
  }
}

/** Tool calling: run recruiter search and return a short text summary for the LLM. */
export async function executeRecruiterSearch(criteria: ParsedSearchCriteria): Promise<string> {
  const where: Record<string, unknown> = { status: "active" };
  if (criteria.keywords?.trim()) {
    const kw = criteria.keywords.trim();
    const textFields = ["firstName", "lastName", "currentTitle", "professionalSummary", "bio"] as const;
    const orClause = textFields.map((f) => ({ [f]: { contains: kw, mode: "insensitive" } }));
    where.OR = orClause;
  }
  if (criteria.location?.trim()) {
    where.location = { contains: criteria.location.trim(), mode: "insensitive" };
  }
  if (criteria.experienceMin != null || criteria.experienceMax != null) {
    where.yearsOfExperience = {};
    if (criteria.experienceMin != null) (where.yearsOfExperience as Record<string, number>).gte = criteria.experienceMin;
    if (criteria.experienceMax != null) (where.yearsOfExperience as Record<string, number>).lte = criteria.experienceMax;
  }
  if (criteria.skills?.length) {
    where.skills = {
      some: { skill: { name: { in: criteria.skills } } },
    };
  }

  const candidates = await prisma.candidateProfile.findMany({
    where: where as object,
    take: 5,
    select: {
      firstName: true,
      lastName: true,
      currentTitle: true,
      location: true,
      yearsOfExperience: true,
      professionalSummary: true,
      skills: { take: 5, select: { skill: { select: { name: true } } } },
    },
  });

  if (candidates.length === 0) return "Aucun candidat trouvé pour ces critères.";
  const lines = candidates.map(
    (c) =>
      `- ${c.firstName} ${c.lastName}${c.currentTitle ? `, ${c.currentTitle}` : ""}${c.location ? `, ${c.location}` : ""}${c.yearsOfExperience != null ? `, ${c.yearsOfExperience} ans d'exp.` : ""}; compétences: ${(c.skills ?? []).map((s) => s.skill.name).join(", ") || "—"}`
  );
  return `Résultat de la recherche (${candidates.length} candidat(s)):\n${lines.join("\n")}`;
}

/** Build context string from conversation history (last N messages, cap total length). */
export function buildHistoryContext(messages: { role: string; content: string }[]): string {
  const slice = messages.slice(-MAX_HISTORY_MESSAGES);
  let len = 0;
  const parts: string[] = [];
  for (let i = slice.length - 1; i >= 0; i--) {
    const m = slice[i];
    const line = m.role === "user" ? `Utilisateur: ${m.content}` : `Assistant: ${m.content}`;
    if (len + line.length > MAX_HISTORY_CHARS) break;
    parts.unshift(line);
    len += line.length;
  }
  return parts.join("\n");
}

/** Build profile context for candidate assistant (title, summary, skills, completeness). */
export async function getCandidateProfileContext(userId: string): Promise<string | undefined> {
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId },
    select: {
      currentTitle: true,
      professionalSummary: true,
      yearsOfExperience: true,
      profileCompleteness: true,
      skills: { take: 15, select: { skill: { select: { name: true } } } },
    },
  });
  if (!profile) return undefined;
  const parts: string[] = [];
  if (profile.currentTitle) parts.push("Poste: " + profile.currentTitle);
  if (profile.yearsOfExperience != null) parts.push(profile.yearsOfExperience + " ans d'exp.");
  if (profile.profileCompleteness != null) parts.push("Complétude: " + profile.profileCompleteness + "%");
  if (profile.professionalSummary?.trim()) parts.push("Résumé: " + profile.professionalSummary.trim().slice(0, 300));
  const skillNames = (profile.skills ?? []).map((s) => s.skill.name);
  if (skillNames.length) parts.push("Compétences: " + skillNames.join(", "));
  return parts.join(". ");
}

/** Generate assistant reply given system prompt, history, user message and optional tool result. */
export async function generateReply(
  role: ChatRole,
  historyContext: string,
  userMessage: string,
  toolResult?: string,
  profileContext?: string
): Promise<string> {
  if (!isOllamaEnabled()) {
    return "L’assistant est indisponible (Ollama non configuré). Configurez OLLAMA_BASE_URL pour activer le chat.";
  }
  const system = getSystemPrompt(role, profileContext);
  let prompt = "";
  if (historyContext.trim()) prompt += `Historique récent:\n${historyContext}\n\n`;
  prompt += `Utilisateur: ${userMessage}`;
  if (toolResult?.trim()) prompt += `\n\n[Résultat d'outil - utilise ces informations pour répondre]\n${toolResult}`;
  try {
    const out = await ollamaGenerate({
      system,
      prompt,
      temperature: 0.4,
    });
    return out?.trim()?.slice(0, 1500) ?? "Désolé, je n’ai pas pu générer de réponse.";
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const hint =
      msg.includes("500") || msg.includes("unexpectedly stopped") || msg.includes("resource limitations")
        ? " Essayez un autre modèle (OLLAMA_MODEL dans .env) ou redémarrez Ollama."
        : "";
    return `Erreur lors de la génération: ${msg.slice(0, 120)}.${hint}`;
  }
}
