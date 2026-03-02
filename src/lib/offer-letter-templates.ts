/**
 * Default offer letter templates by type (CDI, CDD, Stage, Alternance).
 * Placeholders: {{firstName}}, {{lastName}}, {{jobTitle}}, {{companyName}}, {{salary}}, {{startDate}}
 */

export type OfferLetterTemplateType = "cdi" | "cdd" | "stage" | "alternance";

export type OfferLetterTemplate = {
  id: OfferLetterTemplateType;
  label: string;
  body: string;
};

export const OFFER_LETTER_TEMPLATES: OfferLetterTemplate[] = [
  {
    id: "cdi",
    label: "CDI",
    body: `<p>Madame, Monsieur,</p>
<p>Nous avons le plaisir de vous confirmer notre décision de vous recruter en qualité de <strong>{{jobTitle}}</strong> au sein de {{companyName}}.</p>
<p>Votre contrat à durée indéterminée (CDI) prendra effet le <strong>{{startDate}}</strong>. La rémunération proposée est de <strong>{{salary}}</strong>.</p>
<p>Nous vous prions d'agréer, Madame, Monsieur, l'expression de nos salutations distinguées.</p>`,
  },
  {
    id: "cdd",
    label: "CDD",
    body: `<p>Madame, Monsieur,</p>
<p>Nous avons le plaisir de vous proposer un contrat à durée déterminée (CDD) pour le poste de <strong>{{jobTitle}}</strong> au sein de {{companyName}}.</p>
<p>La prise de fonction est prévue le <strong>{{startDate}}</strong>. La rémunération proposée est de <strong>{{salary}}</strong>.</p>
<p>Nous vous prions d'agréer, Madame, Monsieur, l'expression de nos salutations distinguées.</p>`,
  },
  {
    id: "stage",
    label: "Stage",
    body: `<p>Madame, Monsieur,</p>
<p>Nous avons le plaisir de vous proposer une convention de stage pour le poste de <strong>{{jobTitle}}</strong> au sein de {{companyName}}.</p>
<p>La date de début du stage est fixée au <strong>{{startDate}}</strong>. La gratification sera conforme à la réglementation en vigueur ({{salary}}).</p>
<p>Nous vous prions d'agréer, Madame, Monsieur, l'expression de nos salutations distinguées.</p>`,
  },
  {
    id: "alternance",
    label: "Alternance",
    body: `<p>Madame, Monsieur,</p>
<p>Nous avons le plaisir de vous proposer un contrat en alternance pour le poste de <strong>{{jobTitle}}</strong> au sein de {{companyName}}.</p>
<p>La prise de fonction est prévue le <strong>{{startDate}}</strong>. La rémunération sera celle prévue par la convention collective pour les contrats d'alternance ({{salary}}).</p>
<p>Nous vous prions d'agréer, Madame, Monsieur, l'expression de nos salutations distinguées.</p>`,
  },
];

const PLACEHOLDERS = [
  "firstName",
  "lastName",
  "jobTitle",
  "companyName",
  "salary",
  "startDate",
] as const;

export function replaceOfferLetterPlaceholders(
  body: string,
  vars: {
    firstName?: string;
    lastName?: string;
    jobTitle?: string;
    companyName?: string;
    salary?: string;
    startDate?: string;
  }
): string {
  let out = body;
  for (const key of PLACEHOLDERS) {
    const value = vars[key] ?? "";
    out = out.replace(new RegExp(`\\{\\{${key}\\}\\}`, "g"), value);
  }
  return out;
}
