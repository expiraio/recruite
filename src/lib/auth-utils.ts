import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];

export async function getSession() {
  return await auth();
}

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");
  return session;
}

export async function requireCandidate() {
  const session = await requireUser();
  const role = (session.user as { role?: string }).role;
  if (role !== "candidate") redirect("/dashboard");
  const userId = (session.user as { id?: string }).id;
  if (!userId || typeof userId !== "string") redirect("/dashboard");
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId },
  });
  if (!profile) redirect("/dashboard");
  return { session, profile };
}

export async function requireRecruiter() {
  const session = await requireUser();
  const role = (session.user as { role?: string }).role;
  if (role !== "recruiter") redirect("/dashboard");
  const userId = (session.user as { id?: string }).id;
  if (!userId || typeof userId !== "string") redirect("/dashboard");
  const profile = await prisma.recruiterProfile.findUnique({
    where: { userId },
    include: { company: true },
  });
  if (!profile) redirect("/dashboard");
  return { session, profile };
}

/** Requires one of the given roles; redirects to /dashboard if not. */
export async function requireRole(allowedRoles: string[]) {
  const session = await requireUser();
  const role = (session.user as { role?: string }).role;
  if (!role || !allowedRoles.includes(role)) redirect("/dashboard");
  return { session, role };
}

/** Requires admin role; redirects to /dashboard if not. */
export async function requireAdmin() {
  return requireRole(["admin"]);
}

/** Requires agency role and returns agency id (for portail agence). */
export async function requireAgency() {
  const session = await requireUser();
  const role = (session.user as { role?: string }).role;
  const agencyId = (session.user as { agencyId?: string }).agencyId;
  if (role !== "agency" || !agencyId) redirect("/dashboard");
  const agency = await prisma.agency.findUnique({
    where: { id: agencyId },
    include: { company: { select: { id: true, companyName: true } } },
  });
  if (!agency) redirect("/dashboard");
  return { session, agencyId, agency };
}

export function validateCvFile(file: File): { ok: boolean; error?: string } {
  if (file.size > MAX_FILE_SIZE) return { ok: false, error: "File too large (max 5MB)" };
  if (!ALLOWED_TYPES.includes(file.type))
    return { ok: false, error: "Only PDF and DOCX are allowed" };
  return { ok: true };
}
