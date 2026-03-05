import { prisma } from "@/lib/prisma";

type Filters = Record<string, unknown>;

function num(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isInteger(v)) return v;
  if (typeof v === "string") {
    const n = parseInt(v, 10);
    if (!Number.isNaN(n)) return n;
  }
  return undefined;
}

function strArray(v: unknown): string[] {
  if (Array.isArray(v)) return v.filter((x): x is string => typeof x === "string");
  return [];
}

function str(v: unknown): string | undefined {
  return typeof v === "string" ? v : undefined;
}

function bool(v: unknown): boolean | undefined {
  if (typeof v === "boolean") return v;
  if (v === "true" || v === 1) return true;
  if (v === "false" || v === 0) return false;
  return undefined;
}

/**
 * Run saved search filters and return candidate profile ids (for alerts cron).
 * Uses same logic as POST /api/recruiters/search.
 */
export async function getCandidateIdsForFilters(
  filters: Filters,
  limit: number
): Promise<string[]> {
  const params = {
    keywords: str(filters.keywords),
    skills: strArray(filters.skills),
    skillsOptional: strArray(filters.skillsOptional),
    skillsExcluded: strArray(filters.skillsExcluded),
    experienceMin: num(filters.experienceMin),
    experienceMax: num(filters.experienceMax),
    experienceYearsAtCurrentMin: num(filters.experienceYearsAtCurrentMin),
    experienceYearsAtCurrentMax: num(filters.experienceYearsAtCurrentMax),
    salaryMin: num(filters.salaryMin),
    salaryMax: num(filters.salaryMax),
    dailyRateMin: num(filters.dailyRateMin),
    dailyRateMax: num(filters.dailyRateMax),
    openToMissions: bool(filters.openToMissions),
    preferredCurrency: str(filters.preferredCurrency),
    location: str(filters.location),
    locations: strArray(filters.locations),
    seniority: strArray(filters.seniority),
    availability: strArray(filters.availability),
    workMode: strArray(filters.workMode),
    languageIds: strArray(filters.languageIds),
    companyNames: strArray(filters.companyNames),
    educationLevels: strArray(filters.educationLevels),
    certificationNames: strArray(filters.certificationNames),
    updatedInLastDays: num(filters.updatedInLastDays),
    sortBy: (["relevance", "experience", "lastUpdated", "matchScore"] as const).includes(
      filters.sortBy as "relevance"
    )
      ? (filters.sortBy as "relevance" | "experience" | "lastUpdated" | "matchScore")
      : undefined,
    sortOrder: filters.sortOrder === "asc" || filters.sortOrder === "desc" ? filters.sortOrder : undefined,
  };

  const where: Record<string, unknown> = { status: "active" };

  if (params.updatedInLastDays != null && params.updatedInLastDays >= 1 && params.updatedInLastDays <= 365) {
    const since = new Date();
    since.setDate(since.getDate() - params.updatedInLastDays);
    where.updatedAt = { gte: since };
  }

  if (params.keywords?.trim()) {
    const kw = params.keywords.trim();
    const textFields = [
      "firstName",
      "lastName",
      "currentTitle",
      "professionalSummary",
      "bio",
    ] as const;
    const makeContains = (term: string) =>
      Object.fromEntries(
        textFields.map((f) => [f, { contains: term, mode: "insensitive" }])
      );
    const segments = kw.split(/\s+OR\s+/i).map((s) => s.trim()).filter(Boolean);
    const excludeTerms: string[] = [];
    const segmentsProcessed = segments
      .map((seg) => {
        const parts = seg.split(/\s+/).filter(Boolean);
        const andTerms: string[] = [];
        for (let i = 0; i < parts.length; i++) {
          if (parts[i].toUpperCase() === "NOT" && parts[i + 1]) {
            excludeTerms.push(parts[++i].trim());
            continue;
          }
          if (parts[i].startsWith("-") && parts[i].length > 1) {
            excludeTerms.push(parts[i].slice(1).trim());
            continue;
          }
          if (parts[i].startsWith("-") && parts[i].length === 1 && parts[i + 1]) {
            excludeTerms.push(parts[++i].trim());
            continue;
          }
          andTerms.push(parts[i]);
        }
        return andTerms.length ? andTerms : null;
      })
      .filter(Boolean) as string[][];
    const keywordOrSegments: Record<string, unknown>[] = [];
    for (const terms of segmentsProcessed) {
      if (terms.length === 0) continue;
      if (terms.length === 1) {
        keywordOrSegments.push({ OR: [makeContains(terms[0])] });
      } else {
        keywordOrSegments.push({
          AND: terms.map((term) => ({ OR: [makeContains(term)] })),
        });
      }
    }
    if (keywordOrSegments.length > 0) {
      const keywordCond =
        keywordOrSegments.length === 1
          ? keywordOrSegments[0]
          : { OR: keywordOrSegments };
      where.AND = [...(Array.isArray(where.AND) ? (where.AND as object[]) : []), keywordCond];
    }
    for (const term of excludeTerms) {
      if (!term) continue;
      where.AND = [
        ...(Array.isArray(where.AND) ? (where.AND as object[]) : []),
        { NOT: { OR: [makeContains(term)] } },
      ];
    }
  }
  if (params.experienceMin != null || params.experienceMax != null) {
    where.yearsOfExperience = {};
    if (params.experienceMin != null)
      (where.yearsOfExperience as Record<string, number>).gte = params.experienceMin;
    if (params.experienceMax != null)
      (where.yearsOfExperience as Record<string, number>).lte = params.experienceMax;
  }
  if (params.experienceYearsAtCurrentMin != null || params.experienceYearsAtCurrentMax != null) {
    const now = new Date();
    const expCurrentCond: { isCurrent: true; startDate?: { gte?: Date; lte?: Date } } = { isCurrent: true };
    if (params.experienceYearsAtCurrentMin != null) {
      const maxStart = new Date(now);
      maxStart.setFullYear(maxStart.getFullYear() - params.experienceYearsAtCurrentMin);
      expCurrentCond.startDate = { ...expCurrentCond.startDate, lte: maxStart };
    }
    if (params.experienceYearsAtCurrentMax != null) {
      const minStart = new Date(now);
      minStart.setFullYear(minStart.getFullYear() - params.experienceYearsAtCurrentMax);
      expCurrentCond.startDate = { ...expCurrentCond.startDate, gte: minStart };
    }
    where.AND = [...(Array.isArray(where.AND) ? (where.AND as object[]) : []), { experiences: { some: expCurrentCond } }];
  }
  if (params.locations?.length) {
    const trimmed = params.locations.map((l) => l.trim()).filter(Boolean);
    if (trimmed.length) {
      where.AND = [
        ...(Array.isArray(where.AND) ? (where.AND as object[]) : []),
        { OR: trimmed.map((loc) => ({ location: { contains: loc, mode: "insensitive" as const } })) },
      ];
    }
  } else if (params.location?.trim()) {
    where.location = { contains: params.location.trim(), mode: "insensitive" };
  }
  if (params.seniority?.length) {
    where.seniority = { in: params.seniority };
  }
  if (params.availability?.length) {
    where.availability = { in: params.availability };
  }
  if (params.workMode?.length) {
    where.workMode = { in: params.workMode };
  }
  if (params.skills?.length) {
    const requiredSkillCond = params.skills.map((name) => ({
      skills: { some: { skill: { name } } },
    }));
    where.AND = [...(Array.isArray(where.AND) ? (where.AND as object[]) : []), ...requiredSkillCond];
  }
  if (params.skillsOptional?.length) {
    where.AND = [
      ...(Array.isArray(where.AND) ? (where.AND as object[]) : []),
      { skills: { some: { skill: { name: { in: params.skillsOptional } } } } },
    ];
  }
  if (params.skillsExcluded?.length) {
    where.AND = [
      ...(Array.isArray(where.AND) ? (where.AND as object[]) : []),
      { skills: { none: { skill: { name: { in: params.skillsExcluded } } } } },
    ];
  }
  if (params.salaryMin != null || params.salaryMax != null) {
    const salaryCond: Record<string, unknown>[] = [];
    if (params.salaryMin != null) salaryCond.push({ expectedSalaryMax: { gte: params.salaryMin } });
    if (params.salaryMax != null) salaryCond.push({ expectedSalaryMin: { lte: params.salaryMax } });
    if (salaryCond.length) {
      where.AND = [...(Array.isArray(where.AND) ? (where.AND as object[]) : []), ...salaryCond];
    }
  }
  if (params.dailyRateMin != null || params.dailyRateMax != null) {
    const tjmCond: Record<string, unknown>[] = [];
    if (params.dailyRateMin != null) tjmCond.push({ dailyRateMax: { gte: params.dailyRateMin } });
    if (params.dailyRateMax != null) tjmCond.push({ dailyRateMin: { lte: params.dailyRateMax } });
    if (tjmCond.length) {
      where.AND = [...(Array.isArray(where.AND) ? (where.AND as object[]) : []), ...tjmCond];
    }
  }
  if (params.openToMissions === true) {
    where.openToMissions = true;
  }
  if (params.preferredCurrency?.trim()) {
    where.preferredCurrency = params.preferredCurrency.trim();
  }
  if (params.languageIds?.length) {
    where.languages = { some: { languageId: { in: params.languageIds } } };
  }
  if (params.companyNames?.length) {
    const trimmed = params.companyNames.map((c) => c.trim()).filter(Boolean);
    if (trimmed.length) {
      where.experiences = {
        some: {
          OR: trimmed.map((name) => ({ companyName: { contains: name, mode: "insensitive" } })),
        },
      };
    }
  }
  if (params.educationLevels?.length) {
    const trimmed = params.educationLevels.map((e) => String(e).trim()).filter(Boolean);
    if (trimmed.length) {
      where.education = {
        some: {
          OR: trimmed.map((level) => ({ degree: { contains: level, mode: "insensitive" } })),
        },
      };
    }
  }
  if (params.certificationNames?.length) {
    const trimmed = params.certificationNames.map((c) => String(c).trim()).filter(Boolean);
    if (trimmed.length) {
      where.certifications = {
        some: {
          OR: [
            ...trimmed.map((name) => ({ name: { contains: name, mode: "insensitive" } })),
            ...trimmed.map((name) => ({ issuingOrganization: { contains: name, mode: "insensitive" } })),
          ],
        },
      };
    }
  }

  const orderBy: Record<string, string> = {};
  switch (params.sortBy) {
    case "experience":
      orderBy.yearsOfExperience = params.sortOrder ?? "desc";
      break;
    case "lastUpdated":
      orderBy.updatedAt = params.sortOrder ?? "desc";
      break;
    case "matchScore":
      orderBy.profileCompleteness = params.sortOrder ?? "desc";
      break;
    default:
      orderBy.updatedAt = "desc";
  }

  const rows = await prisma.candidateProfile.findMany({
    where: where as object,
    orderBy: Object.keys(orderBy).length ? orderBy : { updatedAt: "desc" },
    take: limit,
    select: { id: true },
  });
  return rows.map((r) => r.id);
}
