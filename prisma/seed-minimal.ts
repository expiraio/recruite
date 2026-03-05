/**
 * Minimal seed: only enterprise@example.com and marie.dupont@example.com
 *
 * Run: npx tsx prisma/seed-minimal.ts
 * Or:  npm run seed:minimal
 *
 * Password for both: Password123!
 */

import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const connectionString =
  typeof process.env.DATABASE_URL === "string" && process.env.DATABASE_URL
    ? process.env.DATABASE_URL
    : "postgresql://localhost:5432/cvtheque";
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const DEFAULT_PASSWORD = "Password123!";

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

async function main() {
  const hashed = await hashPassword(DEFAULT_PASSWORD);

  // --- Marie Dupont (candidate) ---
  const marieUser = await prisma.user.upsert({
    where: { email: "marie.dupont@example.com" },
    create: {
      email: "marie.dupont@example.com",
      passwordHash: hashed,
      role: "candidate",
    },
    update: { passwordHash: hashed },
  });

  await prisma.candidateProfile.upsert({
    where: { userId: marieUser.id },
    create: {
      userId: marieUser.id,
      firstName: "Marie",
      lastName: "Dupont",
      currentTitle: "Développeuse Full Stack",
      location: "Paris, France",
      yearsOfExperience: 5,
      phone: "+33 6 12 34 56 78",
      linkedinUrl: "https://linkedin.com/in/mariedupont",
      githubUrl: "https://github.com/mariedupont",
      professionalSummary:
        "Développeuse full stack avec 5 ans d'expérience en React et Node.js.",
      bio: "React, TypeScript, Node.js, APIs REST.",
      availability: "one_month",
      workMode: "hybrid",
      profileCompleteness: 95,
      status: "active",
    },
    update: {
      firstName: "Marie",
      lastName: "Dupont",
      currentTitle: "Développeuse Full Stack",
      location: "Paris, France",
      yearsOfExperience: 5,
      phone: "+33 6 12 34 56 78",
      linkedinUrl: "https://linkedin.com/in/mariedupont",
      githubUrl: "https://github.com/mariedupont",
      professionalSummary:
        "Développeuse full stack avec 5 ans d'expérience en React et Node.js.",
      bio: "React, TypeScript, Node.js, APIs REST.",
    },
  });

  console.log("  marie.dupont@example.com (candidat) créé ou mis à jour.");

  // --- Enterprise (recruiter) ---
  let company = await prisma.recruiterCompany.findFirst({
    where: { companyName: "Enterprise Demo Corp" },
  });
  if (!company) {
    company = await prisma.recruiterCompany.create({
      data: {
        companyName: "Enterprise Demo Corp",
        description: "Compte démo entreprise pour tests et démo.",
      },
    });
  }

  const enterpriseUser = await prisma.user.upsert({
    where: { email: "enterprise@example.com" },
    create: {
      email: "enterprise@example.com",
      passwordHash: hashed,
      role: "recruiter",
    },
    update: { passwordHash: hashed },
  });

  await prisma.recruiterProfile.upsert({
    where: { userId: enterpriseUser.id },
    create: {
      userId: enterpriseUser.id,
      firstName: "Enterprise",
      lastName: "Demo",
      position: "Account Manager",
      companyId: company.id,
      subscriptionPlan: "enterprise",
      subscriptionStatus: "active",
      subscriptionStartDate: new Date(),
      subscriptionEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      monthlyContactLimit: 999,
    },
    update: {
      firstName: "Enterprise",
      lastName: "Demo",
      position: "Account Manager",
      companyId: company.id,
      subscriptionPlan: "enterprise",
      subscriptionStatus: "active",
      subscriptionEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      monthlyContactLimit: 999,
    },
  });

  console.log("  enterprise@example.com (recruteur) créé ou mis à jour.");
  console.log("");
  console.log("  Mot de passe pour les deux comptes:", DEFAULT_PASSWORD);
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
