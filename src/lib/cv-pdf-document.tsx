/**
 * Server-side PDF document for CV export.
 * Used by GET /api/candidates/cvs/[id]/pdf
 * Matches the on-screen template: layout (single vs two columns), accent color, section style.
 */
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
} from "@react-pdf/renderer";

export type CvSectionsForPdf = {
  identity: {
    firstName: string;
    lastName: string;
    phone: string | null;
    location: string | null;
    linkedinUrl: string | null;
    githubUrl: string | null;
    portfolioUrl: string | null;
    currentTitle: string | null;
    yearsOfExperience: number | null;
    profilePhotoUrl?: string | null;
  };
  summary: { professionalSummary: string | null; bio: string | null };
  experiences: Array<{
    companyName: string;
    position: string;
    location: string | null;
    startDate: string;
    endDate: string | null;
    isCurrent: boolean;
    description: string | null;
    achievements: string[];
    technologiesUsed: string[];
  }>;
  education: Array<{
    institutionName: string;
    degree: string | null;
    fieldOfStudy: string | null;
    startDate: string | null;
    endDate: string | null;
    description: string | null;
  }>;
  skills: Array<{ skill: { name: string }; yearsOfExperience?: number | string | null }>;
  certifications: Array<{ name: string; issuingOrganization: string | null }>;
  projects: Array<{ name: string; description: string | null; technologiesUsed: string[] }>;
  languages?: Array<{ lang: string; level: string }>;
};

export type CvPdfTheme = {
  accent: string;
  sidebarBg?: string;
  sidebarLight?: boolean;
  ink?: string;
  paper?: string;
  rule?: string;
};

function formatDate(d: string | null | undefined): string {
  if (!d) return "";
  const date = new Date(d);
  return date.toLocaleDateString("fr-FR", { month: "short", year: "numeric" });
}

const DEFAULT_ACCENT = "#333333";

const baseStyles = StyleSheet.create({
  page: {
    padding: 0,
    fontFamily: "Helvetica",
    fontSize: 10,
  },
  accentBar: {
    height: 4,
    width: "100%",
  },
  header: {
    paddingHorizontal: 40,
    paddingTop: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e5e5",
  },
  title: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: "#444",
    marginBottom: 2,
  },
  bodyText: {
    fontSize: 10,
    marginBottom: 2,
  },
  contactLine: {
    fontSize: 10,
    color: "#555",
    marginTop: 8,
  },
  section: {
    paddingHorizontal: 40,
    marginTop: 14,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    marginBottom: 6,
    paddingLeft: 12,
    borderLeftWidth: 4,
    letterSpacing: 0.5,
    textTransform: "uppercase" as const,
  },
  sectionTitleSidebar: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    marginBottom: 4,
    paddingLeft: 8,
    borderLeftWidth: 2,
    letterSpacing: 0.3,
    textTransform: "uppercase" as const,
  },
  experienceBlock: {
    marginBottom: 10,
  },
  experienceTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    marginBottom: 2,
  },
  experienceMeta: {
    fontSize: 9,
    color: "#555",
    marginBottom: 4,
  },
  bullet: {
    marginLeft: 12,
    marginBottom: 2,
    fontSize: 9,
  },
  tag: {
    fontSize: 8,
    color: "#555",
    marginTop: 2,
  },
  skillChip: {
    fontSize: 8,
    marginRight: 4,
    marginBottom: 4,
  },
  footer: {
    marginTop: 24,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#e5e5e5",
    paddingHorizontal: 40,
    alignItems: "center" as const,
  },
  footerText: {
    fontSize: 8,
    color: "#888",
  },
  headerRow: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    justifyContent: "space-between" as const,
  },
  headerTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  photoHeader: {
    width: 72,
    height: 72,
    marginLeft: 20,
    borderRadius: 6,
    flexShrink: 0,
  },
  certItem: {
    marginBottom: 3,
    paddingLeft: 10,
    fontSize: 9,
  },
  twoColRow: {
    flexDirection: "row" as const,
  },
  sidebar: {
    width: "32%",
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 24,
  },
  sidebarTitle: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    marginBottom: 4,
  },
  sidebarSubtitle: {
    fontSize: 9,
    marginBottom: 2,
    opacity: 0.9,
  },
  mainCol: {
    flex: 1,
    paddingHorizontal: 32,
    paddingTop: 20,
    paddingBottom: 24,
  },
  photo: {
    width: 64,
    height: 64,
    marginTop: 12,
    borderRadius: 4,
  },
});

