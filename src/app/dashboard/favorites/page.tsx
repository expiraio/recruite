import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { FavoritesList } from "@/components/dashboard/FavoritesList";
import { ChevronLeft } from "lucide-react";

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
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      >
        <ChevronLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
        Favoris
      </h1>
      <p className="mt-1 text-[var(--muted-foreground)]">
        Candidats que vous avez mis en favori. Exportez la liste ou consultez les profils.
      </p>
      <FavoritesList initialFavorites={favorites} className="mt-6" />
    </div>
  );
}
