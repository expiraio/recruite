"use client";

import { useRef, useCallback, useState } from "react";
import { Bold, Italic, Link2, List, Eye, Pencil } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type RichTextDescriptionProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  minRows?: number;
  className?: string;
  "aria-label"?: string;
};

function insertAtCursor(
  textarea: HTMLTextAreaElement,
  before: string,
  after: string,
  placeholder?: string
) {
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selected = textarea.value.slice(start, end);
  const text = placeholder ?? (selected || "texte");
  const insertion = before + text + after;
  const newValue = textarea.value.slice(0, start) + insertion + textarea.value.slice(end);
  const newCursor = start + before.length + text.length;
  return { newValue, newCursor };
}

export function RichTextDescription({
  id,
  value,
  onChange,
  placeholder = "Description (Markdown accepté : **gras**, *italique*, [lien](url), listes…)",
  label,
  minRows = 4,
  className,
  "aria-label": ariaLabel,
}: RichTextDescriptionProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);

  const wrap = useCallback(
    (before: string, after: string, placeholder?: string) => {
      const el = textareaRef.current;
      if (!el) return;
      const { newValue, newCursor } = insertAtCursor(el, before, after, placeholder);
      onChange(newValue);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(newCursor, newCursor);
      });
    },
    [onChange]
  );

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between gap-2">
        {label && (
          <Label htmlFor={id} className="text-sm font-medium">
            {label}
          </Label>
        )}
        <button
          type="button"
          onClick={() => setPreview((p) => !p)}
          className={cn(
            "flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]",
            !label && "ml-auto"
          )}
          aria-pressed={preview}
        >
            {preview ? (
              <>
                <Pencil className="h-3.5 w-3.5" />
                Écrire
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                Aperçu
              </>
            )}
          </button>
        </div>
      {!preview ? (
        <>
          <div className="flex flex-wrap gap-1 rounded-t-md border border-b-0 border-[var(--input)] bg-[var(--muted)]/30 px-2 py-1.5">
            <button
              type="button"
              onClick={() => wrap("**", "**")}
              className="rounded p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
              title="Gras"
              aria-label="Gras"
            >
              <Bold className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => wrap("*", "*")}
              className="rounded p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
              title="Italique"
              aria-label="Italique"
            >
              <Italic className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => wrap("[", "](https://)", "libellé du lien")}
              className="rounded p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
              title="Lien"
              aria-label="Insérer un lien"
            >
              <Link2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const el = textareaRef.current;
                if (!el) return;
                const start = el.selectionStart;
                const lineStart = el.value.lastIndexOf("\n", start - 1) + 1;
                const line = el.value.slice(lineStart, start);
                const hasBullet = /^[-*]\s/.test(line);
                const insertion = hasBullet ? "" : "- ";
                const newValue = el.value.slice(0, lineStart) + insertion + el.value.slice(lineStart);
                onChange(newValue);
                requestAnimationFrame(() => {
                  el.focus();
                  el.setSelectionRange(lineStart + insertion.length, lineStart + insertion.length);
                });
              }}
              className="rounded p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
              title="Liste à puces"
              aria-label="Liste à puces"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
          <Textarea
            ref={textareaRef}
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={minRows}
            className="rounded-t-none"
            aria-label={ariaLabel ?? label}
          />
        </>
      ) : (
        <div
          className="min-h-[120px] w-full rounded-md border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--muted-foreground)] prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-ul:my-2 prose-li:my-0"
          aria-live="polite"
        >
          {value.trim() ? (
            <ReactMarkdown
              components={{
                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                a: ({ href, children }) => (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--primary)] underline underline-offset-2"
                  >
                    {children}
                  </a>
                ),
              }}
            >
              {value}
            </ReactMarkdown>
          ) : (
            <span className="text-[var(--muted-foreground)]">{placeholder}</span>
          )}
        </div>
      )}
    </div>
  );
}
