import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

/**
 * SEED — Données de démo pour tout tester
 *
 * Exécution : npx prisma db seed   (ou npm run seed)
 *
 * Comptes de connexion (mot de passe pour tous : Password123! ) :
 * - Candidat : marie.dupont@example.com (profil complet, compétences, expériences)
 * - Recruteur : sophie.recruteur@example.com (Tech Recruit), camille.recruteur@example.com (DevTalents)
 * - Admin : admin@example.com
 * - Enterprise : enterprise@example.com
 *
 * Données créées : skills, langues, pays/villes, candidats (26), recruteurs/entreprises,
 * offres publiées (40+), dont 8 offres + candidatures pour enterprise@example.com (Mes offres, notifications),
 * contributions salariales (benchmark), équipe/pre-hire sur quelques offres,
 * candidatures, connexions, notifications, deals membres, bounties.
 */

const connectionString =
  process.env.DATABASE_URL ?? "postgresql://localhost:5432/cvtheque";
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const DEFAULT_PASSWORD = "Password123!";

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

async function main() {
  const hashed = await hashPassword(DEFAULT_PASSWORD);

  // --- Skills (referential) ---
  const skillNames = [
    "JavaScript",
    "TypeScript",
    "React",
    "Node.js",
    "Python",
    "PostgreSQL",
    "AWS",
    "Docker",
    "Git",
    "REST API",
  ];
  const skills = await Promise.all(
    skillNames.map((name) =>
      prisma.skill.upsert({
        where: { name },
        create: { name },
        update: {},
      })
    )
  );

  // --- Languages (referential) ---
  const languageNames = ["Français", "Anglais", "Espagnol", "Allemand", "Italien", "Portugais", "Arabe", "Chinois", "Japonais", "Russe"];
  await Promise.all(
    languageNames.map((name) =>
      prisma.language.upsert({
        where: { name },
        create: { name },
        update: {},
      })
    )
  );

  // --- Countries & Cities (reference data for locations) ---
  const countriesData: { name: string; code: string; cities: { name: string; adminRegion?: string }[] }[] = [
    {
      name: "France",
      code: "FR",
      cities: [
        { name: "Paris", adminRegion: "Île-de-France" },
        { name: "Lyon", adminRegion: "Auvergne-Rhône-Alpes" },
        { name: "Marseille", adminRegion: "Provence-Alpes-Côte d'Azur" },
        { name: "Toulouse", adminRegion: "Occitanie" },
        { name: "Nice", adminRegion: "Provence-Alpes-Côte d'Azur" },
        { name: "Nantes", adminRegion: "Pays de la Loire" },
        { name: "Strasbourg", adminRegion: "Grand Est" },
        { name: "Montpellier", adminRegion: "Occitanie" },
        { name: "Bordeaux", adminRegion: "Nouvelle-Aquitaine" },
        { name: "Lille", adminRegion: "Hauts-de-France" },
        { name: "Rennes", adminRegion: "Bretagne" },
        { name: "Reims", adminRegion: "Grand Est" },
        { name: "Saint-Étienne", adminRegion: "Auvergne-Rhône-Alpes" },
        { name: "Toulon", adminRegion: "Provence-Alpes-Côte d'Azur" },
        { name: "Grenoble", adminRegion: "Auvergne-Rhône-Alpes" },
        { name: "Dijon", adminRegion: "Bourgogne-Franche-Comté" },
        { name: "Angers", adminRegion: "Pays de la Loire" },
        { name: "Nîmes", adminRegion: "Occitanie" },
        { name: "Villeurbanne", adminRegion: "Auvergne-Rhône-Alpes" },
        { name: "Remote", adminRegion: "Télétravail" },
      ],
    },
    {
      name: "Belgique",
      code: "BE",
      cities: [
        { name: "Bruxelles" },
        { name: "Anvers" },
        { name: "Gand" },
        { name: "Charleroi" },
        { name: "Liège" },
        { name: "Bruges" },
        { name: "Namur" },
        { name: "Louvain" },
      ],
    },
    {
      name: "Suisse",
      code: "CH",
      cities: [
        { name: "Zurich" },
        { name: "Genève" },
        { name: "Bâle" },
        { name: "Berne" },
        { name: "Lausanne" },
        { name: "Winterthour" },
        { name: "Lucerne" },
        { name: "Saint-Gall" },
      ],
    },
    {
      name: "Luxembourg",
      code: "LU",
      cities: [{ name: "Luxembourg" }, { name: "Esch-sur-Alzette" }],
    },
    {
      name: "Canada",
      code: "CA",
      cities: [
        { name: "Montréal" },
        { name: "Toronto" },
        { name: "Québec" },
        { name: "Vancouver" },
        { name: "Ottawa" },
        { name: "Calgary" },
      ],
    },
    {
      name: "Royaume-Uni",
      code: "GB",
      cities: [
        { name: "Londres" },
        { name: "Manchester" },
        { name: "Birmingham" },
        { name: "Edinburgh" },
        { name: "Bristol" },
        { name: "Leeds" },
      ],
    },
  ];

  for (const countryData of countriesData) {
    const country = await prisma.country.upsert({
      where: { code: countryData.code },
      create: { name: countryData.name, code: countryData.code },
      update: { name: countryData.name },
    });
    for (const cityData of countryData.cities) {
      await prisma.city.upsert({
        where: {
          name_countryId: { name: cityData.name, countryId: country.id },
        },
        create: {
          name: cityData.name,
          adminRegion: cityData.adminRegion ?? null,
          countryId: country.id,
        },
        update: { adminRegion: cityData.adminRegion ?? null },
      });
    }
  }

  // --- Candidates (users + profiles). Rich text for semantic search demo. ---
  const candidateData = [
    {
      email: "marie.dupont@example.com",
      firstName: "Marie",
      lastName: "Dupont",
      currentTitle: "Développeuse Full Stack",
      location: "Paris, France",
      yearsOfExperience: 5,
      professionalSummary:
        "Développeuse full stack avec 5 ans d'expérience en React et Node.js. Passionnée par les interfaces utilisateur et l'architecture scalable.",
      bio: "React, TypeScript, Node.js, APIs REST, tests unitaires. J'aime construire des produits web performants.",
    },
    {
      email: "thomas.martin@example.com",
      firstName: "Thomas",
      lastName: "Martin",
      currentTitle: "Ingénieur DevOps",
      location: "Lyon, France",
      yearsOfExperience: 7,
      professionalSummary:
        "Ingénieur DevOps, expertise Kubernetes, CI/CD et cloud (AWS/GCP). Automatisation et infrastructure as code.",
      bio: "Kubernetes, Docker, Terraform, AWS, pipelines CI/CD, monitoring. Infrastructure as code et SRE.",
    },
    {
      email: "lea.bernard@example.com",
      firstName: "Léa",
      lastName: "Bernard",
      currentTitle: "Data Engineer",
      location: "Bordeaux, France",
      yearsOfExperience: 4,
      professionalSummary:
        "Data engineer spécialisée en pipelines ETL, Spark et data lakes. Expérience en analytics et ML ops.",
      bio: "Apache Spark, Python, SQL, data lakes, ETL, machine learning ops. Big data et analytics.",
    },
    {
      email: "lucas.petit@example.com",
      firstName: "Lucas",
      lastName: "Petit",
      currentTitle: "Développeur Backend",
      location: "Toulouse, France",
      yearsOfExperience: 3,
      professionalSummary:
        "Développeur backend Java/Python. APIs, microservices et bases de données relationnelles.",
      bio: "Java, Spring Boot, Python, PostgreSQL, microservices, REST et GraphQL. Passionné par les systèmes distribués.",
    },
    {
      email: "julie.rousseau@example.com",
      firstName: "Julie",
      lastName: "Rousseau",
      currentTitle: "Lead Frontend",
      location: "Nantes, France",
      yearsOfExperience: 6,
      professionalSummary:
        "Lead frontend React/Vue. Design systems, accessibilité et performance. Expérience en équipes distribuées.",
      bio: "React, Vue.js, design systems, accessibilité WCAG, performance web. Lead technique frontend.",
    },
    {
      email: "antoine.laurent@example.com",
      firstName: "Antoine",
      lastName: "Laurent",
      currentTitle: "CTO / Tech Lead",
      location: "Paris, France",
      yearsOfExperience: 10,
      professionalSummary:
        "CTO et tech lead. Architecture logicielle, recrutement tech et scaling d'équipes. Full stack avec focus backend.",
      bio: "Architecture logicielle, recrutement tech, scaling équipes. Full stack, Node.js, PostgreSQL, cloud.",
    },
  ];

  // Extra candidates for pagination (20 more = 26 total, 2+ pages at 20/page)
  const cities = ["Paris", "Lyon", "Marseille", "Toulouse", "Nantes", "Strasbourg", "Montpellier", "Bordeaux", "Lille", "Rennes"];
  const titles = ["Développeur Full Stack", "Développeur Backend", "Développeur Frontend", "Data Engineer", "DevOps Engineer", "Tech Lead", "Ingénieur QA", "Product Manager tech"];
  for (let i = 0; i < 20; i++) {
    const city = cities[i % cities.length];
    const title = titles[i % titles.length];
    candidateData.push({
      email: `candidat.pagination.${i + 1}@example.com`,
      firstName: `Prénom${i + 1}`,
      lastName: `Nom${i + 1}`,
      currentTitle: title,
      location: `${city}, France`,
      yearsOfExperience: 2 + (i % 8),
      professionalSummary: `Profil tech pour test pagination. ${title} avec expérience en équipe agile.`,
      bio: "Compétences variées pour démo.",
    });
  }

  for (const c of candidateData) {
    const user = await prisma.user.upsert({
      where: { email: c.email.toLowerCase() },
      create: {
        email: c.email.toLowerCase(),
        passwordHash: hashed,
        role: "candidate",
      },
      update: {},
    });

    await prisma.candidateProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        firstName: c.firstName,
        lastName: c.lastName,
        currentTitle: c.currentTitle,
        location: c.location,
        yearsOfExperience: c.yearsOfExperience,
        professionalSummary: c.professionalSummary,
        bio: "bio" in c ? (c as { bio?: string }).bio : null,
        availability: "one_month",
        workMode: "hybrid",
        profileCompleteness: 70 + Math.floor(Math.random() * 25),
        status: "active",
        ...(candidateData.indexOf(c) < 4 ? {
          workStyle: "team" as const,
          workEnvironment: "balanced" as const,
          autonomyNeed: "balanced" as const,
          workPace: "balanced" as const,
        } : {}),
      },
      update: {
        firstName: c.firstName,
        lastName: c.lastName,
        currentTitle: c.currentTitle,
        location: c.location,
        yearsOfExperience: c.yearsOfExperience,
        professionalSummary: c.professionalSummary,
        ...("bio" in c && { bio: (c as { bio?: string }).bio }),
      },
    });
  }

  // Attach some skills to candidates
  const candidates = await prisma.candidateProfile.findMany({
    where: { status: "active" },
  });
  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    const numSkills = 3 + (i % 4);
    const skillsToAttach = skills.slice(0, numSkills);
    for (const skill of skillsToAttach) {
      await prisma.candidateSkill.upsert({
        where: {
          candidateId_skillId: { candidateId: candidate.id, skillId: skill.id },
        },
        create: {
          candidateId: candidate.id,
          skillId: skill.id,
          proficiencyLevel: "advanced",
        },
        update: {},
      });
    }
  }

  // Generate embeddings for seeded candidates (if Ollama embed is enabled)
  try {
    const { generateAndStoreEmbedding } = await import("@/lib/embedding-service");
    for (const p of candidates) {
      const r = await generateAndStoreEmbedding(p.id);
      if (r.ok) console.log("  Embedding:", p.id.slice(0, 8) + "...");
    }
  } catch {
    console.log("  Embeddings skipped (OLLAMA_BASE_URL not set or Ollama not running).");
  }

  // --- Recruiter companies ---
  let company1 = await prisma.recruiterCompany.findFirst({
    where: { companyName: "Tech Recruit SAS" },
  });
  if (!company1) {
    company1 = await prisma.recruiterCompany.create({
      data: {
        companyName: "Tech Recruit SAS",
        companyWebsite: "https://techrecruit.example.com",
        industry: "Recrutement",
        address: "Paris, France",
        description:
          "Cabinet de recrutement spécialisé tech et digital. Nous accompagnons les scale-ups et grands groupes dans leurs recrutements développeurs, DevOps et data.",
      },
    });
  } else {
    await prisma.recruiterCompany.update({
      where: { id: company1.id },
      data: {
        description:
          "Cabinet de recrutement spécialisé tech et digital. Nous accompagnons les scale-ups et grands groupes dans leurs recrutements développeurs, DevOps et data.",
      },
    });
  }

  let company2 = await prisma.recruiterCompany.findFirst({
    where: { companyName: "DevTalents" },
  });
  if (!company2) {
    company2 = await prisma.recruiterCompany.create({
      data: {
        companyName: "DevTalents",
        companyWebsite: "https://devtalents.example.com",
        industry: "IT & Services",
        address: "Lyon, France",
        description:
          "Plateforme de mise en relation candidats tech et entreprises. Missions, CDI et freelance dans toute la France.",
      },
    });
  } else {
    await prisma.recruiterCompany.update({
      where: { id: company2.id },
      data: {
        description:
          "Plateforme de mise en relation candidats tech et entreprises. Missions, CDI et freelance dans toute la France.",
      },
    });
  }

  let company3 = await prisma.recruiterCompany.findFirst({
    where: { companyName: "DataCorp Solutions" },
  });
  if (!company3) {
    company3 = await prisma.recruiterCompany.create({
      data: {
        companyName: "DataCorp Solutions",
        companyWebsite: "https://datacorp.example.com",
        industry: "Data & Analytics",
        address: "Bordeaux, France",
        description:
          "Editeur SaaS data et analytics. Nous recrutons des data engineers, ML engineers et analystes pour nos équipes produit.",
      },
    });
  }

  let companyEnterprise = await prisma.recruiterCompany.findFirst({
    where: { companyName: "Enterprise Demo Corp" },
  });
  if (!companyEnterprise) {
    companyEnterprise = await prisma.recruiterCompany.create({
      data: {
        companyName: "Enterprise Demo Corp",
        companyWebsite: "https://enterprise-demo.example.com",
        industry: "IT & Services",
        address: "Paris, France",
        description: "Compte démo Plan Enterprise — API, SSO, support dédié, révélations illimitées.",
      },
    });
  }

  // --- Recruiters (users + profiles) ---
  const recruiterData: Array<{
    email: string;
    firstName: string;
    lastName: string;
    position: string;
    companyId: string;
    plan?: "starter" | "enterprise";
  }> = [
    {
      email: "sophie.recruteur@example.com",
      firstName: "Sophie",
      lastName: "Durand",
      position: "Responsable recrutement",
      companyId: company1.id,
    },
    {
      email: "pierre.recruteur@example.com",
      firstName: "Pierre",
      lastName: "Lefebvre",
      position: "Talent Acquisition",
      companyId: company1.id,
    },
    {
      email: "camille.recruteur@example.com",
      firstName: "Camille",
      lastName: "Moreau",
      position: "Recruteur tech",
      companyId: company2.id,
    },
    {
      email: "nicolas.recruteur@example.com",
      firstName: "Nicolas",
      lastName: "Girard",
      position: "Head of Talent",
      companyId: company2.id,
    },
    {
      email: "helene.recruteur@example.com",
      firstName: "Hélène",
      lastName: "Faure",
      position: "Recruteuse Data & Analytics",
      companyId: company3.id,
    },
    {
      email: "enterprise@example.com",
      firstName: "Enterprise",
      lastName: "Demo",
      position: "Account Manager",
      companyId: companyEnterprise.id,
      plan: "enterprise",
    },
  ];

  const recruiterProfiles: { id: string; userId: string; companyId: string }[] = [];
  for (const r of recruiterData) {
    const user = await prisma.user.upsert({
      where: { email: r.email.toLowerCase() },
      create: {
        email: r.email.toLowerCase(),
        passwordHash: hashed,
        role: "recruiter",
      },
      update: {},
    });

    const isEnterprise = r.plan === "enterprise";
    const subscriptionPlan = isEnterprise ? "enterprise" : "starter";
    const subscriptionStatus = isEnterprise ? "active" : "trial";
    const subscriptionEndDate = new Date(
      Date.now() + (isEnterprise ? 365 : 14) * 24 * 60 * 60 * 1000
    );
    const monthlyContactLimit = isEnterprise ? 999 : undefined;

    const profile = await prisma.recruiterProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        firstName: r.firstName,
        lastName: r.lastName,
        position: r.position,
        companyId: r.companyId,
        subscriptionStatus,
        subscriptionPlan,
        subscriptionStartDate: new Date(),
        subscriptionEndDate,
        ...(isEnterprise ? { monthlyContactLimit: 999 } : {}),
      },
      update: {
        firstName: r.firstName,
        lastName: r.lastName,
        position: r.position,
        companyId: r.companyId,
        ...(isEnterprise
          ? {
              subscriptionPlan: "enterprise",
              subscriptionStatus: "active",
              subscriptionEndDate,
              monthlyContactLimit: 999,
            }
          : {}),
      },
    });
    if (profile.companyId) recruiterProfiles.push({ id: profile.id, userId: profile.userId, companyId: profile.companyId });
  }

  // --- Admin user (no candidate/recruiter profile) ---
  await prisma.user.upsert({
    where: { email: "admin@example.com" },
    create: {
      email: "admin@example.com",
      passwordHash: hashed,
      role: "admin",
    },
    update: {},
  });

  // --- Job offers (recruiters post, some published) ---
  const recruiter1 = recruiterProfiles[0];
  const recruiter2 = recruiterProfiles[2];
  if (recruiter1) {
    await prisma.jobOffer.upsert({
      where: { id: "seed-offer-1" },
      create: {
        id: "seed-offer-1",
        recruiterId: recruiter1.id,
        companyId: recruiter1.companyId,
        title: "Développeur Full Stack React / Node",
        description: "Nous recherchons un développeur full stack pour rejoindre notre équipe produit. Missions : développement de nouvelles fonctionnalités, revues de code, participation à la conception technique.",
        city: "Paris",
        location: "Paris, télétravail partiel",
        employmentType: "full_time",
        seniority: "mid_senior",
        workMode: "hybrid",
        skillsKeywords: "React, TypeScript, Node.js, JavaScript, REST API",
        salaryMin: 45,
        salaryMax: 60,
        benefits: "Télétravail 2 j/semaine, CE, mutuelle, tickets restau",
        workStyle: "team",
        workEnvironment: "structured",
        autonomyNeed: "balanced",
        workPace: "balanced",
        status: "published",
        publishedAt: new Date(),
        scout: true,
      },
      update: { skillsKeywords: "React, TypeScript, Node.js, JavaScript, REST API", workMode: "hybrid", city: "Paris", salaryMin: 45, salaryMax: 60, benefits: "Télétravail 2 j/semaine, CE, mutuelle, tickets restau", workStyle: "team", workEnvironment: "structured", autonomyNeed: "balanced", workPace: "balanced", scout: true },
    });
    await prisma.jobOffer.upsert({
      where: { id: "seed-offer-2" },
      create: {
        id: "seed-offer-2",
        recruiterId: recruiter1.id,
        companyId: recruiter1.companyId,
        title: "Ingénieur DevOps",
        description: "Poste en CDI pour renforcer notre plateforme cloud et nos pipelines CI/CD. Stack : Kubernetes, Terraform, AWS.",
        location: "Lyon ou remote",
        employmentType: "full_time",
        seniority: "associate",
        workMode: "remote",
        skillsKeywords: "Kubernetes, Terraform, AWS, Docker, CI/CD",
        status: "published",
        publishedAt: new Date(),
      },
      update: { skillsKeywords: "Kubernetes, Terraform, AWS, Docker, CI/CD", workMode: "remote" },
    });
    await prisma.jobOffer.upsert({
      where: { id: "seed-offer-3" },
      create: {
        id: "seed-offer-3",
        recruiterId: recruiter1.id,
        companyId: recruiter1.companyId,
        title: "Stage Développeur Backend",
        description: "Stage de 6 mois sur notre stack Python / PostgreSQL. Encadrement par un lead dev.",
        location: "Paris",
        employmentType: "internship",
        seniority: "internship",
        skillsKeywords: "Python, PostgreSQL, Git",
        status: "draft",
      },
      update: { skillsKeywords: "Python, PostgreSQL, Git" },
    });
  }
  if (recruiter2) {
    await prisma.jobOffer.upsert({
      where: { id: "seed-offer-4" },
      create: {
        id: "seed-offer-4",
        recruiterId: recruiter2.id,
        companyId: recruiter2.companyId,
        title: "Data Engineer",
        description: "Rejoignez notre équipe data : conception de pipelines ETL, data lakes, collaboration avec les data scientists.",
        city: "Bordeaux",
        location: "Bordeaux, hybride",
        employmentType: "full_time",
        seniority: "mid_senior",
        workMode: "hybrid",
        skillsKeywords: "Python, SQL, Apache Spark, ETL, data lakes",
        salaryMin: 48,
        salaryMax: 62,
        benefits: "Hybride 3 j/semaine, formation continue",
        workStyle: "team",
        workEnvironment: "balanced",
        autonomyNeed: "high",
        workPace: "balanced",
        status: "published",
        publishedAt: new Date(),
        scout: true,
      },
      update: { skillsKeywords: "Python, SQL, Apache Spark, ETL, data lakes", workMode: "hybrid", city: "Bordeaux", salaryMin: 48, salaryMax: 62, benefits: "Hybride 3 j/semaine, formation continue", workStyle: "team", workEnvironment: "balanced", autonomyNeed: "high", workPace: "balanced", scout: true },
    });
  }
  const recruiter3 = recruiterProfiles[4]; // Hélène (DataCorp)
  if (recruiter3) {
    await prisma.jobOffer.upsert({
      where: { id: "seed-offer-5" },
      create: {
        id: "seed-offer-5",
        recruiterId: recruiter3.id,
        companyId: recruiter3.companyId,
        title: "ML Engineer",
        description: "DataCorp recrute un ML Engineer pour nos produits de recommandation et de scoring. Stack : Python, TensorFlow, MLflow, feature stores.",
        location: "Bordeaux ou full remote",
        employmentType: "full_time",
        seniority: "mid_senior",
        workMode: "remote",
        skillsKeywords: "Python, TensorFlow, MLflow, machine learning",
        status: "published",
        publishedAt: new Date(),
      },
      update: { skillsKeywords: "Python, TensorFlow, MLflow, machine learning", workMode: "remote" },
    });
  }
  const recruiterPierre = recruiterProfiles[1]; // Pierre (Tech Recruit)
  if (recruiterPierre) {
    await prisma.jobOffer.upsert({
      where: { id: "seed-offer-6" },
      create: {
        id: "seed-offer-6",
        recruiterId: recruiterPierre.id,
        companyId: recruiterPierre.companyId,
        title: "Développeur Backend Java / Spring",
        description: "CDI pour renforcer notre équipe backend. Missions : APIs, microservices, évolution du socle technique. Expérience Spring Boot appréciée.",
        location: "Paris ou Lyon, hybride",
        employmentType: "full_time",
        seniority: "associate",
        workMode: "hybrid",
        skillsKeywords: "Java, Spring Boot, PostgreSQL, microservices, REST",
        status: "published",
        publishedAt: new Date(),
        scout: true,
      },
      update: { skillsKeywords: "Java, Spring Boot, PostgreSQL, microservices, REST", workMode: "hybrid", scout: true },
    });
    await prisma.jobOffer.upsert({
      where: { id: "seed-offer-7" },
      create: {
        id: "seed-offer-7",
        recruiterId: recruiterPierre.id,
        companyId: recruiterPierre.companyId,
        title: "QA Engineer / Test automation",
        description: "Poste QA pour construire et maintenir notre stratégie de tests (E2E, intégration). Stack : Playwright, Jest, CI/CD.",
        location: "Télétravail",
        employmentType: "full_time",
        seniority: "mid_senior",
        skillsKeywords: "Playwright, Jest, CI/CD, tests E2E",
        status: "draft",
      },
      update: { skillsKeywords: "Playwright, Jest, CI/CD, tests E2E" },
    });
  }
  const recruiterNicolas = recruiterProfiles[3]; // Nicolas (DevTalents)
  if (recruiterNicolas) {
    await prisma.jobOffer.upsert({
      where: { id: "seed-offer-8" },
      create: {
        id: "seed-offer-8",
        recruiterId: recruiterNicolas.id,
        companyId: recruiterNicolas.companyId,
        title: "Lead Frontend React",
        description: "Lead technique frontend pour une équipe de 4 développeurs. Design systems, roadmap technique, mentoring.",
        location: "Lyon, Nantes ou remote",
        employmentType: "full_time",
        seniority: "mid_senior",
        workMode: "remote",
        skillsKeywords: "React, TypeScript, design systems, Vue.js",
        status: "published",
        publishedAt: new Date(),
        scout: true,
      },
      update: { skillsKeywords: "React, TypeScript, design systems, Vue.js", workMode: "remote", scout: true },
    });
    // Offres supplémentaires pour le baromètre compétences
    await prisma.jobOffer.upsert({
      where: { id: "seed-offer-9" },
      create: {
        id: "seed-offer-9",
        recruiterId: recruiterNicolas.id,
        companyId: recruiterNicolas.companyId,
        title: "Développeur React / Next.js",
        description: "CDI pour une scale-up. Stack : React, Next.js, TypeScript, Tailwind.",
        location: "Nantes, hybride",
        employmentType: "full_time",
        seniority: "associate",
        workMode: "hybrid",
        skillsKeywords: "React, Next.js, TypeScript, JavaScript, Tailwind",
        status: "published",
        publishedAt: new Date(),
      },
      update: { skillsKeywords: "React, Next.js, TypeScript, JavaScript, Tailwind", workMode: "hybrid" },
    });
  }
  if (recruiter1) {
    await prisma.jobOffer.upsert({
      where: { id: "seed-offer-10" },
      create: {
        id: "seed-offer-10",
        recruiterId: recruiter1.id,
        companyId: recruiter1.companyId,
        title: "Développeur Frontend Vue / React",
        description: "Poste frontend sur applications métier. Vue.js ou React, bon niveau JavaScript/TypeScript.",
        location: "Paris, télétravail partiel",
        employmentType: "full_time",
        seniority: "mid_senior",
        workMode: "hybrid",
        skillsKeywords: "Vue.js, React, JavaScript, TypeScript, CSS",
        status: "published",
        publishedAt: new Date(),
      },
      update: { skillsKeywords: "Vue.js, React, JavaScript, TypeScript, CSS", workMode: "hybrid" },
    });
    await prisma.jobOffer.upsert({
      where: { id: "seed-offer-11" },
      create: {
        id: "seed-offer-11",
        recruiterId: recruiter1.id,
        companyId: recruiter1.companyId,
        title: "Backend Python / Django",
        description: "Renfort équipe backend. APIs REST, bases de données, bonnes pratiques.",
        location: "Lyon",
        employmentType: "full_time",
        seniority: "associate",
        workMode: "onsite",
        skillsKeywords: "Python, Django, PostgreSQL, REST API, Git",
        status: "published",
        publishedAt: new Date(),
      },
      update: { skillsKeywords: "Python, Django, PostgreSQL, REST API, Git", workMode: "onsite" },
    });
  }

  // --- Job offers for enterprise@example.com (so the account has offers and applications to view) ---
  const recruiterEnterprise = recruiterProfiles[5];
  if (recruiterEnterprise) {
    const entOffers = [
      { id: "seed-offer-ent-1", title: "Développeur Full Stack React / Node", location: "Paris, télétravail partiel", status: "published" as const, skills: "React, TypeScript, Node.js" },
      { id: "seed-offer-ent-2", title: "Ingénieur DevOps / SRE", location: "Lyon ou remote", status: "published" as const, skills: "Kubernetes, AWS, Terraform" },
      { id: "seed-offer-ent-3", title: "Data Engineer", location: "Paris, hybride", status: "published" as const, skills: "Python, SQL, Spark" },
      { id: "seed-offer-ent-4", title: "Lead Technique Frontend", location: "Bordeaux", status: "published" as const, skills: "React, TypeScript, design systems" },
      { id: "seed-offer-ent-5", title: "Backend Java / Spring", location: "Paris ou Nantes", status: "published" as const, skills: "Java, Spring Boot, PostgreSQL" },
      { id: "seed-offer-ent-6", title: "Product Manager technique", location: "Paris, télétravail", status: "draft" as const, skills: "Product, Agile, Roadmap" },
      { id: "seed-offer-ent-7", title: "Développeur Mobile React Native", location: "Remote", status: "published" as const, skills: "React Native, TypeScript" },
      { id: "seed-offer-ent-8", title: "Architecte Solutions Cloud", location: "Paris", status: "closed" as const, skills: "AWS, architecture, sécurité" },
    ];
    for (const o of entOffers) {
      await prisma.jobOffer.upsert({
        where: { id: o.id },
        create: {
          id: o.id,
          recruiterId: recruiterEnterprise.id,
          companyId: recruiterEnterprise.companyId,
          title: o.title,
          description: `Poste au sein d'Enterprise Demo Corp. ${o.title}. Missions variées, équipe à taille humaine, stack moderne.`,
          location: o.location,
          employmentType: "full_time",
          seniority: "mid_senior",
          workMode: o.location.toLowerCase().includes("remote") ? "remote" : "hybrid",
          skillsKeywords: o.skills,
          status: o.status,
          ...(o.status === "published" ? { publishedAt: new Date() } : {}),
          ...(o.status === "closed" ? { publishedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } : {}),
        },
        update: { title: o.title, location: o.location, skillsKeywords: o.skills, status: o.status },
      });
    }
  }

  // --- More published job offers for pagination (15 extra = 24 published total) ---
  const extraOfferTitles = [
    "Développeur React Senior", "Ingénieur Cloud AWS", "Data Scientist", "Mobile React Native",
    "SRE / Reliability Engineer", "Frontend Vue.js", "Backend Go", "Full Stack PHP/Symfony",
    "Scrum Master technique", "Architecte Solutions", "Développeur C# .NET", "QA Automation",
    "Product Owner tech", "Développeur Rust", "Tech Lead Backend",
  ];
  const extraLocations = ["Paris", "Lyon", "Remote", "Paris, télétravail partiel", "Lille", "Bordeaux", "Nantes", "Toulouse"];
  const extraSeniorities = ["associate", "mid_senior", "senior", "lead"] as const;
  const extraWorkModes = ["hybrid", "remote", "onsite"] as const;
  if (recruiter1) {
    for (let i = 0; i < 15; i++) {
      const id = `seed-offer-pag-${i + 1}`;
      await prisma.jobOffer.upsert({
        where: { id },
        create: {
          id,
          recruiterId: recruiter1.id,
          companyId: recruiter1.companyId,
          title: extraOfferTitles[i],
          description: `Poste pour vérifier la pagination des offres. ${extraOfferTitles[i]}. Missions variées, équipe agile.`,
          location: extraLocations[i % extraLocations.length],
          employmentType: "full_time",
          seniority: extraSeniorities[i % extraSeniorities.length],
          workMode: extraWorkModes[i % extraWorkModes.length],
          skillsKeywords: "Tech, Agile, Git",
          status: "published",
          publishedAt: new Date(Date.now() - (i + 1) * 24 * 60 * 60 * 1000),
          scout: i < 2,
        },
        update: { scout: i < 2 },
      });
    }
  }

  // --- Extra companies with one published offer each (for companies list pagination) ---
  const companyNames = [
    "ScaleUp Alpha", "DataViz Pro", "CloudNine", "FinTech Solutions", "HealthTech SAS",
    "EdTech Innov", "RetailTech", "InsurTech France", "LegalTech Hub", "MarTech Co",
    "Cybersec Pro", "GreenTech", "LogisticsTech", "HRTech", "MediaTech",
    "TravelTech", "PropTech", "AgriTech", "SportTech", "FoodTech",
  ];
  const industries = ["IT & Services", "Data & Analytics", "SaaS", "Fintech", "Health", "EdTech", "Retail", "Cybersécurité"];
  for (let i = 0; i < companyNames.length; i++) {
    const name = companyNames[i];
    let co = await prisma.recruiterCompany.findFirst({ where: { companyName: name } });
    if (!co) {
      co = await prisma.recruiterCompany.create({
        data: {
          companyName: name,
          companyWebsite: `https://${name.toLowerCase().replace(/\s/g, "")}.example.com`,
          industry: industries[i % industries.length],
          address: "France",
          description: `Entreprise de démo pour pagination annuaire. ${name}.`,
        },
      });
    }
    if (recruiter1 && co) {
      const offerId = `seed-offer-co-${i + 1}`;
      await prisma.jobOffer.upsert({
        where: { id: offerId },
        create: {
          id: offerId,
          recruiterId: recruiter1.id,
          companyId: co.id,
          title: `Poste type chez ${name}`,
          description: `Offre publiée pour afficher ${name} dans l'annuaire entreprises.`,
          location: "France",
          employmentType: "full_time",
          seniority: "mid_senior",
          workMode: "hybrid",
          skillsKeywords: "Tech",
          status: "published",
          publishedAt: new Date(),
        },
        update: {},
      });
    }
  }

  // --- Salary contributions (for salary benchmark on job detail) ---
  const salaryContributions = [
    { jobTitle: "Développeur Full Stack React / Node", location: "Paris", seniority: "mid_senior", salaryMin: 42, salaryMax: 58 },
    { jobTitle: "Développeur Full Stack React / Node", location: "Paris", seniority: "mid_senior", salaryMin: 48, salaryMax: 65 },
    { jobTitle: "Développeur Full Stack React / Node", location: "Paris, télétravail partiel", seniority: "mid_senior", salaryMin: 44, salaryMax: 59 },
    { jobTitle: "Développeur Full Stack React / Node", location: "Paris, télétravail partiel", seniority: "mid_senior", salaryMin: 47, salaryMax: 61 },
    { jobTitle: "Ingénieur DevOps", location: "Lyon", seniority: "associate", salaryMin: 45, salaryMax: 60 },
    { jobTitle: "Ingénieur DevOps", location: "Lyon", seniority: "associate", salaryMin: 52, salaryMax: 68 },
    { jobTitle: "Ingénieur DevOps", location: "Lyon ou remote", seniority: "associate", salaryMin: 48, salaryMax: 64 },
    { jobTitle: "Ingénieur DevOps", location: "Lyon ou remote", seniority: "associate", salaryMin: 51, salaryMax: 66 },
    { jobTitle: "Data Engineer", location: "Bordeaux", seniority: "mid_senior", salaryMin: 46, salaryMax: 62 },
    { jobTitle: "Data Engineer", location: "Bordeaux", seniority: "mid_senior", salaryMin: 50, salaryMax: 66 },
    { jobTitle: "Data Engineer", location: "Bordeaux, hybride", seniority: "mid_senior", salaryMin: 47, salaryMax: 63 },
    { jobTitle: "Data Engineer", location: "Bordeaux, hybride", seniority: "mid_senior", salaryMin: 49, salaryMax: 65 },
    { jobTitle: "Développeur Backend Java / Spring", location: "Paris", seniority: "associate", salaryMin: 40, salaryMax: 55 },
    { jobTitle: "Développeur Backend Java / Spring", location: "Paris", seniority: "associate", salaryMin: 44, salaryMax: 58 },
    { jobTitle: "Développeur Backend Java / Spring", location: "Paris ou Lyon, hybride", seniority: "associate", salaryMin: 42, salaryMax: 56 },
    { jobTitle: "Développeur Backend Java / Spring", location: "Paris ou Lyon, hybride", seniority: "associate", salaryMin: 45, salaryMax: 59 },
  ];
  await prisma.salaryContribution.createMany({
    data: salaryContributions,
    skipDuplicates: false,
  });

  // --- Team members & Pre-Hire mission (for job detail "équipe" and "mini-mission") ---
  const offer1ForTeam = await prisma.jobOffer.findFirst({ where: { id: "seed-offer-1" } });
  if (offer1ForTeam) {
    const existingTeam = await prisma.teamMember.findFirst({ where: { jobOfferId: offer1ForTeam.id } });
    if (!existingTeam) {
      await prisma.teamMember.createMany({
        data: [
          { jobOfferId: offer1ForTeam.id, name: "Alex Tech", role: "Tech Lead", bio: "10 ans d'expérience en produit web. Passionné par l'architecture et le mentoring.", isManager: true, displayOrder: 0 },
          { jobOfferId: offer1ForTeam.id, name: "Morgane Dev", role: "Développeuse Senior", bio: "Spécialiste React et accessibilité.", isManager: false, displayOrder: 1 },
        ],
      });
    }
    const existingMission = await prisma.preHireMission.findFirst({ where: { jobOfferId: offer1ForTeam.id } });
    if (!existingMission) {
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + 30);
      await prisma.preHireMission.create({
        data: {
          jobOfferId: offer1ForTeam.id,
          title: "Exercice technique court",
          description: "Réaliser une petite feature React (formulaire + validation). Temps estimé 2h. Code à déposer sur un repo ou à coller dans l'interface.",
          type: "code",
          estimatedHours: 2,
          rewardCents: 5000,
          deadline,
          status: "open",
        },
      });
    }
  }

  // --- Connections (recruiter -> candidate: pending + accepted + declined) ---
  const candidateProfiles = await prisma.candidateProfile.findMany({
    where: { status: "active" },
    take: 6,
    orderBy: { createdAt: "asc" },
  });
  const recruiters = await prisma.recruiterProfile.findMany({
    where: { companyId: { not: null } },
    take: 5,
    orderBy: { createdAt: "asc" },
  });
  if (recruiters.length >= 2 && candidateProfiles.length >= 3) {
    await prisma.recruiterConnection.upsert({
      where: {
        recruiterId_candidateId: { recruiterId: recruiters[0].id, candidateId: candidateProfiles[0].id },
      },
      create: {
        recruiterId: recruiters[0].id,
        candidateId: candidateProfiles[0].id,
        status: "pending",
        message: "Bonjour, votre profil nous intéresse pour un poste Full Stack.",
      },
      update: {},
    });
    await prisma.recruiterConnection.upsert({
      where: {
        recruiterId_candidateId: { recruiterId: recruiters[1].id, candidateId: candidateProfiles[1].id },
      },
      create: {
        recruiterId: recruiters[1].id,
        candidateId: candidateProfiles[1].id,
        status: "accepted",
        message: "Nous cherchons un profil DevOps.",
        respondedAt: new Date(),
      },
      update: {},
    });
    await prisma.recruiterConnection.upsert({
      where: {
        recruiterId_candidateId: { recruiterId: recruiters[0].id, candidateId: candidateProfiles[2].id },
      },
      create: {
        recruiterId: recruiters[0].id,
        candidateId: candidateProfiles[2].id,
        status: "accepted",
        respondedAt: new Date(),
      },
      update: {},
    });
    // Pierre -> Lucas (accepted)
    if (recruiters[1] && candidateProfiles[3]) {
      await prisma.recruiterConnection.upsert({
        where: {
          recruiterId_candidateId: { recruiterId: recruiters[1].id, candidateId: candidateProfiles[3].id },
        },
        create: {
          recruiterId: recruiters[1].id,
          candidateId: candidateProfiles[3].id,
          status: "accepted",
          message: "Profil backend très pertinent pour nos missions.",
          respondedAt: new Date(),
        },
        update: {},
      });
    }
    // Camille -> Marie (accepted)
    if (recruiters[2] && candidateProfiles[0]) {
      await prisma.recruiterConnection.upsert({
        where: {
          recruiterId_candidateId: { recruiterId: recruiters[2].id, candidateId: candidateProfiles[0].id },
        },
        create: {
          recruiterId: recruiters[2].id,
          candidateId: candidateProfiles[0].id,
          status: "accepted",
          message: "Votre profil Full Stack correspond à une de nos offres.",
          respondedAt: new Date(),
        },
        update: {},
      });
    }
    // Camille -> Léa (pending)
    if (recruiters[2] && candidateProfiles[2]) {
      await prisma.recruiterConnection.upsert({
        where: {
          recruiterId_candidateId: { recruiterId: recruiters[2].id, candidateId: candidateProfiles[2].id },
        },
        create: {
          recruiterId: recruiters[2].id,
          candidateId: candidateProfiles[2].id,
          status: "pending",
          message: "Nous avons un poste Data Engineer qui pourrait vous convenir.",
        },
        update: {},
      });
    }
    // Nicolas -> Julie (accepted)
    if (recruiters[3] && candidateProfiles[4]) {
      await prisma.recruiterConnection.upsert({
        where: {
          recruiterId_candidateId: { recruiterId: recruiters[3].id, candidateId: candidateProfiles[4].id },
        },
        create: {
          recruiterId: recruiters[3].id,
          candidateId: candidateProfiles[4].id,
          status: "accepted",
          message: "Lead Frontend — votre profil nous intéresse.",
          respondedAt: new Date(),
        },
        update: {},
      });
    }
    // Nicolas -> Antoine (pending)
    if (recruiters[3] && candidateProfiles[5]) {
      await prisma.recruiterConnection.upsert({
        where: {
          recruiterId_candidateId: { recruiterId: recruiters[3].id, candidateId: candidateProfiles[5].id },
        },
        create: {
          recruiterId: recruiters[3].id,
          candidateId: candidateProfiles[5].id,
          status: "pending",
          message: "CTO / Tech Lead — nous recrutons pour un poste d'encadrement.",
        },
        update: {},
      });
    }
    // Hélène -> Léa (pending)
    if (recruiters[4] && candidateProfiles[2]) {
      await prisma.recruiterConnection.upsert({
        where: {
          recruiterId_candidateId: { recruiterId: recruiters[4].id, candidateId: candidateProfiles[2].id },
        },
        create: {
          recruiterId: recruiters[4].id,
          candidateId: candidateProfiles[2].id,
          status: "pending",
          message: "DataCorp recrute des Data Engineers — votre profil nous intéresse.",
        },
        update: {},
      });
    }
    // Hélène -> Antoine (accepted)
    if (recruiters[4] && candidateProfiles[5]) {
      await prisma.recruiterConnection.upsert({
        where: {
          recruiterId_candidateId: { recruiterId: recruiters[4].id, candidateId: candidateProfiles[5].id },
        },
        create: {
          recruiterId: recruiters[4].id,
          candidateId: candidateProfiles[5].id,
          status: "accepted",
          message: "Poste direction technique — échange prévu la semaine prochaine.",
          respondedAt: new Date(),
        },
        update: {},
      });
    }
    // Camille -> Julie (declined)
    if (recruiters[2] && candidateProfiles[4]) {
      await prisma.recruiterConnection.upsert({
        where: {
          recruiterId_candidateId: { recruiterId: recruiters[2].id, candidateId: candidateProfiles[4].id },
        },
        create: {
          recruiterId: recruiters[2].id,
          candidateId: candidateProfiles[4].id,
          status: "declined",
          message: "Offre Lead Frontend — pas disponible pour le moment.",
          respondedAt: new Date(),
        },
        update: {},
      });
    }

    // --- More connections for recruiter1 (Sophie) so "Mon réseau" page has rich data ---
    if (recruiters[0]) {
      const sophie = recruiters[0];
      // Sophie -> Thomas (pending)
      if (candidateProfiles[1]) {
        await prisma.recruiterConnection.upsert({
          where: {
            recruiterId_candidateId: { recruiterId: sophie.id, candidateId: candidateProfiles[1].id },
          },
          create: {
            recruiterId: sophie.id,
            candidateId: candidateProfiles[1].id,
            status: "pending",
            message: "Votre profil DevOps nous intéresse pour un poste à Lyon.",
          },
          update: {},
        });
      }
      // Sophie -> Lucas (accepted)
      if (candidateProfiles[3]) {
        await prisma.recruiterConnection.upsert({
          where: {
            recruiterId_candidateId: { recruiterId: sophie.id, candidateId: candidateProfiles[3].id },
          },
          create: {
            recruiterId: sophie.id,
            candidateId: candidateProfiles[3].id,
            status: "accepted",
            message: "Profil backend — nous aimerions échanger.",
            respondedAt: new Date(),
          },
          update: {},
        });
      }
      // Sophie -> Julie (pending)
      if (candidateProfiles[4]) {
        await prisma.recruiterConnection.upsert({
          where: {
            recruiterId_candidateId: { recruiterId: sophie.id, candidateId: candidateProfiles[4].id },
          },
          create: {
            recruiterId: sophie.id,
            candidateId: candidateProfiles[4].id,
            status: "pending",
            message: "Lead Frontend — opportunité sur notre stack React.",
          },
          update: {},
        });
      }
      // Sophie -> Antoine (accepted)
      if (candidateProfiles[5]) {
        await prisma.recruiterConnection.upsert({
          where: {
            recruiterId_candidateId: { recruiterId: sophie.id, candidateId: candidateProfiles[5].id },
          },
          create: {
            recruiterId: sophie.id,
            candidateId: candidateProfiles[5].id,
            status: "accepted",
            message: "CTO / Tech Lead — discussion en cours.",
            respondedAt: new Date(),
          },
          update: {},
        });
      }
    }
  }

  // --- Notifications (connection_request for candidate, connection_accepted for recruiter) ---
  const candidateUser0 = candidateProfiles[0]?.userId;
  const recruiterUser1 = recruiters[1]?.userId;
  if (candidateUser0) {
    await prisma.notification.upsert({
      where: { id: "seed-notif-1" },
      create: {
        id: "seed-notif-1",
        userId: candidateUser0,
        type: "connection_request",
        title: "Sophie Durand vous a demandé de vous connecter",
        body: "Bonjour, votre profil nous intéresse pour un poste Full Stack.",
        link: "/dashboard/connection-requests",
        relatedId: null,
      },
      update: {},
    });
  }
  if (recruiterUser1) {
    await prisma.notification.upsert({
      where: { id: "seed-notif-2" },
      create: {
        id: "seed-notif-2",
        userId: recruiterUser1,
        type: "connection_accepted",
        title: "Thomas Martin a accepté votre demande de connexion",
        body: null,
        link: `/dashboard/candidates/${candidateProfiles[1]?.id ?? ""}`,
        relatedId: null,
      },
      update: {},
    });
  }

  // --- Job applications (candidates save or apply to offers) ---
  const offer1 = await prisma.jobOffer.findFirst({ where: { id: "seed-offer-1" } });
  const offer4 = await prisma.jobOffer.findFirst({ where: { id: "seed-offer-4" } });
  if (offer1 && candidateProfiles[0]) {
    await prisma.jobApplication.upsert({
      where: {
        candidateId_jobOfferId: { candidateId: candidateProfiles[0].id, jobOfferId: offer1.id },
      },
      create: {
        candidateId: candidateProfiles[0].id,
        jobOfferId: offer1.id,
        status: "applied",
        message: "Très intéressée par ce poste, je vous remercie de l'opportunité.",
      },
      update: {},
    });
  }
  if (offer1 && candidateProfiles[1]) {
    await prisma.jobApplication.upsert({
      where: {
        candidateId_jobOfferId: { candidateId: candidateProfiles[1].id, jobOfferId: offer1.id },
      },
      create: {
        candidateId: candidateProfiles[1].id,
        jobOfferId: offer1.id,
        status: "saved",
      },
      update: {},
    });
  }
  if (offer4 && candidateProfiles[2]) {
    await prisma.jobApplication.upsert({
      where: {
        candidateId_jobOfferId: { candidateId: candidateProfiles[2].id, jobOfferId: offer4.id },
      },
      create: {
        candidateId: candidateProfiles[2].id,
        jobOfferId: offer4.id,
        status: "applied",
      },
      update: {},
    });
  }
  const offer6 = await prisma.jobOffer.findFirst({ where: { id: "seed-offer-6" } });
  const offer8 = await prisma.jobOffer.findFirst({ where: { id: "seed-offer-8" } });
  if (offer6 && candidateProfiles[3]) {
    await prisma.jobApplication.upsert({
      where: {
        candidateId_jobOfferId: { candidateId: candidateProfiles[3].id, jobOfferId: offer6.id },
      },
      create: {
        candidateId: candidateProfiles[3].id,
        jobOfferId: offer6.id,
        status: "applied",
        message: "Très intéressé par le poste backend Java, mon profil correspond aux missions.",
      },
      update: {},
    });
  }
  if (offer8 && candidateProfiles[4]) {
    await prisma.jobApplication.upsert({
      where: {
        candidateId_jobOfferId: { candidateId: candidateProfiles[4].id, jobOfferId: offer8.id },
      },
      create: {
        candidateId: candidateProfiles[4].id,
        jobOfferId: offer8.id,
        status: "saved",
      },
      update: {},
    });
  }

  // --- Job applications for enterprise@example.com offers (so Mes offres shows candidatures) ---
  const offerEnt1 = await prisma.jobOffer.findFirst({ where: { id: "seed-offer-ent-1" } });
  const offerEnt2 = await prisma.jobOffer.findFirst({ where: { id: "seed-offer-ent-2" } });
  const offerEnt3 = await prisma.jobOffer.findFirst({ where: { id: "seed-offer-ent-3" } });
  const offerEnt4 = await prisma.jobOffer.findFirst({ where: { id: "seed-offer-ent-4" } });
  if (offerEnt1 && candidateProfiles[0]) {
    await prisma.jobApplication.upsert({
      where: { candidateId_jobOfferId: { candidateId: candidateProfiles[0].id, jobOfferId: offerEnt1.id } },
      create: { candidateId: candidateProfiles[0].id, jobOfferId: offerEnt1.id, status: "applied", message: "Très intéressée par ce poste Full Stack." },
      update: {},
    });
  }
  if (offerEnt1 && candidateProfiles[1]) {
    await prisma.jobApplication.upsert({
      where: { candidateId_jobOfferId: { candidateId: candidateProfiles[1].id, jobOfferId: offerEnt1.id } },
      create: { candidateId: candidateProfiles[1].id, jobOfferId: offerEnt1.id, status: "applied" },
      update: {},
    });
  }
  if (offerEnt1 && candidateProfiles[2]) {
    await prisma.jobApplication.upsert({
      where: { candidateId_jobOfferId: { candidateId: candidateProfiles[2].id, jobOfferId: offerEnt1.id } },
      create: { candidateId: candidateProfiles[2].id, jobOfferId: offerEnt1.id, status: "saved" },
      update: {},
    });
  }
  if (offerEnt2 && candidateProfiles[1]) {
    await prisma.jobApplication.upsert({
      where: { candidateId_jobOfferId: { candidateId: candidateProfiles[1].id, jobOfferId: offerEnt2.id } },
      create: { candidateId: candidateProfiles[1].id, jobOfferId: offerEnt2.id, status: "applied", message: "Profil DevOps en accord avec votre offre." },
      update: {},
    });
  }
  if (offerEnt2 && candidateProfiles[3]) {
    await prisma.jobApplication.upsert({
      where: { candidateId_jobOfferId: { candidateId: candidateProfiles[3].id, jobOfferId: offerEnt2.id } },
      create: { candidateId: candidateProfiles[3].id, jobOfferId: offerEnt2.id, status: "applied" },
      update: {},
    });
  }
  if (offerEnt3 && candidateProfiles[2]) {
    await prisma.jobApplication.upsert({
      where: { candidateId_jobOfferId: { candidateId: candidateProfiles[2].id, jobOfferId: offerEnt3.id } },
      create: { candidateId: candidateProfiles[2].id, jobOfferId: offerEnt3.id, status: "applied" },
      update: {},
    });
  }
  if (offerEnt4 && candidateProfiles[4]) {
    await prisma.jobApplication.upsert({
      where: { candidateId_jobOfferId: { candidateId: candidateProfiles[4].id, jobOfferId: offerEnt4.id } },
      create: { candidateId: candidateProfiles[4].id, jobOfferId: offerEnt4.id, status: "saved" },
      update: {},
    });
  }

  // Notification for recruiter: new job application (seed-offer-1 has an application from candidate 0)
  if (recruiter1?.userId && offer1) {
    await prisma.notification.upsert({
      where: { id: "seed-notif-3" },
      create: {
        id: "seed-notif-3",
        userId: recruiter1.userId,
        type: "job_application",
        title: "Nouvelle candidature : Développeur Full Stack React / Node — Marie Dupont",
        body: "Très intéressée par ce poste, je vous remercie de l'opportunité.",
        link: "/dashboard/offers/seed-offer-1",
        relatedId: null,
      },
      update: {},
    });
  }

  // Notification lue (inbox avec mix lu / non lu)
  if (recruiter2?.userId && offer4) {
    await prisma.notification.upsert({
      where: { id: "seed-notif-4" },
      create: {
        id: "seed-notif-4",
        userId: recruiter2.userId,
        type: "job_application",
        title: "Nouvelle candidature : Data Engineer — Lucas Petit",
        body: null,
        link: "/dashboard/offers/seed-offer-4",
        relatedId: null,
        readAt: new Date(),
      },
      update: {},
    });
  }

  if (recruiterEnterprise?.userId && offerEnt1 && candidateProfiles[0]) {
    const marie = candidateProfiles[0];
    await prisma.notification.upsert({
      where: { id: "seed-notif-ent-1" },
      create: {
        id: "seed-notif-ent-1",
        userId: recruiterEnterprise.userId,
        type: "job_application",
        title: `Nouvelle candidature : Développeur Full Stack React / Node — ${marie.firstName} ${marie.lastName}`,
        body: "Très intéressée par ce poste Full Stack.",
        link: "/dashboard/offers/seed-offer-ent-1",
        relatedId: null,
      },
      update: {},
    });
  }

  // Notification candidat : nouvelle offre (optionnel, pour tester l'inbox candidat) : nouvelle offre (optionnel, pour tester l’inbox candidat)
  const candidateUser1 = candidateProfiles[1]?.userId;
  if (candidateUser1) {
    await prisma.notification.upsert({
      where: { id: "seed-notif-5" },
      create: {
        id: "seed-notif-5",
        userId: candidateUser1,
        type: "job_offer_new",
        title: "Nouvelle offre susceptible de vous intéresser : Ingénieur DevOps",
        body: "Tech Recruit SAS recherche un Ingénieur DevOps — Lyon ou remote.",
        link: "/dashboard/jobs",
        relatedId: null,
      },
      update: {},
    });
  }

  // --- Member Deals (exclusifs membres) ---
  const dealSeeds = [
    {
      id: "seed-deal-1",
      title: "Formation tests automatisés",
      partnerName: "Partner Academy",
      description: "–30 % sur la formation « Tests E2E et performance » pour les membres CVthèque. Valable 90 jours.",
      category: "formation" as const,
      audience: "both" as const,
      discountLabel: "-30 %",
      ctaLabel: "Voir l'offre",
      url: "https://example.com/partner-academy",
      validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      displayOrder: 1,
      active: true,
    },
    {
      id: "seed-deal-2",
      title: "Outils de recrutement",
      partnerName: "RecruitTools",
      description: "–20 % sur le premier abonnement RecruitTools (ATS léger, intégrations). Offre réservée aux recruteurs actifs.",
      category: "outils" as const,
      audience: "recruiter" as const,
      discountLabel: "-20 %",
      ctaLabel: "En savoir plus",
      url: "https://example.com/recruittools",
      validUntil: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      displayOrder: 2,
      active: true,
    },
    {
      id: "seed-deal-3",
      title: "Coaching carrière",
      partnerName: "CoachPro",
      description: "1 séance découverte offerte pour les candidats avec profil complété à 100 %. Sans engagement.",
      category: "coaching" as const,
      audience: "candidate" as const,
      discountLabel: "1ère séance offerte",
      ctaLabel: "Réserver",
      url: "https://example.com/coachpro",
      validUntil: null,
      displayOrder: 3,
      active: true,
    },
    {
      id: "seed-deal-4",
      title: "Certification cloud AWS",
      partnerName: "CloudSkills",
      description: "–25 % sur les parcours de certification AWS (Solutions Architect, Developer). Accès à vie aux supports.",
      category: "formation" as const,
      audience: "candidate" as const,
      discountLabel: "-25 %",
      ctaLabel: "Découvrir",
      url: "https://example.com/cloudskills",
      validUntil: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000),
      displayOrder: 4,
      active: true,
    },
    {
      id: "seed-deal-5",
      title: "Sourcing candidats premium",
      partnerName: "TalentPool Pro",
      description: "2 mois offerts sur l’abonnement TalentPool Pro pour les recruteurs avec au moins 2 offres publiées.",
      category: "outils" as const,
      audience: "recruiter" as const,
      discountLabel: "2 mois offerts",
      ctaLabel: "Activer l'offre",
      url: "https://example.com/talentpool",
      validUntil: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
      displayOrder: 5,
      active: true,
    },
    {
      id: "seed-deal-6",
      title: "Simulateur d'entretien",
      partnerName: "InterviewPrep",
      description: "Accès gratuit au module « Entretien technique » pour les candidats membres. Inclus : 50 questions types.",
      category: "outils" as const,
      audience: "candidate" as const,
      discountLabel: "Gratuit",
      ctaLabel: "Accéder",
      url: "https://example.com/interviewprep",
      validUntil: null,
      displayOrder: 6,
      active: true,
    },
  ];

  for (const d of dealSeeds) {
    const { validUntil, id: dealId, ...rest } = d;
    await prisma.memberDeal.upsert({
      where: { id: dealId },
      create: { id: dealId, ...rest, validUntil: validUntil ?? undefined },
      update: { ...rest, validUntil: validUntil ?? undefined },
    });
  }

  // --- Scout profiles & Talent Broker (referrals, bounties) ---
  if (candidateProfiles[0] && candidateProfiles[1] && offer1 && recruiters[0]) {
    const marieUser = candidateProfiles[0].userId;
    const thomasProfile = candidateProfiles[1];
    if (marieUser) {
      await prisma.scoutProfile.upsert({
        where: { userId: marieUser },
        create: {
          userId: marieUser,
          level: "debutant",
          successfulPlacements: 0,
          totalEarnedCents: 500,
        },
        update: { totalEarnedCents: 500 },
      });
      const existing = await prisma.talentReferral.findUnique({
        where: {
          candidateId_jobOfferId: { candidateId: thomasProfile.id, jobOfferId: offer1.id },
        },
      });
      if (!existing) {
        await prisma.talentReferral.create({
          data: {
            scoutId: marieUser,
            candidateId: thomasProfile.id,
            jobOfferId: offer1.id,
            status: "submitted",
            consentAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
            microSubmittedCents: 500,
          },
        });
      }
    }
  }
  if (candidateProfiles[2] && candidateProfiles[3] && offer4) {
    const lucasUser = candidateProfiles[3].userId;
    const leaProfile = candidateProfiles[2];
    if (lucasUser) {
      await prisma.scoutProfile.upsert({
        where: { userId: lucasUser },
        create: {
          userId: lucasUser,
          level: "debutant",
          successfulPlacements: 0,
          totalEarnedCents: 0,
        },
        update: {},
      });
      const existingRef2 = await prisma.talentReferral.findUnique({
        where: {
          candidateId_jobOfferId: { candidateId: leaProfile.id, jobOfferId: offer4.id },
        },
      });
      if (!existingRef2) {
        await prisma.talentReferral.create({
          data: {
            scoutId: lucasUser,
            candidateId: leaProfile.id,
            jobOfferId: offer4.id,
            status: "consented",
            consentAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          },
        });
      }
    }
  }
  if (recruiters[0] && offer1) {
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + 15);
    await prisma.bounty.upsert({
      where: { id: "seed-bounty-1" },
      create: {
        id: "seed-bounty-1",
        recruiterId: recruiters[0].id,
        jobOfferId: offer1.id,
        title: "Bounty Dev Full Stack — recrutement rapide",
        description: "Prime pour recrutement sous 15 jours sur le poste Dev Full Stack React/Node.",
        rewardCents: 50000,
        escrowStatus: "locked",
        deadline,
      },
      update: { escrowStatus: "locked", deadline },
    });
  }
  if (recruiters[1] && offer4) {
    const deadline2 = new Date();
    deadline2.setDate(deadline2.getDate() + 20);
    await prisma.bounty.upsert({
      where: { id: "seed-bounty-2" },
      create: {
        id: "seed-bounty-2",
        recruiterId: recruiters[1].id,
        jobOfferId: offer4.id,
        title: "Bounty Data Engineer",
        description: "Prime recrutement Data Engineer — Bordeaux/hybride.",
        rewardCents: 75000,
        escrowStatus: "locked",
        deadline: deadline2,
      },
      update: { escrowStatus: "locked", deadline: deadline2 },
    });
  }

  // --- Invoices (platform) ---
  const year = new Date().getFullYear();
  const invNumber = `INV-${year}-00001`;
  const existingInv = await prisma.invoice.findUnique({ where: { number: invNumber } });
  if (!existingInv && candidateProfiles[0]?.userId) {
    await prisma.invoice.create({
      data: {
        number: invNumber,
        recipientUserId: candidateProfiles[0].userId,
        amountCents: 500,
        currency: "EUR",
        type: "scout_payout",
        status: "paid",
        description: "Micro-récompense Talent Broker (profil soumis)",
        paidAt: new Date(),
      },
    });
  }
  if (recruiters[0]) {
    const invRec = `INV-${year}-00002`;
    const existingRec = await prisma.invoice.findUnique({ where: { number: invRec } });
    if (!existingRec) {
      await prisma.invoice.create({
        data: {
          number: invRec,
          recruiterId: recruiters[0].id,
          amountCents: 59900,
          currency: "EUR",
          type: "subscription",
          status: "paid",
          description: "Abonnement Pro — Facture mensuelle",
          paidAt: new Date(),
        },
      });
    }
  }

  // --- Notifications for scout (Talent Broker) ---
  if (candidateProfiles[0]?.userId) {
    const notifId = "seed-notif-talent-1";
    await prisma.notification.upsert({
      where: { id: notifId },
      create: {
        id: notifId,
        userId: candidateProfiles[0].userId,
        type: "talent_referral_progress",
        title: "Micro-récompense créditée",
        body: "Votre recommandation a été soumise. 5 € ont été crédités sur votre compte scout.",
        link: "/dashboard/talent-broker",
      },
      update: {},
    });
  }

  console.log("Seed done.");
  console.log("  Candidates:", candidateData.length, "(dont 20 pour pagination recherche)");
  console.log("  Recruiters:", recruiterData.length);
  console.log("  Companies: 4 + 20 (annuaire pagination)");
  console.log("  Job offers: 11 + 15 + 20 (dont 24+ publiées pour pagination offres)");
  console.log("  Admin: admin@example.com");
  console.log("  Enterprise plan: enterprise@example.com (password: " + DEFAULT_PASSWORD + ")");
  console.log("  Skills:", skills.length);
  console.log("  Member deals:", dealSeeds.length);
  console.log("  Connections: 10+ (pending, accepted, declined). Job applications & notifications seeded.");
  console.log("  Login password for all seeded users:", DEFAULT_PASSWORD);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
