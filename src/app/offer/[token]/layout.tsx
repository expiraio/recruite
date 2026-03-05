import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lettre d'offre | CVthèque",
  description: "Consulter et accepter une lettre d'offre.",
  robots: { index: false, follow: true },
};

export default function OfferLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
