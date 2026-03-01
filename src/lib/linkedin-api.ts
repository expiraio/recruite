/**
 * LinkedIn API helpers and types.
 * - OpenID userinfo: always available with our OAuth scope.
 * - v2/me (headline, vanityName): may work with r_basicprofile; OpenID tokens often get 403.
 * - Experience / Education / Skills: require LinkedIn partner (r_fullprofile) access, which is closed.
 * Types and mappers below are ready for when we have that data.
 */

const LINKEDIN_USERINFO = "https://api.linkedin.com/v2/userinfo";
const LINKEDIN_ME = "https://api.linkedin.com/v2/me";
const RESTLI_VERSION = "2.0.0";

// --- OpenID userinfo (what we get with openid profile email) ---
export type LinkedInUserinfo = {
  sub?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  email?: string;
  locale?: { language?: string; country?: string };
};

// --- Profile API v2/me (r_liteprofile / r_basicprofile; often 403 with OpenID token) ---
export type LinkedInProfileV2 = {
  id?: string;
  localizedFirstName?: string;
  localizedLastName?: string;
  localizedHeadline?: string;
  vanityName?: string;
  profilePicture?: { displayImage?: string };
  firstName?: { localized?: Record<string, string> };
  lastName?: { localized?: Record<string, string> };
  headline?: { localized?: Record<string, string> };
};

// --- Full profile fields (partner-only; structure ready for when we have data) ---
export type LinkedInPosition = {
  title?: string;
  companyName?: string;
  locationName?: string;
  startDate?: { year?: number; month?: number };
  endDate?: { year?: number; month?: number };
  description?: string;
};

export type LinkedInEducation = {
  schoolName?: string;
  degreeName?: string;
  fieldOfStudy?: string;
  startDate?: { year?: number; month?: number };
  endDate?: { year?: number; month?: number };
  description?: string;
};

export type LinkedInSkill = {
  name?: string;
};

export async function fetchLinkedInUserinfo(
  accessToken: string
): Promise<LinkedInUserinfo | null> {
  const res = await fetch(LINKEDIN_USERINFO, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  return res.json();
}

/**
 * Try Profile API v2/me. Often returns 403 when using OpenID-issued token.
 * When successful, returns headline and vanityName (linkedin.com/in/vanityName).
 */
export async function fetchLinkedInProfileV2(
  accessToken: string
): Promise<LinkedInProfileV2 | null> {
  const res = await fetch(LINKEDIN_ME, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "X-Restli-Protocol-Version": RESTLI_VERSION,
    },
  });
  if (!res.ok) return null;
  return res.json();
}

function parseLinkedInDate(
  d?: { year?: number; month?: number }
): Date | null {
  if (!d?.year) return null;
  const month = (d.month ?? 1) - 1;
  const date = new Date(d.year, month < 0 ? 0 : month, 1);
  return isNaN(date.getTime()) ? null : date;
}

/**
 * Map LinkedIn positions to our Experience create payloads.
 * Used when we have partner API data; no-op if positions array is empty.
 */
export function mapLinkedInPositionsToExperiences(
  candidateId: string,
  positions: LinkedInPosition[] | undefined
): Array<{
  candidateId: string;
  companyName: string;
  position: string;
  location: string | null;
  startDate: Date;
  endDate: Date | null;
  isCurrent: boolean;
  description: string | null;
  displayOrder: number;
}> {
  if (!Array.isArray(positions) || positions.length === 0) return [];
  const now = new Date();
  return positions.map((p, i) => {
    const startDate = parseLinkedInDate(p.startDate) ?? now;
    const endDate = parseLinkedInDate(p.endDate) ?? null;
    const isCurrent = !p.endDate;
    return {
      candidateId,
      companyName: p.companyName?.trim() || "Unknown",
      position: p.title?.trim() || "Position",
      location: p.locationName?.trim() || null,
      startDate,
      endDate: isCurrent ? null : endDate,
      isCurrent,
      description: p.description?.trim() || null,
      displayOrder: i,
    };
  });
}

/**
 * Map LinkedIn educations to our Education create payloads.
 */
export function mapLinkedInEducationsToEducation(
  candidateId: string,
  educations: LinkedInEducation[] | undefined
): Array<{
  candidateId: string;
  institutionName: string;
  degree: string | null;
  fieldOfStudy: string | null;
  startDate: Date | null;
  endDate: Date | null;
  isCurrent: boolean;
  description: string | null;
}> {
  if (!Array.isArray(educations) || educations.length === 0) return [];
  return educations.map((e) => {
    const startDate = parseLinkedInDate(e.startDate);
    const endDate = parseLinkedInDate(e.endDate);
    const isCurrent = !e.endDate;
    return {
      candidateId,
      institutionName: e.schoolName?.trim() || "Unknown",
      degree: e.degreeName?.trim() || null,
      fieldOfStudy: e.fieldOfStudy?.trim() || null,
      startDate,
      endDate: isCurrent ? null : endDate,
      isCurrent,
      description: e.description?.trim() || null,
    };
  });
}

/**
 * Map LinkedIn skill names to skill names we can upsert (Skill by name, then CandidateSkill).
 * Endorsements are not in our schema; we only store skill name.
 */
export function mapLinkedInSkillsToSkillNames(
  skills: LinkedInSkill[] | undefined
): string[] {
  if (!Array.isArray(skills) || skills.length === 0) return [];
  return skills
    .map((s) => s.name?.trim())
    .filter((n): n is string => !!n && n.length > 0);
}
