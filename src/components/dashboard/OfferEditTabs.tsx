"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { FileText, Users } from "lucide-react";

type TabId = "content" | "candidatures";

export function OfferEditTabs({
  formContent,
  applicationsContent,
  applicationCount = 0,
}: {
  formContent: React.ReactNode;
  applicationsContent: React.ReactNode;
  applicationCount?: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const contentPanelRef = useRef<HTMLDivElement>(null);
  const candidaturesPanelRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<TabId>(() => {
    if (typeof window === "undefined") return "content";
    return window.location.hash === "#candidatures" ? "candidatures" : "content";
  });

  useEffect(() => {
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    if (hash === "#candidatures") setActiveTab("candidatures");
    else setActiveTab("content");
  }, [pathname]);

  useEffect(() => {
    const handleHashChange = () => {
      if (typeof window === "undefined") return;
      if (window.location.hash === "#candidatures") setActiveTab("candidatures");
      else setActiveTab("content");
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const focusPanel = useCallback((tab: TabId) => {
    requestAnimationFrame(() => {
      const el = tab === "content" ? contentPanelRef.current : candidaturesPanelRef.current;
      if (el) el.focus({ preventScroll: true });
    });
  }, []);

  function goToTab(tab: TabId) {
    setActiveTab(tab);
    if (tab === "candidatures") {
      router.replace(`${pathname}#candidatures`);
    } else {
      router.replace(pathname);
    }
    focusPanel(tab);
  }

  function handleKeyDown(e: React.KeyboardEvent, currentTab: TabId) {
    if (e.key === "ArrowLeft" && currentTab === "candidatures") {
      e.preventDefault();
      goToTab("content");
    }
    if (e.key === "ArrowRight" && currentTab === "content") {
      e.preventDefault();
      goToTab("candidatures");
    }
  }

  return (
    <div className="mt-6">
      <div
        className="flex flex-wrap gap-1 rounded-xl border border-[var(--border)] bg-[var(--background)] p-1"
        role="tablist"
        aria-label="Sections de l'offre"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "content"}
          aria-controls="offer-edit-content-panel"
          id="offer-edit-content-tab"
          onClick={() => goToTab("content")}
          onKeyDown={(e) => handleKeyDown(e, "content")}
          className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
            activeTab === "content"
              ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm"
              : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
          }`}
        >
          <FileText className="h-4 w-4" />
          Contenu de l&apos;offre
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "candidatures"}
          aria-controls="offer-edit-candidatures-panel"
          id="offer-edit-candidatures-tab"
          onClick={() => goToTab("candidatures")}
          onKeyDown={(e) => handleKeyDown(e, "candidatures")}
          className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
            activeTab === "candidatures"
              ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm"
              : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
          }`}
        >
          <Users className="h-4 w-4" />
          Candidatures
          {applicationCount > 0 && (
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                activeTab === "candidatures" ? "bg-white/20" : "bg-[var(--muted)] text-[var(--muted-foreground)]"
              }`}
            >
              {applicationCount}
            </span>
          )}
        </button>
      </div>
      <div className="mt-6">
        {activeTab === "content" && (
          <div
            ref={contentPanelRef}
            id="offer-edit-content-panel"
            role="tabpanel"
            aria-labelledby="offer-edit-content-tab"
            tabIndex={-1}
            className="animate-fade-in outline-none"
          >
            {formContent}
          </div>
        )}
        {activeTab === "candidatures" && (
          <div
            ref={candidaturesPanelRef}
            role="tabpanel"
            aria-labelledby="offer-edit-candidatures-tab"
            id="offer-edit-candidatures-panel"
            className="animate-fade-in outline-none"
          >
            {applicationsContent}
          </div>
        )}
      </div>
    </div>
  );
}
