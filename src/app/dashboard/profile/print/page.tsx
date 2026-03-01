import { requireCandidate } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { PrintProfileView } from "./PrintProfileView";

export default async function ProfilePrintPage() {
  const { profile: authProfile } = await requireCandidate();
  const profile = await prisma.candidateProfile.findUnique({
    where: { id: authProfile.id },
    include: {
      skills: { include: { skill: true } },
      experiences: true,
      education: true,
      certifications: true,
      projects: true,
      languages: { include: { language: true } },
    },
  });
  if (!profile) redirect("/dashboard/profile");

  const profileForPrint = {
    ...profile,
    experiences: profile.experiences.map((e) => ({
      id: e.id,
      position: e.position,
      companyName: e.companyName,
      startDate: e.startDate instanceof Date ? e.startDate.toISOString() : (e.startDate as string),
      endDate: e.endDate instanceof Date ? e.endDate.toISOString() : (e.endDate as string | null),
      isCurrent: e.isCurrent,
      description: e.description,
    })),
  };

  return (
    <div className="min-h-screen bg-white text-black print:min-h-0">
      <div className="mx-auto max-w-3xl px-6 py-8 print:py-4 print:px-0">
        <PrintProfileView profile={profileForPrint} />
      </div>
    </div>
  );
}
