"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

const TOOLTIP_DELAY_MS = 400;

export function Tooltip({
  content,
  children,
  side = "top",
  className,
}: {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [pos, setPos] = React.useState({ x: 0, y: 0 });
  const wrapperRef = React.useRef<HTMLSpanElement>(null);
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = React.useCallback(() => {
    timeoutRef.current = setTimeout(() => setOpen(true), TOOLTIP_DELAY_MS);
  }, []);

  const hide = React.useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setOpen(false);
  }, []);

  React.useEffect(() => {
    if (!open || !wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const gap = 8;
    let x = rect.left + rect.width / 2;
    let y = rect.top + rect.height / 2;
    if (side === "top") y = rect.top - gap;
    else if (side === "bottom") y = rect.bottom + gap;
    else if (side === "left") x = rect.left - gap;
    else x = rect.right + gap;
    setPos({ x, y });
  }, [open, side]);

  const tooltipEl =
    open && typeof document !== "undefined" ? (
      <div
        id="tooltip-content"
        role="tooltip"
        className={cn(
          "fixed z-[100] max-w-[280px] rounded-lg border border-black/30 bg-black px-3 py-2 text-xs leading-snug text-white shadow-lg",
          className
        )}
        style={{
          left: pos.x,
          top: pos.y,
          transform:
            side === "top"
              ? "translate(-50%, -100%)"
              : side === "bottom"
                ? "translate(-50%, 0)"
                : side === "left"
                  ? "translate(-100%, -50%)"
                  : "translate(0, -50%)",
        }}
      >
        {content}
      </div>
    ) : null;

  return (
    <>
      <span
        ref={wrapperRef}
        className="inline-flex"
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        aria-describedby={open ? "tooltip-content" : undefined}
      >
        {children}
      </span>
      {tooltipEl && typeof document !== "undefined" ? createPortal(tooltipEl, document.body) : null}
    </>
  );
}
