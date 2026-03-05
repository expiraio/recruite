"use client";

import { useState, useEffect } from "react";
import { ChevronUp } from "lucide-react";

const SCROLL_THRESHOLD = 400;

type ScrollSource = "window" | "element";

export function ScrollToTopButton({
  scrollContainerRef,
  className = "",
}: {
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  className?: string;
}) {
  const [visible, setVisible] = useState(false);
  const source: ScrollSource = scrollContainerRef ? "element" : "window";

  useEffect(() => {
    if (source === "window") {
      const onScroll = () => setVisible(typeof window !== "undefined" ? window.scrollY > SCROLL_THRESHOLD : false);
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
      return () => window.removeEventListener("scroll", onScroll);
    }
    const el = scrollContainerRef?.current;
    if (!el) return;
    const onScroll = () => setVisible(el.scrollTop > SCROLL_THRESHOLD);
    el.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => el.removeEventListener("scroll", onScroll);
  }, [source, scrollContainerRef]);

  const scrollToTop = () => {
    if (source === "window") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    scrollContainerRef?.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={scrollToTop}
      className={`fixed bottom-6 right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] shadow-[var(--shadow-md)] transition-all hover:bg-[var(--secondary)] hover:shadow-[var(--shadow-lg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 bottom-[max(1rem,env(safe-area-inset-bottom))] ${className}`}
      aria-label="Retour en haut de la page"
    >
      <ChevronUp className="h-5 w-5" aria-hidden />
    </button>
  );
}
