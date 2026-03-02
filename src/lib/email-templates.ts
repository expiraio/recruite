/**
 * Default email templates for candidate communication.
 * Placeholders: {{firstName}}, {{jobTitle}}, {{companyName}}, {{stage}}
 * Optional: {{stageLabel}} for human-readable stage.
 */

const STAGE_LABELS: Record<string, string> = {
  viewed: "En cours d'examen",
  shortlisted: "Présélectionné",
  interview: "Entretien",
  offer: "Offre",
  hired: "Embauché",
  rejected: "Refusé",
};

function replaceVars(text: string, vars: Record<string, string>): string {
  let out = text;
  for (const [key, value] of Object.entries(vars)) {
    out = out.replace(new RegExp(`\\{\\{${key}\\}\\}`, "g"), value ?? "");
  }
  return out;
}

export type TemplateType = "application_received" | "stage_change" | "rejection" | "nps_after_hire_reminder" | "offer_expiry_reminder" | "interview_reminder_24h" | "interview_reminder_1h";

const DEFAULT_TEMPLATES: Record<
  TemplateType,
  { subject: string; body: string }
> = {
  application_received: {
    subject: "Nous avons bien reçu votre candidature — {{jobTitle}}",
    body: `Bonjour {{firstName}},

Nous avons bien reçu votre candidature pour le poste « {{jobTitle}} »{{companyName}}.

Votre dossier va être étudié par notre équipe. Nous vous recontacterons si votre profil correspond à nos critères.

Bien cordialement,
L'équipe recrutement`,
  },
  stage_change: {
    subject: "Mise à jour de votre candidature — {{jobTitle}}",
    body: `Bonjour {{firstName}},

Votre candidature pour le poste « {{jobTitle}} »{{companyName}} a été mise à jour.

Étape actuelle : {{stageLabel}}

Nous vous recontacterons pour la suite du processus.

Bien cordialement,
L'équipe recrutement`,
  },
  rejection: {
    subject: "Candidature — {{jobTitle}}",
    body: `Bonjour {{firstName}},

Après étude de votre candidature pour le poste « {{jobTitle}} »{{companyName}}, nous sommes au regret de vous informer que nous ne pouvons pas donner suite favorable à votre demande à ce stade.

Nous vous remercions pour l'intérêt que vous avez porté à notre entreprise et vous souhaitons beaucoup de succès dans vos recherches.

Si vous souhaitez partager votre avis sur votre expérience en 1 clic, vous pouvez le faire depuis votre espace candidat : {{applicationsUrl}}

Bien cordialement,
L'équipe recrutement`,
  },
  nps_after_hire_reminder: {
    subject: "Votre avis nous intéresse — {{jobTitle}}",
    body: `Bonjour {{firstName}},

Vous avez rejoint l'équipe il y a environ un mois pour le poste « {{jobTitle}} »{{companyName}}. Nous aimerions recueillir votre avis sur votre expérience de recrutement en quelques secondes.

Merci de prendre 1 minute pour répondre à notre micro-sondage : {{applicationsUrl}}

Bien cordialement,
L'équipe recrutement`,
  },
  offer_expiry_reminder: {
    subject: "Votre offre expire demain — {{jobTitle}}",
    body: `Bonjour {{firstName}},

La lettre d'offre pour le poste « {{jobTitle}} »{{companyName}} expire demain.

Si vous souhaitez la consulter ou la conserver, cliquez sur le lien ci-dessous :
{{offerLetterUrl}}

Bien cordialement,
L'équipe recrutement`,
  },
  interview_reminder_24h: {
    subject: "Rappel : entretien demain — {{interviewTitle}}",
    body: `Bonjour {{firstName}},

Rappel : vous avez un entretien prévu demain.

{{interviewTitle}}
Date et heure : {{scheduledAt}}{{meetingUrlPhrase}}

{{dashboardUrl}}

Bien cordialement,
L'équipe recrutement`,
  },
  interview_reminder_1h: {
    subject: "Rappel : entretien dans 1 heure — {{interviewTitle}}",
    body: `Bonjour {{firstName}},

Rappel : votre entretien « {{interviewTitle}} » est prévu dans environ 1 heure ({{scheduledAt}}).{{meetingUrlPhrase}}

{{dashboardUrl}}

Bien cordialement,
L'équipe recrutement`,
  },
};

export type TemplateVars = {
  firstName: string;
  jobTitle?: string;
  companyName?: string;
  stage?: string;
  stageLabel?: string;
  applicationsUrl?: string;
  offerLetterUrl?: string;
  interviewTitle?: string;
  scheduledAt?: string;
  meetingUrlPhrase?: string;
  dashboardUrl?: string;
};

export function renderCandidateEmail(
  type: TemplateType,
  vars: TemplateVars
): { subject: string; html: string; text: string } {
  const t = DEFAULT_TEMPLATES[type];
  const companyPhrase = vars.companyName?.trim()
    ? ` chez ${vars.companyName.trim()}`
    : "";
  const allVars: Record<string, string> = {
    firstName: vars.firstName || "Candidat",
    jobTitle: vars.jobTitle || "Offre",
    companyName: companyPhrase,
    stage: vars.stage ?? "",
    stageLabel: vars.stageLabel ?? vars.stage ?? "",
    applicationsUrl: vars.applicationsUrl ?? "",
    offerLetterUrl: vars.offerLetterUrl ?? "",
    interviewTitle: vars.interviewTitle ?? "Entretien",
    scheduledAt: vars.scheduledAt ?? "",
    meetingUrlPhrase: vars.meetingUrlPhrase ?? "",
    dashboardUrl: vars.dashboardUrl ?? "",
  };
  const subject = replaceVars(t.subject, allVars);
  const body = replaceVars(t.body, allVars);
  const html = body.replace(/\n/g, "<br>\n");
  return { subject, html, text: body };
}

export function getStageLabel(stage: string): string {
  return STAGE_LABELS[stage] ?? stage;
}
