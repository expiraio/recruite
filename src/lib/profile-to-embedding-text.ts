/**
 * Build a single text from a candidate profile (and relations) for embedding.
 * Used for semantic search: one vector per profile.
 */

export type ProfileForEmbedding = {
  professionalSummary: string | null;
  bio: string | null;
  currentTitle: string | null;
  aiSummary: string | null;
  location: string | null;
  skills?: Array<{ skill: { name: string } }>;
  experiences?: Array<{
    companyName: string;
    position: string;
    description: string | null;
    achievements: string[];
    technologiesUsed: string[];
  }>;
  education?: Array<{
    institutionName: string;
    degree: string | null;
    fieldOfStudy: string | null;
    description: string | null;
  }>;
  certifications?: Array<{ name: string; issuingOrganization: string | null }>;
  projects?: Array<{
    name: string;
    description: string | null;
    technologiesUsed: string[];
    role: string | null;
  }>;
  languages?: Array<{ language: { name: string }; proficiencyLevel: string | null }>;
};

function join(...parts: (string | null | undefined)[]): string {
  return parts
    .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
    .join(" ");
}

/** One text blob for the full profile embedding (and optional skills-only for future use). */
export function profileToEmbeddingText(profile: ProfileForEmbedding): {
  profileText: string;
  skillsText: string;
} {
  const sections: string[] = [];

  sections.push(join(profile.professionalSummary, profile.bio, profile.aiSummary));
  if (profile.currentTitle) sections.push(`Title: ${profile.currentTitle}`);
  if (profile.location) sections.push(`Location: ${profile.location}`);

  if (profile.skills?.length) {
    const skillNames = profile.skills.map((s) => s.skill.name).filter(Boolean);
    sections.push("Skills: " + skillNames.join(", "));
  }

  if (profile.experiences?.length) {
    const expLines = profile.experiences.map((e) => {
      const parts = [e.companyName, e.position, e.description, e.achievements.join(". "), e.technologiesUsed.join(", ")];
      return parts.filter(Boolean).join(". ");
    });
    sections.push("Experience: " + expLines.join(" | "));
  }

  if (profile.education?.length) {
    const eduLines = profile.education.map((e) =>
      join(e.institutionName, e.degree, e.fieldOfStudy, e.description)
    );
    sections.push("Education: " + eduLines.join(" | "));
  }

  if (profile.certifications?.length) {
    const certLines = profile.certifications.map((c) => join(c.name, c.issuingOrganization));
    sections.push("Certifications: " + certLines.join(" | "));
  }

  if (profile.projects?.length) {
    const projLines = profile.projects.map((p) =>
      join(p.name, p.description, p.role, p.technologiesUsed.join(", "))
    );
    sections.push("Projects: " + projLines.join(" | "));
  }

  if (profile.languages?.length) {
    const langLines = profile.languages.map((l) => join(l.language.name, l.proficiencyLevel));
    sections.push("Languages: " + langLines.join(", "));
  }

  const profileText = sections.join("\n").replace(/\s+/g, " ").trim();
  const skillsText = profile.skills?.length
    ? profile.skills.map((s) => s.skill.name).join(", ")
    : "";

  return { profileText: profileText || "No profile content", skillsText };
}
