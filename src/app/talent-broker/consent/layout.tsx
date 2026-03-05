import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Consentement Talent Broker | CVthèque",
  description: "Accepter ou refuser une recommandation scout Talent Broker.",
  robots: { index: false, follow: true },
};

export default function TalentBrokerConsentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
