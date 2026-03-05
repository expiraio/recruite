/**
 * Default email templates for candidate communication.
 * Placeholders: {{firstName}}, {{jobTitle}}, {{companyName}}, {{stage}}, {{stageLabel}},
 * {{applicationsUrl}}, {{offerLetterUrl}}, {{interviewTitle}}, {{scheduledAt}},
 * {{meetingUrlPhrase}}, {{dashboardUrl}}.
 */

const STAGE_LABELS: Record<string, string> = {
  viewed: "En cours d'examen",
  shortlisted: "Présélectionné",
  interview: "Entretien",
  offer: "Offre",
  hired: "Embauché",
  rejected: "Refusé",
};

const EMAIL_FOOTER = "\n\n—\nCet e-mail a été envoyé via la plateforme CVthèque.";

function replaceVars(text: string, vars: Record<string, string>): string {
  let out = text;
  for (const [key, value] of Object.entries(vars)) {
    out = out.replace(new RegExp(`\\{\\{${key}\\}\\}`, "g"), value ?? "");
  }
  return out;
}

/** Turn URLs in text into clickable links (for HTML). */
function linkify(html: string): string {
  return html.replace(
    /(https?:\/\/[^\s<]+)/g,
    '<a href="$1" style="color:#2563eb;text-decoration:underline;">$1</a>'
  );
}

/** Wrap body in a simple responsive email layout. */
function wrapEmailHtml(bodyHtml: string): string {
  const inner = bodyHtml.replace(/\n/g, "");
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:16px;line-height:1.6;color:#1f2937;background:#f3f4f6;">
  <div style="max-width:600px;margin:0 auto;padding:24px 16px;">
    <div style="background:#ffffff;border-radius:8px;padding:32px 24px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
      <div style="margin:0;">${inner}</div>
    </div>
    <p style="margin:16px 0 0 0;font-size:12px;color:#6b7280;">Cet e-mail a été envoyé via la plateforme CVthèque.</p>
  </div>
</body>
</html>`;
}

export type TemplateType =
  | "application_received"
  | "stage_change"
  | "rejection"
  | "nps_after_hire_reminder"
  | "offer_expiry_reminder"
  | "interview_reminder_24h"
  | "interview_reminder_1h";

const DEFAULT_TEMPLATES: Record<
  TemplateType,
  { subject: string; body: string }
> = {
  application_received: {
    subject: "Candidature reçue — {{jobTitle}}",
    body: `Bonjour {{firstName}},

Votre candidature pour le poste « {{jobTitle}} »{{companyName}} a bien été enregistrée.

Prochaines étapes :
• Votre dossier sera examiné par notre équipe.
• Nous vous recontacterons sous 7 à 10 jours en cas de suite favorable.

Vous pouvez suivre l'état de vos candidatures à tout moment depuis votre espace candidat.`,
  },
  stage_change: {
    subject: "Mise à jour : {{stageLabel}} — {{jobTitle}}",
    body: `Bonjour {{firstName}},

Votre candidature pour le poste « {{jobTitle}} »{{companyName}} évolue.

Nouvelle étape : {{stageLabel}}

Nous vous recontacterons très prochainement pour la suite (convocation, précisions ou prochaine étape).`,
  },
  rejection: {
    subject: "Candidature — {{jobTitle}}",
    body: `Bonjour {{firstName}},

Après examen attentif de votre candidature pour le poste « {{jobTitle}} »{{companyName}}, nous ne sommes malheureusement pas en mesure de donner suite favorable à ce stade.

Nous vous remercions pour l'intérêt que vous nous avez porté et vous souhaitons plein succès dans vos recherches.

Votre avis compte : en 1 clic depuis votre espace candidat, vous pouvez nous dire comment s'est passée votre expérience — cela nous aide à nous améliorer.
{{applicationsUrl}}`,
  },
  nps_after_hire_reminder: {
    subject: "En 1 min, donnez-nous votre avis — {{jobTitle}}",
    body: `Bonjour {{firstName}},

Vous avez rejoint l'équipe il y a environ un mois pour le poste « {{jobTitle}} »{{companyName}}. Pour améliorer l'expérience des futurs candidats, nous aimerions recueillir votre avis sur votre parcours de recrutement.

Répondre au micro-sondage (environ 1 minute) :
{{applicationsUrl}}

Merci pour votre retour.`,
  },
  offer_expiry_reminder: {
    subject: "À faire : votre offre expire demain — {{jobTitle}}",
    body: `Bonjour {{firstName}},

La lettre d'offre pour le poste « {{jobTitle}} »{{companyName}} expire demain.

Pour la consulter ou l'accepter, utilisez le lien ci-dessous :
{{offerLetterUrl}}

À très vite.`,
  },
  interview_reminder_24h: {
    subject: "Rappel : entretien demain — {{interviewTitle}}",
    body: `Bonjour {{firstName}},

Rappel : vous avez un entretien prévu demain.

• Sujet : {{interviewTitle}}
• Date et heure : {{scheduledAt}}{{meetingUrlPhrase}}

Accéder à votre tableau de bord : {{dashboardUrl}}`,
  },
  interview_reminder_1h: {
    subject: "Dans 1 h : entretien — {{interviewTitle}}",
    body: `Bonjour {{firstName}},

Votre entretien « {{interviewTitle}} » est prévu dans environ 1 heure ({{scheduledAt}}).{{meetingUrlPhrase}}

Tableau de bord : {{dashboardUrl}}

Bonne chance pour votre entretien.`,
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
  const text = body + EMAIL_FOOTER;
  const bodyWithBreaks = body.replace(/\n/g, "<br>\n");
  const bodyLinked = linkify(bodyWithBreaks);
  const html = wrapEmailHtml(bodyLinked);
  return { subject, html, text };
}

export function getStageLabel(stage: string): string {
  return STAGE_LABELS[stage] ?? stage;
}
