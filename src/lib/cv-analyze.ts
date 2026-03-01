/**
 * Heuristic CV analysis: summary, skills list, and a simple score.
 * No external AI required; can be extended with OpenAI later.
 */

const SUMMARY_MAX_LEN = 800;
const SKILLS_MAX = 30;

// Common tech/skill keywords (French + English) to detect in CV text
const SKILL_PATTERNS = [
  /\b(?:javascript|typescript|react|vue|angular|node\.?js|next\.?js|python|java|c#|php|ruby|go|rust|swift|kotlin)\b/gi,
  /\b(?:sql|postgresql|mysql|mongodb|redis|elasticsearch)\b/gi,
  /\b(?:aws|azure|gcp|docker|kubernetes|terraform|ci\/cd|jenkins|github actions)\b/gi,
  /\b(?:html|css|sass|tailwind|bootstrap|rest|graphql|api)\b/gi,
  /\b(?:agile|scrum|jira|confluence|git|figma)\b/gi,
  /\b(?:leadership|gestion d'équipe|management|communication)\b/gi,
  /\b(?:machine learning|nlp|data science|analytics|tableau|power bi)\b/gi,
];

function extractSummary(text: string): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= SUMMARY_MAX_LEN) return normalized;
  const cut = normalized.slice(0, SUMMARY_MAX_LEN);
  const lastSpace = cut.lastIndexOf(" ");
  if (lastSpace > SUMMARY_MAX_LEN * 0.7) return cut.slice(0, lastSpace).trim();
  return cut.trim();
}

function extractSkills(text: string): string[] {
  const seen = new Set<string>();
  const lower = text.toLowerCase();
  for (const re of SKILL_PATTERNS) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const word = m[0].trim();
      if (word.length > 1) seen.add(word.toLowerCase());
    }
  }
  // Also grab words that look like skills (Title Case, 2–4 words) near "compétences" / "skills"
  const skillsSection = lower.match(/(?:compétences|skills|expertise|technologies)[\s:]*([\s\S]{0,800})/i);
  if (skillsSection) {
    const block = skillsSection[1];
    const words = block.split(/[\s,;|\-\n]+/).filter((w) => w.length >= 2 && w.length <= 40);
    for (const w of words) {
      if (!/^\d+$/.test(w)) seen.add(w.toLowerCase());
    }
  }
  return Array.from(seen).slice(0, SKILLS_MAX);
}

function computeScore(text: string, summary: string, skills: string[]): number {
  let score = 0;
  if (text.length >= 200) score += 25;
  if (text.length >= 500) score += 15;
  if (summary.length >= 100) score += 20;
  if (skills.length >= 3) score += 20;
  if (skills.length >= 8) score += 20;
  return Math.min(100, score);
}

export type CvAnalysis = {
  summary: string;
  skills: string[];
  score: number;
};

export function analyzeCvText(extractedText: string): CvAnalysis {
  const summary = extractSummary(extractedText);
  const skills = extractSkills(extractedText);
  const score = computeScore(extractedText, summary, skills);
  return { summary, skills, score };
}
