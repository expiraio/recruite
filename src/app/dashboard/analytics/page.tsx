import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { AnalyticsPageShell, AnalyticsRecruiterContent, AnalyticsCandidateContent } from "./AnalyticsClient";

export default async function AnalyticsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const role = (session.user as { role?: string }).role ?? "candidate";

  if (role === "recruiter") {
    return (
      <AnalyticsPageShell role="recruiter">
        <AnalyticsRecruiterContent />
      </AnalyticsPageShell>
    );
  }

  if (role !== "candidate") redirect("/dashboard");

  return (
    <AnalyticsPageShell role="candidate">
      <AnalyticsCandidateContent />
    </AnalyticsPageShell>
  );
}
