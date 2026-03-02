/**
 * Replace outreach placeholders in subject/body.
 * Supported: {{firstName}}, {{lastName}}, {{jobTitle}}, {{companyName}}
 */
export function replaceOutreachPlaceholders(
  text: string,
  vars: { firstName?: string; lastName?: string; jobTitle?: string; companyName?: string }
): string {
  let out = text;
  const map: Record<string, string> = {
    firstName: vars.firstName ?? "",
    lastName: vars.lastName ?? "",
    jobTitle: vars.jobTitle ?? "",
    companyName: vars.companyName ?? "",
  };
  for (const [key, value] of Object.entries(map)) {
    out = out.replace(new RegExp(`\\{\\{${key}\\}\\}`, "g"), value);
  }
  return out;
}
