import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Feedback entretien | CVthèque",
  description: "Formulaire de feedback après entretien.",
  robots: { index: false, follow: true },
};

export default function InterviewFeedbackLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
