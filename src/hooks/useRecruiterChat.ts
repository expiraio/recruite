"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
};

export function useRecruiterChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadConversation = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/recruiters/chat?conversationId=${id}`, { credentials: "include" });
      if (!res.ok) return;
      const data = await res.json();
      setMessages(
        (data.messages ?? []).map((m: ChatMessage) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt,
        }))
      );
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetch("/api/recruiters/chat")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = data?.conversations ?? [];
        if (list.length > 0 && list[0].id) {
          setConversationId(list[0].id);
          loadConversation(list[0].id);
        }
      })
      .catch(() => {});
  }, [loadConversation]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || loading) return;
      setInput("");
      setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", content: text }]);
      setLoading(true);
      try {
        const res = await fetch("/api/recruiters/chat", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            conversationId ? { message: text, conversationId } : { message: text }
          ),
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data?.error ?? "Une erreur s'est produite. Réessayez.");
          setMessages((prev) => prev.slice(0, -1));
          return;
        }
        if (data.conversationId) setConversationId(data.conversationId);
        setMessages((prev) => [
          ...prev,
          { id: data.messageId ?? `a-${Date.now()}`, role: "assistant", content: data.reply ?? "" },
        ]);
      } catch {
        toast.error("Une erreur réseau s'est produite. Réessayez.");
        setMessages((prev) => prev.slice(0, -1));
      } finally {
        setLoading(false);
      }
    },
    [conversationId, loading]
  );

  const startNewConversation = useCallback(() => {
    setConversationId(null);
    setMessages([]);
    setInput("");
  }, []);

  return {
    messages,
    input,
    setInput,
    loading,
    sendMessage,
    startNewConversation,
    conversationId,
  };
}
