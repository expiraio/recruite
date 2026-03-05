"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useRecruiterChat } from "@/hooks/useRecruiterChat";
import { toast } from "sonner";
import { Copy, PlusCircle } from "lucide-react";

const SUGGESTIONS = [
  "Développeurs React avec 3 ans d'expérience",
  "Candidats à Paris ou télétravail",
  "Profils DevOps avec Kubernetes",
  "Comment créer une alerte de recherche ?",
  "Comment filtrer par compétences ?",
  "Révéler le contact d'un candidat",
];

export function RecruiterChatBlock() {
  const { messages, input, setInput, loading, sendMessage, startNewConversation } = useRecruiterChat();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    sendMessage(text);
  }

  return (
    <Card className="flex max-h-[calc(100vh-12rem)] flex-col overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)]">
      <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-[var(--border)] py-4">
        <div>
          <h2 className="text-lg font-semibold text-[var(--foreground)]">Assistant recruteur</h2>
          <p className="text-sm text-[var(--muted-foreground)]">
            Recherchez des candidats en langage naturel (ex. &quot;développeurs React à Paris, 5 ans d&apos;exp.&quot;) ou posez des questions sur la plateforme.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link href="/dashboard/search">
            <Button variant="outline" size="sm" className="rounded-full">Recherche candidats</Button>
          </Link>
          {messages.length > 0 && (
            <Button variant="ghost" size="sm" className="rounded-full gap-1.5" onClick={startNewConversation}>
              <PlusCircle className="h-4 w-4" /> Nouvelle conversation
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col overflow-hidden p-0">
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length === 0 && (
            <div className="space-y-3">
              <p className="text-center text-sm text-[var(--muted-foreground)]">
                Essayez une recherche ou une suggestion :
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => sendMessage(label)}
                    disabled={loading}
                    className="rounded-full border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 disabled:opacity-50"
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
                className={`group relative max-w-[85%] rounded-xl px-4 py-2.5 text-sm ${
                  m.role === "user"
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                    : "bg-[var(--muted)] text-[var(--foreground)]"
                }`}
              >
                <span className="whitespace-pre-wrap break-words">{m.content}</span>
                {m.role === "assistant" && m.content && (
                  <button
                    type="button"
                    onClick={() => { navigator.clipboard.writeText(m.content).then(() => toast.success("Copié")); }}
                    className="absolute -top-1 -right-1 rounded-full border border-[var(--border)] bg-[var(--card)] p-1.5 opacity-0 shadow transition-opacity group-hover:opacity-100 hover:bg-[var(--muted)]"
                    title="Copier"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl bg-[var(--muted)] px-4 py-2.5 text-sm text-[var(--muted-foreground)]">
                <span className="inline-flex gap-0.5">
                  <span className="animate-bounce" style={{ animationDelay: "0ms" }}>.</span>
                  <span className="animate-bounce" style={{ animationDelay: "150ms" }}>.</span>
                  <span className="animate-bounce" style={{ animationDelay: "300ms" }}>.</span>
                </span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
        <form onSubmit={handleSend} className="border-t border-[var(--border)] p-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Recherche ou question... (Entrée pour envoyer)"
              className="flex-1 rounded-xl border border-[var(--input)] bg-transparent px-4 py-2.5 text-sm placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
              maxLength={4000}
              disabled={loading}
            />
            <Button type="submit" size="sm" disabled={loading || !input.trim()} className="rounded-full px-5">
              Envoyer
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
