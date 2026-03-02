import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { OutreachSequenceDetailBlock } from "@/components/dashboard/OutreachSequenceDetailBlock";
import { ChevronLeft } from "lucide-react";

export default async function OutreachSequenceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (role !== "recruiter") redirect("/dashboard");
  const { id } = await params;

  return (
    <div className="animate-fade-in">
      <Link
        href="/dashboard/outreach-sequences"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      >
        <ChevronLeft className="h-4 w-4" />
        Séquences d&apos;outreach
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
        Détail de la séquence
      </h1>
      <OutreachSequenceDetailBlock sequenceId={id} className="mt-6" />
    </div>
  );
}
