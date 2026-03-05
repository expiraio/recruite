"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useCandidateChat } from "@/hooks/useCandidateChat";
import { useRecruiterChat } from "@/hooks/useRecruiterChat";
import { toast } from "sonner";
import { Copy, PlusCircle, Send } from "lucide-react";

const POPUP_WIDTH = 392;

const CANDIDATE_PROMPTS = [
  "Améliorer mon résumé",
  "Compétences à ajouter",
  "Conseils pour le profil",
  "Préparer un entretien",
  "Lettre de motivation",
  "Négocier mon salaire",
];
const RECRUITER_PROMPTS = [
  "Dev React 3 ans exp.",
  "Candidats Paris ou remote",
  "Profils DevOps / Kubernetes",
  "Comment créer une alerte ?",
  "Filtrer par compétences",
  "Révéler un contact",
];

function ChatMessageContent({ content }: { content: string }) {
  return (
    <span className="whitespace-pre-wrap break-words">
      {content}
    </span>
  );
}

export function AgentChatPopup({ role }: { role: string }) {
  const [open, setOpen] = useState(false);
  const candidateChat = useCandidateChat();
  const recruiterChat = useRecruiterChat();
  const isCandidate = role === "candidate";
  const { messages, input, setInput, loading, sendMessage, startNewConversation } = isCandidate ? candidateChat : recruiterChat;
  const suggestedPrompts = isCandidate ? CANDIDATE_PROMPTS : RECRUITER_PROMPTS;
  const bottomRef = useRef<HTMLDivElement>(null);

  const copyMessage = useCallback((text: string) => {
    navigator.clipboard.writeText(text).then(() => toast.success("Copié dans le presse-papier"));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    sendMessage(text);
  }

  if (role !== "candidate" && role !== "recruiter") return null;

  return (
    <>
      {/* Backdrop when open (mobile-friendly) */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[2px] transition-opacity lg:bg-transparent lg:backdrop-blur-none"
          aria-hidden
          onClick={() => setOpen(false)}
        />
      )}

      {/* Popup panel (above FAB) */}
      <div
        className="fixed right-4 bottom-24 z-50 flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl transition-all duration-300 ease-out"
        style={{
          width: "calc(100vw - 2rem)",
          maxWidth: POPUP_WIDTH,
          height: open ? "min(560px, 70vh)" : 0,
          opacity: open ? 1 : 0,
          pointerEvents: open ? "auto" : "none",
          transform: open ? "scale(1) translateY(0)" : "scale(0.96) translateY(8px)",
        }}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border bg-muted/50 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
              <svg
                className="h-5 w-5 text-primary"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Assistant CVthèque</h3>
              <p className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                </span>
                En ligne
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => startNewConversation()}
                className="rounded-lg p-2 text-[var(--muted-foreground)] transition-colors hover:bg-muted hover:text-[var(--foreground)]"
                title="Nouvelle conversation"
                aria-label="Nouvelle conversation"
              >
                <PlusCircle className="h-5 w-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
            className="rounded-lg p-2 text-[var(--muted-foreground)] transition-colors hover:bg-muted hover:text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-ring"
            aria-label="Fermer le chat"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length === 0 && (
            <div className="space-y-3">
              <p className="text-center text-xs text-[var(--muted-foreground)]">
                Choisissez une suggestion ou écrivez votre question. Entrée pour envoyer.
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {suggestedPrompts.map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => sendMessage(label)}
                    disabled={loading}
                    className="rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] font-medium text-[var(--foreground)] transition-colors hover:bg-muted hover:text-primary disabled:opacity-50"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`group relative max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                  m.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
              >
                <ChatMessageContent content={m.content} />
                {m.role === "assistant" && m.content && (
                  <button
                    type="button"
                    onClick={() => copyMessage(m.content)}
                    className="absolute -top-1 -right-1 rounded-full bg-background p-1 shadow border border-border opacity-0 group-hover:opacity-100 transition-opacity hover:bg-muted"
                    aria-label="Copier la réponse"
                    title="Copier"
                  >
                    <Copy className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                  </button>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-muted px-4 py-2.5 text-sm text-[var(--muted-foreground)]">
                <span className="inline-flex gap-1">
                  <span className="animate-bounce" style={{ animationDelay: "0ms" }}>.</span>
                  <span className="animate-bounce" style={{ animationDelay: "150ms" }}>.</span>
                  <span className="animate-bounce" style={{ animationDelay: "300ms" }}>.</span>
                </span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={handleSend}
          className="shrink-0 border-t border-border bg-muted/30 p-3"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Écrivez un message... (Entrée pour envoyer)"
              className="flex-1 rounded-xl border border-input bg-background px-4 py-2.5 text-sm placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-ring"
              maxLength={4000}
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
              aria-label="Envoyer"
            >
              <Send className="h-5 w-5" />
            </button>
          </div>
        </form>
      </div>

      {/* FAB */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="fixed right-4 bottom-4 z-50 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg transition-all hover:scale-105 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
        style={{
          transform: open ? "scale(0)" : "scale(1)",
          opacity: open ? 0 : 1,
          pointerEvents: open ? "none" : "auto",
        }}
        aria-label={open ? "Fermer le chat" : "Ouvrir l’assistant"}
      >
        {open ? (
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
        )}
      </button>
    </>
  );
}
