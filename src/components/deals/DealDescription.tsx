"use client";

import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";

type DealDescriptionProps = {
  content: string;
  className?: string;
  /** When true, use compact styling (e.g. for cards with line-clamp) */
  compact?: boolean;
};

export function DealDescription({ content, className, compact }: DealDescriptionProps) {
  if (!content.trim()) return null;

  return (
    <div
      className={cn(
        "text-[var(--muted-foreground)] leading-relaxed [&_a]:text-[var(--primary)] [&_a]:underline [&_a]:underline-offset-2",
        compact && "prose-p:my-0.5 prose-ul:my-1 prose-li:my-0",
        !compact && "prose-p:my-1 prose-ul:my-2 prose-li:my-0",
        className
      )}
    >
      <ReactMarkdown
        components={{
          p: ({ children }) => <p className={compact ? "mb-1 last:mb-0" : "mb-2 last:mb-0"}>{children}</p>,
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
