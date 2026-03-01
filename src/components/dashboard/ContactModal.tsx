"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { ContactForm } from "@/components/public/ContactForm";
import { Mail, User } from "lucide-react";

const CONTACT_EMAIL = "contact@cvtheque.com";
const CONTACT_NAME = "Équipe CVthèque";

type ContactModalContextValue = {
  openContactModal: () => void;
};

const ContactModalContext = createContext<ContactModalContextValue | null>(null);

export function useContactModal(): ContactModalContextValue {
  const ctx = useContext(ContactModalContext);
  if (!ctx) return { openContactModal: () => {} };
  return ctx;
}

export function ContactModalProvider({
  children,
  defaultEmail,
  defaultName,
}: {
  children: React.ReactNode;
  defaultEmail?: string | null;
  defaultName?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const openContactModal = useCallback(() => setOpen(true), []);

  return (
    <ContactModalContext.Provider value={{ openContactModal }}>
      {children}
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Nous contacter"
        description="Contacter l'équipe CVthèque"
        className="max-w-md"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/50 p-4">
            <p className="mb-2 text-sm font-medium text-[var(--muted-foreground)]">
              Coordonnées de l’équipe
            </p>
            <div className="flex flex-col gap-1.5 text-sm text-[var(--foreground)]">
              <span className="flex items-center gap-2">
                <User className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                {CONTACT_NAME}
              </span>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="flex items-center gap-2 hover:text-[var(--primary)] hover:underline"
              >
                <Mail className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                {CONTACT_EMAIL}
              </a>
            </div>
          </div>
          <ContactForm
            defaultSubject="support"
            defaultCompany={null}
            defaultName={defaultName}
            defaultEmail={defaultEmail}
            onSuccess={() => setOpen(false)}
          />
        </div>
      </Dialog>
    </ContactModalContext.Provider>
  );
}
