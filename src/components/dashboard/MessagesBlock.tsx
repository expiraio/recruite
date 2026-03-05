"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Send, MessageSquare, User, ChevronLeft, Loader2 } from "lucide-react";

type ConversationSummary = {
  id: string;
  otherUserId: string;
  otherName: string;
  lastMessage: { content: string; senderId: string; createdAt: string; readAt: string | null } | null;
  unreadCount: number;
  updatedAt: string;
};

type MessageItem = {
  id: string;
  senderId: string;
  content: string;
  readAt: string | null;
  createdAt: string;
};

export function MessagesBlock({ className = "" }: { className?: string }) {
  const searchParams = useSearchParams();
  const withUserId = searchParams.get("with");

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [otherName, setOtherName] = useState<string>("");
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState("");
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [listReady, setListReady] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const openedForUserIdRef = useRef<string | null>(null);
  const listFetched = useRef(false);
  const lastMessageCreatedAtRef = useRef<string | null>(null);

  const fetchConversations = useCallback(async () => {
    const res = await fetch("/api/messages/conversations");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.error ?? "Impossible de charger les conversations.");
      return;
    }
    setConversations(data.conversations ?? []);
  }, []);

  useEffect(() => {
    setLoadingList(true);
    fetch("/api/messages/conversations")
      .then((r) => r.json().then((data: { conversations?: ConversationSummary[]; error?: string }) => ({ ok: r.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) {
          toast.error(data.error ?? "Impossible de charger les conversations.");
          return;
        }
        setConversations(data.conversations ?? []);
        listFetched.current = true;
        setListReady(true);
      })
      .catch(() => toast.error("Une erreur s'est produite. Réessayez."))
      .finally(() => setLoadingList(false));
  }, []);

  const openConversation = useCallback(
    async (convId: string, other?: string) => {
      setSelectedId(convId);
      if (other) setOtherName(other);
      setMessages([]);
      setNextCursor(null);
      setLoadingThread(true);
      try {
        const res = await fetch(`/api/messages/conversations/${convId}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast.error("Conversation introuvable");
          return;
        }
        setOtherName(data.conversation?.otherName ?? "Utilisateur");
        setMessages(data.messages ?? []);
        setNextCursor(data.nextCursor ?? null);
        setCurrentUserId(data.currentUserId ?? null);
        await fetch(`/api/messages/conversations/${convId}/read`, { method: "PATCH" });
        fetchConversations();
      } finally {
        setLoadingThread(false);
      }
    },
    [fetchConversations]
  );

  const openOrCreateWithUser = useCallback(
    async (otherUserId: string) => {
      setLoadingThread(true);
      try {
        const res = await fetch("/api/messages/conversations");
        const fresh = await res.json().catch(() => ({}));
        const list = fresh.conversations ?? [];
        const existing = list.find((c: ConversationSummary) => c.otherUserId === otherUserId);
        if (existing) {
          await openConversation(existing.id, existing.otherName);
          return;
        }
        const postRes = await fetch("/api/messages/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ otherUserId }),
        });
        const postData = await postRes.json().catch(() => ({}));
        if (!postRes.ok) {
          toast.error(postData.error ?? "Impossible d'ouvrir la conversation");
          return;
        }
        const conv = postData.conversation;
        if (conv) {
          setConversations((prev) => [conv, ...prev]);
          await openConversation(conv.id, conv.otherName);
        }
      } finally {
        setLoadingThread(false);
      }
    },
    [openConversation]
  );

  useEffect(() => {
    if (!withUserId) {
      openedForUserIdRef.current = null;
      return;
    }
    if (!listReady) return;
    if (openedForUserIdRef.current === withUserId) return;
    openedForUserIdRef.current = withUserId;
    openOrCreateWithUser(withUserId);
  }, [withUserId, listReady, openOrCreateWithUser]);

  useEffect(() => {
    if (!selectedId) return;
    const conv = conversations.find((c) => c.id === selectedId);
    if (conv) setOtherName(conv.otherName);
  }, [selectedId, conversations]);

  const fetchNewMessagesForThread = useCallback(async () => {
    if (!selectedId || messages.length === 0) return;
    const last = messages[messages.length - 1];
    const after = last?.createdAt;
    if (!after) return;
    const res = await fetch(
      `/api/messages/conversations/${selectedId}?afterCreatedAt=${encodeURIComponent(after)}`
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return;
    const newer = (data.messages ?? []) as MessageItem[];
    if (newer.length > 0) {
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const toAdd = newer.filter((m) => !seen.has(m.id));
        return toAdd.length ? [...prev, ...toAdd] : prev;
      });
      fetchConversations();
    }
  }, [selectedId, messages, fetchConversations]);

  useEffect(() => {
    function onFocus() {
      if (!listFetched.current) return;
      fetch("/api/messages/conversations")
        .then((r) => r.json())
        .then((data) => {
          setConversations(data.conversations ?? []);
        })
        .catch(() => {});
      fetchNewMessagesForThread();
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [fetchNewMessagesForThread]);

  const POLL_INTERVAL_MS = 12_000;
  useEffect(() => {
    if (typeof document === "undefined") return;
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      fetchConversations();
      const after = lastMessageCreatedAtRef.current;
      if (selectedId && after) {
        fetch(
          `/api/messages/conversations/${selectedId}?afterCreatedAt=${encodeURIComponent(after)}`
        )
          .then((r) => r.json())
          .then((data) => {
            const newer = (data.messages ?? []) as MessageItem[];
            if (newer.length > 0) {
              setMessages((prev) => {
                const seen = new Set(prev.map((m) => m.id));
                const toAdd = newer.filter((m) => !seen.has(m.id));
                return toAdd.length ? [...prev, ...toAdd] : prev;
              });
              fetchConversations();
            }
          })
          .catch(() => {});
      }
    };
    const id = setInterval(tick, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [selectedId, fetchConversations]);

  async function sendMessage() {
    const text = input.trim();
    if (!text || !selectedId || sending) return;
    setSending(true);
    setInput("");
    try {
      const res = await fetch(`/api/messages/conversations/${selectedId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Envoi impossible");
        setInput(text);
        return;
      }
      if (data.message) {
        setMessages((prev) => [...prev, data.message]);
      }
      fetchConversations();
    } finally {
      setSending(false);
    }
  }

  async function loadMoreMessages() {
    if (!selectedId || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/messages/conversations/${selectedId}?cursor=${encodeURIComponent(nextCursor)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return;
      const older = data.messages ?? [];
      if (older.length > 0) {
        setMessages((prev) => [...older, ...prev]);
      }
      setNextCursor(data.nextCursor ?? null);
    } finally {
      setLoadingMore(false);
    }
  }

  function formatDate(dateStr: string) {
    const d = new Date(dateStr);
    const now = new Date();
    const today = now.toDateString() === d.toDateString();
    if (today) return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (yesterday.toDateString() === d.toDateString()) return "Hier " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }

  useEffect(() => {
    const last = messages.length > 0 ? messages[messages.length - 1] : null;
    lastMessageCreatedAtRef.current = last?.createdAt ?? null;
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const totalUnread = conversations.reduce((s, c) => s + (c.unreadCount ?? 0), 0);

  return (
    <div className={`flex h-[calc(100vh-12rem)] min-h-[400px] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] ${className}`}>
      {/* Conversation list */}
      <div
        className={`flex w-full flex-col border-r border-[var(--border)] bg-[var(--muted)]/20 md:w-80 ${
          selectedId ? "hidden md:flex" : ""
        }`}
      >
        <div className="border-b border-[var(--border)] p-3">
          <h2 className="font-semibold text-[var(--foreground)]">Messages</h2>
          <p className="text-xs text-[var(--muted-foreground)]">
            {totalUnread > 0 ? `${totalUnread} non lu${totalUnread > 1 ? "s" : ""}` : "Conversations avec vos contacts"}
          </p>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loadingList ? (
            <div className="space-y-2 p-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-lg bg-[var(--muted)]" />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <MessageSquare className="h-12 w-12 text-[var(--muted-foreground)]/50" />
              <p className="text-sm text-[var(--muted-foreground)]">Aucune conversation</p>
              <p className="text-xs text-[var(--muted-foreground)]">Les échanges avec vos connexions apparaîtront ici.</p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border)]" aria-label="Liste des conversations">
              {conversations.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => openConversation(c.id, c.otherName)}
                    className={`flex w-full items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-[var(--muted)]/50 ${
                      selectedId === c.id ? "bg-[var(--primary)]/10" : ""
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/20 text-[var(--primary)]">
                      <User className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-[var(--foreground)]">{c.otherName}</p>
                      {c.lastMessage && (
                        <p className="truncate text-xs text-[var(--muted-foreground)]">
                          {c.lastMessage.content}
                        </p>
                      )}
                    </div>
                    {c.unreadCount > 0 && (
                      <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--primary)] px-1.5 text-xs font-medium text-white">
                        {c.unreadCount > 99 ? "99+" : c.unreadCount}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Thread */}
      <div className={`flex flex-1 flex-col ${!selectedId ? "hidden md:flex" : ""}`}>
        {!selectedId ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-[var(--muted-foreground)]">
            <MessageSquare className="h-16 w-16 opacity-50" />
            <p className="text-sm">Sélectionnez une conversation ou démarrez-en une depuis votre réseau.</p>
            <p className="text-xs">Seuls les utilisateurs connectés peuvent échanger des messages.</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 border-b border-[var(--border)] px-3 py-2">
              <Button
                variant="ghost"
                size="sm"
                className="md:hidden"
                onClick={() => setSelectedId(null)}
                aria-label="Retour aux conversations"
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/20 text-[var(--primary)]">
                <User className="h-4 w-4" />
              </div>
              <p className="truncate font-medium text-[var(--foreground)]">{otherName}</p>
            </div>

            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {loadingThread ? (
                  <div className="flex justify-center py-8" role="status" aria-live="polite">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" aria-hidden />
                    <span className="sr-only">Chargement de la conversation…</span>
                  </div>
                ) : (
                  <>
                    {nextCursor && (
                      <div className="flex justify-center py-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={loadMoreMessages}
                          disabled={loadingMore}
                          className="text-xs text-[var(--muted-foreground)]"
                          aria-label="Charger les messages plus anciens"
                          aria-busy={loadingMore}
                        >
                          {loadingMore ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : "Anciens messages"}
                        </Button>
                      </div>
                    )}
                    {messages.map((m) => {
                  const mine = currentUserId === m.senderId;
                  return (
                    <div
                      key={m.id}
                      className={`flex ${mine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2 ${
                          mine
                            ? "bg-[var(--primary)] text-white"
                            : "bg-[var(--muted)] text-[var(--foreground)]"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words text-sm">{m.content}</p>
                        <p className={`mt-0.5 text-xs ${mine ? "text-white/80" : "text-[var(--muted-foreground)]"}`}>
                          {formatDate(m.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                  <div ref={messagesEndRef} />
                  </>
                )}
              </div>
            </div>

            <form
              className="flex gap-2 border-t border-[var(--border)] p-3"
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Écrivez un message…"
                className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:border-[var(--primary)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                disabled={sending}
              />
              <Button type="submit" size="icon" disabled={sending || !input.trim()} className="shrink-0 rounded-xl">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
