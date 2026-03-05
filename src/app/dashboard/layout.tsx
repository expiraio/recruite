import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DashboardNavbar } from "@/components/dashboard/DashboardNavbar";
import { DashboardSidebarNav } from "@/components/dashboard/DashboardSidebarNav";
import { ContactModalProvider } from "@/components/dashboard/ContactModal";
import { ConsentModal } from "@/components/gdpr/ConsentModal";
import { DashboardScrollProvider } from "@/contexts/DashboardScrollContext";
import { AgentChatPopupLazy } from "@/components/dashboard/AgentChatPopupLazy";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard");

  const role = (session.user as { role?: string }).role ?? "candidate";
  const isRecruiter = role === "recruiter";

  return (
    <ContactModalProvider
      defaultEmail={isRecruiter ? session.user.email ?? null : null}
      defaultName={isRecruiter ? (session.user as { name?: string | null }).name ?? null : null}
    >
      <DashboardScrollProvider>
        <div className="min-h-screen bg-[var(--content-bg)] flex flex-col">
          {/* Full-width navbar above sidebar + content */}
          <DashboardNavbar role={role} userEmail={session.user.email ?? null} />
        <div className="flex min-h-0 flex-1 lg:flex-row flex-col">
        {/* Talenteo-style sidebar: sticky on desktop, overlay on mobile */}
            <aside
              className="z-20 hidden flex-col overflow-y-auto bg-[var(--feed-bg)] border-r border-[var(--border)] py-4 pl-4 pr-3 lg:flex lg:w-[var(--talenteo-sidebar-w)] lg:shrink-0 lg:sticky lg:top-[var(--talenteo-sidebar-sticky-top)] lg:self-start lg:max-h-[calc(100vh-var(--talenteo-sidebar-sticky-top))]"
            >
              {/* Profile card */}
              <div className="talenteo-sidebar-card flex-shrink-0 overflow-hidden">
            <div className="talenteo-profile-banner" />
            <div className="px-4 pt-0">
              <div className="talenteo-profile-avatar">
                {(session.user.name ?? session.user.email ?? "?").slice(0, 2).toUpperCase()}
              </div>
            </div>
            <div className="px-4 pb-4 pt-0">
              <p className="text-sm font-semibold text-[var(--foreground)] truncate">
                {session.user.name ?? session.user.email ?? "Utilisateur"}
              </p>
              <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                {role === "admin" ? "Administrateur" : role === "recruiter" ? "Recruteur" : role === "agency" ? "Agence" : "Candidat"}
              </p>
              <div className="talenteo-profile-plan">
                {role === "admin" ? "Admin" : role === "recruiter" ? "Plan Recruteur" : role === "agency" ? "Portail agence" : "Plan Candidat"}
              </div>
            </div>
          </div>
          {/* Nav card */}
          <div className="talenteo-sidebar-card flex-1 min-h-0 flex flex-col rounded-2xl overflow-hidden">
            <div className="talenteo-sidebar-scroll flex-1 overflow-y-auto p-1">
              <DashboardSidebarNav role={role} variant="talenteo" />
            </div>
          </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
              <DashboardShell role={role} userEmail={session.user.email ?? null}>
                {children}
              </DashboardShell>
            </div>
          </div>
          <AgentChatPopupLazy role={role} />
          {role === "candidate" && <ConsentModal />}
        </div>
      </DashboardScrollProvider>
    </ContactModalProvider>
  );
}
