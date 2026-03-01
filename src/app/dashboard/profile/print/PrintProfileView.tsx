"use client";

type Profile = {
  firstName: string;
  lastName: string;
  currentTitle: string | null;
  location: string | null;
  yearsOfExperience: number | null;
  professionalSummary: string | null;
  skills: { skill: { id: string; name: string } }[];
  experiences: { id: string; position: string; companyName: string; startDate: string; endDate: string | null; isCurrent: boolean; description: string | null }[];
  education: { id: string; institutionName: string; degree: string | null }[];
  certifications: { id: string; name: string; issuingOrganization: string | null }[];
  projects: { id: string; name: string; description: string | null; projectUrl: string | null; githubUrl: string | null }[];
  languages?: { id: string; language: { name: string }; proficiencyLevel: string | null }[];
};

export function PrintProfileView({ profile }: { profile: Profile }) {
  const formatDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString("fr-FR", { month: "short", year: "numeric" }) : "";

  return (
    <>
      <div className="mb-6 flex items-center justify-between print:hidden">
        <p className="text-sm text-gray-500">
          Utilisez le bouton ci-dessous ou Ctrl+P (Cmd+P sur Mac) pour imprimer ou enregistrer en PDF.
        </p>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
        >
          Imprimer / Enregistrer en PDF
        </button>
      </div>

      <div className="print:block">
        <h1 className="text-2xl font-bold tracking-tight">
          {profile.firstName} {profile.lastName}
        </h1>
        {profile.currentTitle && <p className="mt-1 text-gray-600">{profile.currentTitle}</p>}
        {profile.location && <p className="mt-1 text-sm text-gray-600">{profile.location}</p>}
        {profile.yearsOfExperience != null && (
          <p className="text-sm text-gray-600">
            {profile.yearsOfExperience} an{profile.yearsOfExperience > 1 ? "s" : ""} d&apos;expérience
          </p>
        )}

        {profile.professionalSummary && (
          <section className="mt-6">
            <h2 className="text-lg font-semibold border-b border-gray-200 pb-1">Résumé</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{profile.professionalSummary}</p>
          </section>
        )}

        {profile.skills?.length ? (
          <section className="mt-6">
            <h2 className="text-lg font-semibold border-b border-gray-200 pb-1">Compétences</h2>
            <p className="mt-2 text-sm">
              {profile.skills.map((cs) => cs.skill.name).join(", ")}
            </p>
          </section>
        ) : null}

        {profile.experiences?.length ? (
          <section className="mt-6">
            <h2 className="text-lg font-semibold border-b border-gray-200 pb-1">Expérience</h2>
            <ul className="mt-2 space-y-3">
              {profile.experiences.map((exp) => (
                <li key={exp.id} className="text-sm">
                  <p className="font-medium">{exp.position} — {exp.companyName}</p>
                  <p className="text-gray-600">
                    {formatDate(exp.startDate)} — {exp.isCurrent ? "Aujourd'hui" : formatDate(exp.endDate)}
                  </p>
                  {exp.description && <p className="mt-1 text-gray-700">{exp.description}</p>}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {profile.education?.length ? (
          <section className="mt-6">
            <h2 className="text-lg font-semibold border-b border-gray-200 pb-1">Formation</h2>
            <ul className="mt-2 space-y-2">
              {profile.education.map((edu) => (
                <li key={edu.id} className="text-sm">
                  <p className="font-medium">{edu.institutionName}</p>
                  {edu.degree && <p className="text-gray-600">{edu.degree}</p>}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {profile.certifications?.length ? (
          <section className="mt-6">
            <h2 className="text-lg font-semibold border-b border-gray-200 pb-1">Certifications</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {profile.certifications.map((c) => (
                <li key={c.id}>{c.name}{c.issuingOrganization ? ` — ${c.issuingOrganization}` : ""}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {profile.languages?.length ? (
          <section className="mt-6">
            <h2 className="text-lg font-semibold border-b border-gray-200 pb-1">Langues</h2>
            <p className="mt-2 text-sm">{profile.languages.map((cl) => cl.language.name + (cl.proficiencyLevel ? ` (${cl.proficiencyLevel})` : "")).join(", ")}</p>
          </section>
        ) : null}

        {profile.projects?.length ? (
          <section className="mt-6">
            <h2 className="text-lg font-semibold border-b border-gray-200 pb-1">Projets</h2>
            <ul className="mt-2 space-y-2 text-sm">
              {profile.projects.map((p) => (
                <li key={p.id}>
                  <p className="font-medium">{p.name}</p>
                  {p.description && <p className="text-gray-600">{p.description}</p>}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </>
  );
}
