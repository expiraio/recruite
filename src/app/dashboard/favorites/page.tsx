import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { FavoritesList } from "@/components/dashboard/FavoritesList";
import { BackLink } from "@/components/dashboard/BackLink";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default async function FavoritesPage() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");

  const profile = await prisma.recruiterProfile.findUnique({
    where: { userId: (session?.user as { id?: string })?.id ?? "" },
  });
  if (!profile) redirect("/dashboard");

  const favorites = await prisma.recruiterFavorite.findMany({
    where: { recruiterId: profile.id },
    include: {
      candidate: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          currentTitle: true,
          location: true,
          yearsOfExperience: true,
          professionalSummary: true,
          skills: { include: { skill: true } },
        },
      },
    },
  });

  return (
    <div className="animate-fade-in">
      <BackLink href="/dashboard" label="Retour au tableau de bord" />
      <PageHeader
        className="mt-4"
        title="Favoris"
        description="Candidats que vous avez mis en favori. Exportez la liste ou consultez les profils."
      />
      <FavoritesList initialFavorites={favorites} className="mt-6" />
    </div>
  );
}
