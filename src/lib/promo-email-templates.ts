/**
 * Promotional email templates to promote the CVthèque platform.
 * Used by admin campaigns and welcome flows. Base URL from env.
 */

const baseUrl = () => process.env.NEXTAUTH_URL ?? "https://cvtheque.viridial.com";

const footer = (unsubscribeHint = true) => `
<div style="margin-top:2rem;padding-top:1rem;border-top:1px solid #eee;font-size:12px;color:#666;">
  <p>CVthèque — La plateforme qui connecte talents et recruteurs.</p>
  ${unsubscribeHint ? `<p>Vous recevez ce message car vous êtes inscrit sur CVthèque. <a href="${baseUrl()}/contact">Gérer vos préférences ou nous contacter</a>.</p>` : ""}
</div>`;

export type PromoTemplateId = "discover" | "news" | "candidates" | "recruiters" | "welcome_candidate" | "welcome_recruiter";

export const PROMO_TEMPLATES: Record<
  PromoTemplateId,
  { subject: string; html: (opts?: { firstName?: string }) => string }
> = {
  discover: {
    subject: "Découvrez la CVthèque — la plateforme qui connecte talents et recruteurs",
    html: () => `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:1rem;">
  <h1 style="color:#0f766e;font-size:1.5rem;">Bienvenue sur la CVthèque</h1>
  <p>La CVthèque est la plateforme qui simplifie le recrutement : candidats visibles, offres ciblées, suivi de candidatures et entretiens au même endroit.</p>
  <ul style="margin:1rem 0;">
    <li><strong>Pour les candidats</strong> : créez votre profil, déposez votre CV, postulez en un clic et recevez des offres qui matchent.</li>
    <li><strong>Pour les recruteurs</strong> : publiez vos offres, explorez les profils, gérez vos pipelines et embauchez plus vite.</li>
  </ul>
  <p style="margin:1.5rem 0;">
    <a href="${baseUrl()}" style="display:inline-block;background:#0f766e;color:#fff;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:600;">Découvrir la plateforme</a>
  </p>
  <p>Missions freelance, CDI, stages — tout est sur la CVthèque.</p>
  ${footer()}
</body>
</html>`,
  },

  news: {
    subject: "Les nouveautés de la CVthèque — restez à la page",
    html: () => `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:1rem;">
  <h1 style="color:#0f766e;font-size:1.5rem;">Nouveautés sur la CVthèque</h1>
  <p>Nous améliorons continuellement la plateforme pour vous. Voici ce qui a changé récemment :</p>
  <ul style="margin:1rem 0;">
    <li><strong>Missions & freelances</strong> : page dédiée aux missions, annuaire des profils ouverts aux missions, matching par compétences.</li>
    <li><strong>Offres</strong> : filtre par type de contrat (CDI, mission, stage), badge « Mission » sur les offres concernées.</li>
    <li><strong>Deals membres</strong> : offres exclusives partenaires (formation, outils, coaching) pour candidats et recruteurs.</li>
    <li><strong>Campagnes & communication</strong> : nous vous tenons informés des évolutions qui vous concernent.</li>
  </ul>
  <p style="margin:1.5rem 0;">
    <a href="${baseUrl()}" style="display:inline-block;background:#0f766e;color:#fff;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:600;">Voir la plateforme</a>
  </p>
  ${footer()}
</body>
</html>`,
  },

  candidates: {
    subject: "Candidats : boostez votre visibilité sur la CVthèque",
    html: () => `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:1rem;">
  <h1 style="color:#0f766e;font-size:1.5rem;">Mettez votre profil en avant</h1>
  <p>Sur la CVthèque, les recruteurs cherchent des profils comme le vôtre. Quelques conseils pour attirer les bonnes opportunités :</p>
  <ul style="margin:1rem 0;">
    <li>Complétez votre profil (expériences, compétences, localisation).</li>
    <li>Ajoutez votre CV à jour pour un meilleur référencement.</li>
    <li>Indiquez si vous êtes ouvert aux missions pour apparaître dans l’annuaire freelances.</li>
    <li>Consultez les offres et postulez en un clic.</li>
  </ul>
  <p style="margin:1.5rem 0;">
    <a href="${baseUrl()}/dashboard" style="display:inline-block;background:#0f766e;color:#fff;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:600;">Accéder à mon espace candidat</a>
  </p>
  <p>Bonne recherche !</p>
  ${footer()}
</body>
</html>`,
  },

  recruiters: {
    subject: "Recruteurs : trouvez vos talents sur la CVthèque",
    html: () => `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:1rem;">
  <h1 style="color:#0f766e;font-size:1.5rem;">Recrutez plus efficacement</h1>
  <p>La CVthèque centralise les profils qualifiés et les outils dont vous avez besoin :</p>
  <ul style="margin:1rem 0;">
    <li>Publiez vos offres (CDI, missions, stages) et atteignez les bons candidats.</li>
    <li>Explorez l’annuaire des freelances ouverts aux missions.</li>
    <li>Gérez vos candidatures et pipelines en un seul endroit.</li>
    <li>Planifiez vos entretiens et suivez vos recrutements.</li>
  </ul>
  <p style="margin:1.5rem 0;">
    <a href="${baseUrl()}/dashboard" style="display:inline-block;background:#0f766e;color:#fff;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:600;">Accéder à mon espace recruteur</a>
  </p>
  ${footer()}
</body>
</html>`,
  },

  welcome_candidate: {
    subject: "Bienvenue sur la CVthèque — vos prochaines étapes",
    html: (opts) => {
      const greeting = opts?.firstName ? `Bonjour ${opts.firstName},` : "Bonjour,";
      return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:1rem;">
  <h1 style="color:#0f766e;font-size:1.5rem;">Bienvenue sur la CVthèque</h1>
  <p>${greeting}</p>
  <p>Votre adresse email est vérifiée. Vous pouvez maintenant vous connecter et faire vivre votre profil :</p>
  <ul style="margin:1rem 0;">
    <li>Complétez votre profil et ajoutez votre CV.</li>
    <li>Parcourez les offres et postulez en un clic.</li>
    <li>Indiquez si vous êtes ouvert aux missions pour apparaître dans l’annuaire freelances.</li>
  </ul>
  <p style="margin:1.5rem 0;">
    <a href="${baseUrl()}/login" style="display:inline-block;background:#0f766e;color:#fff;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:600;">Se connecter</a>
  </p>
  <p>À bientôt sur la CVthèque.</p>
  ${footer(false)}
</body>
</html>`;
    },
  },

  welcome_recruiter: {
    subject: "Bienvenue sur la CVthèque — démarrez votre essai recruteur",
    html: (opts) => {
      const greeting = opts?.firstName ? `Bonjour ${opts.firstName},` : "Bonjour,";
      return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:1rem;">
  <h1 style="color:#0f766e;font-size:1.5rem;">Bienvenue sur la CVthèque</h1>
  <p>${greeting}</p>
  <p>Votre adresse email est vérifiée. Votre essai recruteur de 14 jours est actif. Prochaines étapes :</p>
  <ul style="margin:1rem 0;">
    <li>Connectez-vous et complétez les infos de votre entreprise.</li>
    <li>Publiez votre première offre et recevez des candidatures.</li>
    <li>Explorez l’annuaire des freelances si vous recrutez en mission.</li>
  </ul>
  <p style="margin:1.5rem 0;">
    <a href="${baseUrl()}/login" style="display:inline-block;background:#0f766e;color:#fff;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:600;">Se connecter</a>
  </p>
  <p>À bientôt sur la CVthèque.</p>
  ${footer(false)}
</body>
</html>`;
    },
  },
};

/** Get subject + html for a promo template (for admin campaigns). */
export function getPromoTemplate(
  id: PromoTemplateId,
  opts?: { firstName?: string }
): { subject: string; html: string } {
  const t = PROMO_TEMPLATES[id];
  if (!t) return { subject: "", html: "" };
  return {
    subject: t.subject,
    html: t.html(opts),
  };
}

/** Template ids available in the admin campaign dropdown (excludes welcome_*). */
export const ADMIN_CAMPAIGN_TEMPLATE_IDS: PromoTemplateId[] = [
  "discover",
  "news",
  "candidates",
  "recruiters",
];
