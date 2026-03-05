"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  /** Optional title shown in the header (no header if not provided) */
  title?: string;
  /** Side from which the drawer slides. Default: "right" */
  side?: "left" | "right";
  /** Additional class for the panel */
  className?: string;
}

export function Drawer({
  open,
  onOpenChange,
  children,
  title,
  side = "right",
  className,
}: DrawerProps) {
  const contentRef = React.useRef<HTMLDivElement>(null);
  const previousActiveElement = React.useRef<HTMLElement | null>(null);

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      if (!next && previousActiveElement.current?.focus) {
        previousActiveElement.current.focus();
      }
      onOpenChange(next);
    },
    [onOpenChange]
  );

  React.useEffect(() => {
    if (!open) return;
    previousActiveElement.current = document.activeElement as HTMLElement | null;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleOpenChange(false);
        return;
      }
      if (e.key !== "Tab" || !contentRef.current) return;
      const el = contentRef.current;
      const focusable = Array.from(
        el.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
      ).filter((node) => !node.hasAttribute("disabled") && node.tabIndex !== -1);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const target = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (target === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (target === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, handleOpenChange]);

  React.useEffect(() => {
    if (!open || !contentRef.current) return;
    const el = contentRef.current;
    const focusable = el.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const first = focusable[0];
    first?.focus();
  }, [open]);

  if (!open) return null;

  const isRight = side === "right";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title ?? "Panneau"}
      className="fixed inset-0 z-50"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 transition-opacity duration-300"
        aria-hidden
        onClick={() => handleOpenChange(false)}
      />
      {/* Panel — slide in from right */}
      <div
        ref={contentRef}
        className={cn(
          "drawer-panel fixed inset-y-0 z-50 flex w-full max-w-[min(100vw,768px)] flex-col bg-[var(--card)] shadow-[var(--shadow-lg)] duration-300 ease-out lg:max-w-[min(90vw,960px)]",
          isRight ? "right-0 animate-drawer-in-right" : "left-0 animate-drawer-in-left",
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {title != null && (
          <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <h2 className="truncate pr-2 text-base font-semibold text-[var(--foreground)]">
              {title}
            </h2>
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
              aria-label="Fermer"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