function SectionTitle({
  title,
  accentColor,
  sidebar,
  textColor,
}: { title: string; accentColor: string; sidebar?: boolean; textColor?: string }) {
  return (
    <Text
      style={[
        sidebar ? baseStyles.sectionTitleSidebar : baseStyles.sectionTitle,
        { borderLeftColor: accentColor, color: textColor ?? "#444" },
      ]}
    >
      {title}
    </Text>
  );
}

function OneColumnContent({
  sections,
  fullName,
  id,
  contactLines,
  accentColor,
  paperColor,
  ruleColor,
}: {
  sections: CvSectionsForPdf;
  fullName: string;
  id: CvSectionsForPdf["identity"];
  contactLines: string[];
  accentColor: string;
  paperColor?: string;
  ruleColor?: string;
}) {
  const headerBorderColor = ruleColor ?? "#e5e5e5";
  return (
    <>
      <View style={[baseStyles.header, paperColor ? { backgroundColor: paperColor } : undefined, { borderBottomColor: headerBorderColor }]}>
        <View style={baseStyles.headerRow}>
          <View style={baseStyles.headerTextBlock}>
            <Text style={baseStyles.title}>{fullName}</Text>
            {id.currentTitle && <Text style={baseStyles.subtitle}>{id.currentTitle}</Text>}
            {id.yearsOfExperience != null && (
              <Text style={baseStyles.bodyText}>
                {id.yearsOfExperience} an{id.yearsOfExperience > 1 ? "s" : ""} d&apos;expérience
              </Text>
            )}
            {contactLines.length > 0 && (
              <Text style={baseStyles.contactLine}>{contactLines.join(" · ")}</Text>
            )}
          </View>
          {id.profilePhotoUrl && (
            <Image src={id.profilePhotoUrl} style={baseStyles.photoHeader} />
          )}
        </View>
      </View>

      {(sections.summary.professionalSummary || sections.summary.bio) && (
        <View style={[baseStyles.section, paperColor ? { backgroundColor: paperColor } : undefined]}>
          <SectionTitle title="Résumé" accentColor={accentColor} />
          <Text style={baseStyles.bodyText}>
            {(sections.summary.professionalSummary || sections.summary.bio || "").trim()}
          </Text>
        </View>
      )}

      {sections.experiences && sections.experiences.length > 0 && (
        <View style={[baseStyles.section, paperColor ? { backgroundColor: paperColor } : undefined]}>
          <SectionTitle title="Expériences" accentColor={accentColor} />
          {sections.experiences.map((exp, i) => (
            <View key={i} style={baseStyles.experienceBlock} wrap={false}>
              <Text style={baseStyles.experienceTitle}>{exp.position}</Text>
              <Text style={baseStyles.experienceMeta}>
                {exp.companyName}
                {exp.location ? ` — ${exp.location}` : ""} · {formatDate(exp.startDate)}
                {exp.isCurrent ? " – En poste" : exp.endDate ? ` – ${formatDate(exp.endDate)}` : ""}
              </Text>
              {exp.description && (
                <Text style={baseStyles.bullet}>{exp.description}</Text>
              )}
              {exp.achievements?.length > 0 &&
                exp.achievements.map((a, j) => (
                  <Text key={j} style={baseStyles.bullet}>• {a}</Text>
                ))}
              {exp.technologiesUsed?.length > 0 && (
                <Text style={baseStyles.tag}>
                  {exp.technologiesUsed.join(" · ")}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}

      {sections.education && sections.education.length > 0 && (
        <View style={[baseStyles.section, paperColor ? { backgroundColor: paperColor } : undefined]}>
          <SectionTitle title="Formation" accentColor={accentColor} />
          {sections.education.map((edu, i) => (
            <View key={i} style={{ marginBottom: 10 }}>
              <Text style={baseStyles.experienceTitle}>{edu.institutionName}</Text>
              <Text style={baseStyles.experienceMeta}>
                {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(" · ")}
                {edu.startDate && " · " + formatDate(edu.startDate) + (edu.endDate ? " – " + formatDate(edu.endDate) : "")}
              </Text>
              {edu.description && (
                <Text style={[baseStyles.bullet, { marginLeft: 0 }]}>{edu.description}</Text>
              )}
            </View>
          ))}
        </View>
      )}

      {sections.skills && sections.skills.length > 0 && (
        <View style={[baseStyles.section, paperColor ? { backgroundColor: paperColor } : undefined]}>
          <SectionTitle title="Compétences" accentColor={accentColor} />
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {sections.skills.map((s, i) => {
              const name = s.skill?.name ?? "";
              const y = s.yearsOfExperience;
              const hasYears = y != null && y !== "";
              const label = hasYears ? name + " (" + y + " an" + (Number(y) > 1 ? "s" : "") + ")" : name;
              return (
                <Text key={i} style={[baseStyles.skillChip, baseStyles.bodyText]}>
                  {label}{i < sections.skills.length - 1 ? " · " : ""}
                </Text>
              );
            })}
          </View>
        </View>
      )}

      {sections.certifications && sections.certifications.length > 0 && (
        <View style={[baseStyles.section, paperColor ? { backgroundColor: paperColor } : undefined]}>
          <SectionTitle title="Certifications" accentColor={accentColor} />
          {sections.certifications.length === 1 ? (
            <Text style={baseStyles.bodyText}>
              {sections.certifications[0].name}
              {sections.certifications[0].issuingOrganization ? ` (${sections.certifications[0].issuingOrganization})` : ""}
            </Text>
          ) : (
            sections.certifications.map((c, i) => (
              <Text key={i} style={baseStyles.certItem}>
                • {c.name}{c.issuingOrganization ? ` (${c.issuingOrganization})` : ""}
              </Text>
            ))
          )}
        </View>
      )}

      {sections.projects && sections.projects.length > 0 && (
        <View style={[baseStyles.section, paperColor ? { backgroundColor: paperColor } : undefined]}>
          <SectionTitle title="Projets" accentColor={accentColor} />
          {sections.projects.map((p, i) => (
            <View key={i} style={{ marginBottom: 6 }}>
              <Text style={baseStyles.experienceTitle}>{p.name}</Text>
              {p.description && <Text style={baseStyles.bullet}>{p.description}</Text>}
              {p.technologiesUsed?.length > 0 && (
                <Text style={baseStyles.tag}>{p.technologiesUsed.join(" · ")}</Text>
              )}
            </View>
          ))}
        </View>
      )}

      {sections.languages && sections.languages.length > 0 && (
        <View style={[baseStyles.section, paperColor ? { backgroundColor: paperColor } : undefined]}>
          <SectionTitle title="Langues" accentColor={accentColor} />
          <Text style={baseStyles.bodyText}>
            {sections.languages.map((l) => l.lang + (l.level ? " — " + l.level : "")).join(" · ")}
          </Text>
        </View>
      )}

      <View style={[baseStyles.footer, paperColor ? { backgroundColor: paperColor, borderTopColor: ruleColor ?? "#e5e5e5" } : { borderTopColor: ruleColor ?? "#e5e5e5" }]}>
        <Text style={baseStyles.footerText}>CV créé depuis mon profil CVthèque</Text>
      </View>
    </>
  );
}

function SidebarBlock({
  sections,
  fullName,
  id,
  contactLines,
  accentColor,
  sidebarBg,
  sidebarLight,
}: {
  sections: CvSectionsForPdf;
  fullName: string;
  id: CvSectionsForPdf["identity"];
  contactLines: string[];
  accentColor: string;
  sidebarBg?: string;
  sidebarLight?: boolean;
}) {
  const sidebarStyle = sidebarBg
    ? {
        backgroundColor: sidebarBg,
        color: sidebarLight ? "#1a1a1a" : "#ffffff",
      }
    : { backgroundColor: "#f4f4f4", color: "#1a1a1a" };

  return (
    <View style={[baseStyles.sidebar, sidebarStyle]}>
      <Text style={[baseStyles.sidebarTitle, { color: sidebarStyle.color }]}>{fullName}</Text>
      {id.currentTitle && (
        <Text style={[baseStyles.sidebarSubtitle, { color: sidebarStyle.color, opacity: 0.9 }]}>
          {id.currentTitle}
        </Text>
      )}
      {id.yearsOfExperience != null && (
        <Text style={[baseStyles.sidebarSubtitle, { color: sidebarStyle.color, opacity: 0.85 }]}>
          {id.yearsOfExperience} an{id.yearsOfExperience > 1 ? "s" : ""} d&apos;expérience
        </Text>
      )}
      {contactLines.length > 0 && (
        <Text style={[baseStyles.sidebarSubtitle, { color: sidebarStyle.color, marginTop: 8 }]}>
          {contactLines.join(" · ")}
        </Text>
      )}
      {id.profilePhotoUrl && (
        <Image src={id.profilePhotoUrl} style={baseStyles.photo} />
      )}

      {sections.skills && sections.skills.length > 0 && (
        <View style={{ marginTop: 14 }}>
          <SectionTitle title="Compétences" accentColor={sidebarLight ? accentColor : "#fff"} sidebar textColor={sidebarStyle.color} />
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {sections.skills.map((s, i) => {
              const name = s.skill?.name ?? "";
              const y = s.yearsOfExperience;
              const hasYears = y != null && y !== "";
              const label = hasYears ? name + " (" + y + " an" + (Number(y) > 1 ? "s" : "") + ")" : name;
              return (
                <Text
                  key={i}
                  style={[
                    baseStyles.skillChip,
                    baseStyles.bodyText,
                    { color: sidebarStyle.color, opacity: 0.9 },
                  ]}
                >
                  {label}{i < sections.skills.length - 1 ? " · " : ""}
                </Text>
              );
            })}
          </View>
        </View>
      )}

      {sections.languages && sections.languages.length > 0 && (
        <View style={{ marginTop: 14 }}>
          <SectionTitle title="Langues" accentColor={sidebarLight ? accentColor : "#fff"} sidebar textColor={sidebarStyle.color} />
          <Text style={[baseStyles.bodyText, { color: sidebarStyle.color, opacity: 0.9 }]}>
            {sections.languages.map((l) => l.lang + (l.level ? " — " + l.level : "")).join(" · ")}
          </Text>
        </View>
      )}
    </View>
  );
}

function MainColumnBlock({
  sections,
  accentColor,
  paperColor,
  ruleColor,
}: {
  sections: CvSectionsForPdf;
  accentColor: string;
  paperColor?: string;
  ruleColor?: string;
}) {
  return (
    <View style={[baseStyles.mainCol, paperColor ? { backgroundColor: paperColor } : undefined]}>
      {(sections.summary.professionalSummary || sections.summary.bio) && (
        <View style={{ marginBottom: 12 }}>
          <SectionTitle title="Résumé" accentColor={accentColor} />
          <Text style={baseStyles.bodyText}>
            {(sections.summary.professionalSummary || sections.summary.bio || "").trim()}
          </Text>
        </View>
      )}

      {sections.experiences && sections.experiences.length > 0 && (
        <View style={{ marginTop: 4 }}>
          <SectionTitle title="Expériences" accentColor={accentColor} />
          {sections.experiences.map((exp, i) => (
            <View key={i} style={baseStyles.experienceBlock} wrap={false}>
              <Text style={baseStyles.experienceTitle}>{exp.position}</Text>
              <Text style={baseStyles.experienceMeta}>
                {exp.companyName}
                {exp.location ? ` — ${exp.location}` : ""} · {formatDate(exp.startDate)}
                {exp.isCurrent ? " – En poste" : exp.endDate ? ` – ${formatDate(exp.endDate)}` : ""}
              </Text>
              {exp.description && (
                <Text style={baseStyles.bullet}>{exp.description}</Text>
              )}
              {exp.achievements?.length > 0 &&
                exp.achievements.map((a, j) => (
                  <Text key={j} style={baseStyles.bullet}>• {a}</Text>
                ))}
              {exp.technologiesUsed?.length > 0 && (
                <Text style={baseStyles.tag}>{exp.technologiesUsed.join(" · ")}</Text>
              )}
            </View>
          ))}
        </View>
      )}

      {sections.education && sections.education.length > 0 && (
        <View style={{ marginTop: 4 }}>
          <SectionTitle title="Formation" accentColor={accentColor} />
          {sections.education.map((edu, i) => (
            <View key={i} style={{ marginBottom: 10 }}>
              <Text style={baseStyles.experienceTitle}>{edu.institutionName}</Text>
              <Text style={baseStyles.experienceMeta}>
                {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(" · ")}
                {edu.startDate && " · " + formatDate(edu.startDate) + (edu.endDate ? " – " + formatDate(edu.endDate) : "")}
              </Text>
              {edu.description && (
                <Text style={[baseStyles.bullet, { marginLeft: 0 }]}>{edu.description}</Text>
              )}
            </View>
          ))}
        </View>
      )}

      {sections.certifications && sections.certifications.length > 0 && (
        <View style={{ marginTop: 4 }}>
          <SectionTitle title="Certifications" accentColor={accentColor} />
          {sections.certifications.length === 1 ? (
            <Text style={baseStyles.bodyText}>
              {sections.certifications[0].name}
              {sections.certifications[0].issuingOrganization ? ` (${sections.certifications[0].issuingOrganization})` : ""}
            </Text>
          ) : (
            sections.certifications.map((c, i) => (
              <Text key={i} style={baseStyles.certItem}>
                • {c.name}{c.issuingOrganization ? ` (${c.issuingOrganization})` : ""}
              </Text>
            ))
          )}
        </View>
      )}

      {sections.projects && sections.projects.length > 0 && (
        <View style={{ marginTop: 4 }}>
          <SectionTitle title="Projets" accentColor={accentColor} />
          {sections.projects.map((p, i) => (
            <View key={i} style={{ marginBottom: 6 }}>
              <Text style={baseStyles.experienceTitle}>{p.name}</Text>
              {p.description && <Text style={baseStyles.bullet}>{p.description}</Text>}
              {p.technologiesUsed?.length > 0 && (
                <Text style={baseStyles.tag}>{p.technologiesUsed.join(" · ")}</Text>
              )}
            </View>
          ))}
        </View>
      )}

      <View style={[baseStyles.footer, { marginTop: 16 }, paperColor ? { backgroundColor: paperColor, borderTopColor: ruleColor ?? "#e5e5e5" } : { borderTopColor: ruleColor ?? "#e5e5e5" }]}>
        <Text style={baseStyles.footerText}>CV créé depuis mon profil CVthèque</Text>
      </View>
    </View>
  );
}

export function CvPdfDocument({
  name,
  sections,
  accentColor,
  layout = "single_column",
  theme,
}: {
  name: string;
  sections: CvSectionsForPdf;
  accentColor?: string;
  layout?: "single_column" | "two_columns";
  theme?: CvPdfTheme;
}) {
  const id = sections.identity;
  const fullName = [id.firstName, id.lastName].filter(Boolean).join(" ") || "Candidat";
  const contactLines: string[] = [];
  if (id.phone) contactLines.push(id.phone);
  if (id.location) contactLines.push(id.location);
  if (id.linkedinUrl) contactLines.push("LinkedIn");
  if (id.githubUrl) contactLines.push("GitHub");
  if (id.portfolioUrl) contactLines.push("Portfolio");

  const accent = accentColor || theme?.accent || DEFAULT_ACCENT;
  const safeAccent = accent.startsWith("var(") ? DEFAULT_ACCENT : accent;
  const paperColor = theme?.paper && !theme.paper.startsWith("var(") ? theme.paper : undefined;
  const ruleColor = theme?.rule && !theme.rule.startsWith("var(") ? theme.rule : undefined;

  const accentBarStyle = { backgroundColor: safeAccent };

  if (layout === "two_columns") {
    return (
      <Document title={name}>
        <Page size="A4" style={baseStyles.page}>
          <View style={[baseStyles.accentBar, accentBarStyle]} />
          <View style={baseStyles.twoColRow}>
            <SidebarBlock
              sections={sections}
              fullName={fullName}
              id={id}
              contactLines={contactLines}
              accentColor={safeAccent}
              sidebarBg={theme?.sidebarBg && !theme.sidebarBg.startsWith("var(") ? theme.sidebarBg : undefined}
              sidebarLight={theme?.sidebarLight}
            />
            <MainColumnBlock sections={sections} accentColor={safeAccent} paperColor={paperColor} ruleColor={ruleColor} />
          </View>
        </Page>
      </Document>
    );
  }

  return (
    <Document title={name}>
      <Page size="A4" style={baseStyles.page}>
        <View style={[baseStyles.accentBar, accentBarStyle]} />
        <OneColumnContent
          sections={sections}
          fullName={fullName}
          id={id}
          contactLines={contactLines}
          accentColor={safeAccent}
          paperColor={paperColor}
          ruleColor={ruleColor}
        />
      </Page>
    </Document>
  );
}
