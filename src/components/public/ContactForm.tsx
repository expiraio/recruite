"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Send, CheckCircle, AlertCircle } from "lucide-react";

type Subject = "enterprise" | "support" | "partenaire" | "other" | "candidate_devis";

const SUBJECT_LABELS: Record<Subject, string> = {
  enterprise: "Plan Enterprise (devis, démo)",
  support: "Support technique",
  partenaire: "Devenir partenaire",
  other: "Autre",
  candidate_devis: "Devis candidat (services)",
};

export function ContactForm({
  defaultSubject,
  defaultCompany,
  defaultName,
  defaultEmail,
  onSuccess,
}: {
  defaultSubject?: Subject | null;
  defaultCompany?: string | null;
  defaultName?: string | null;
  defaultEmail?: string | null;
  onSuccess?: () => void;
}) {
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [name, setName] = useState(defaultName ?? "");
  const [company, setCompany] = useState(defaultCompany ?? "");
  const [subject, setSubject] = useState<Subject>(defaultSubject ?? "enterprise");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
  const [submitMessage, setSubmitMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setSubmitStatus("idle");
    setSubmitMessage("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, company: company || undefined, subject, message }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error ?? "Envoi impossible. Réessayez.";
        setSubmitStatus("error");
        setSubmitMessage(msg);
        toast.error(msg);
        return;
      }
      setSubmitStatus("success");
      setSubmitMessage("Message envoyé. Nous vous recontacterons rapidement.");
      toast.success("Message envoyé. Nous vous recontacterons rapidement.");
      setName("");
      setEmail("");
      setCompany("");
      setMessage("");
      onSuccess?.();
    } catch {
      const msg = "Une erreur réseau s'est produite. Réessayez.";
      setSubmitStatus("error");
      setSubmitMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        tabIndex={-1}
      >
        {submitStatus === "success" && submitMessage}
        {submitStatus === "error" && submitMessage}
      </div>
      {submitStatus === "success" && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--status-success)] bg-[var(--status-success-bg)] px-4 py-3 text-sm text-[var(--status-success)]">
          <CheckCircle className="h-5 w-5 shrink-0" />
          <span>{submitMessage}</span>
        </div>
      )}
      {submitStatus === "error" && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--destructive)] bg-[var(--destructive)]/10 px-4 py-3 text-sm text-[var(--destructive)]">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{submitMessage}</span>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="contact-name">Nom *</Label>
          <Input
            id="contact-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jean Dupont"
            required
            maxLength={200}
            className="rounded-xl border-[var(--input)]"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contact-email">Email *</Label>
          <Input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="jean@entreprise.com"
            required
            className="rounded-xl border-[var(--input)]"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="contact-company">Entreprise</Label>
        <Input
          id="contact-company"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="Nom de l'entreprise"
          maxLength={200}
          className="rounded-xl border-[var(--input)]"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="contact-subject">Sujet *</Label>
        <select
          id="contact-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value as Subject)}
          className="h-10 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-[var(--foreground)]"
        >
          {(Object.entries(SUBJECT_LABELS) as [Subject, string][]).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="contact-message">Message *</Label>
        <textarea
          id="contact-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Décrivez votre besoin (devis Enterprise, question support...)"
          required
          minLength={10}
          maxLength={5000}
          rows={5}
          className="w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-[var(--foreground)]"
        />
      </div>
      <Button type="submit" disabled={loading} className="gap-2 rounded-full" aria-busy={loading}>
        <Send className="h-4 w-4" />
        {loading ? <span role="status">Envoi…</span> : "Envoyer"}
      </Button>
    </form>
  );
}
