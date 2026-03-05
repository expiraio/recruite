import type { Metadata, Viewport } from "next";
import { Outfit, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { SessionProvider } from "@/components/providers/SessionProvider";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CVthèque | Plateforme recrutement candidats et recruteurs, tous secteurs",
    template: "%s | CVthèque",
  },
  description:
    "CVthèque : plateforme de recrutement tous secteurs. Parsing CV, scoring IA, recherche candidats, offres d'emploi, conseils carrière. Candidats et recruteurs B2B.",
  keywords: [
    "CVthèque",
    "recrutement",
    "candidats",
    "recruteurs",
    "plateforme recrutement",
    "offres d'emploi",
    "emploi France",
    "candidature gratuite",
    "tous secteurs",
    "score de match",
    "assistant IA recrutement",
  ],
  authors: [{ name: "CVthèque", url: "https://cvtheque.fr" }],
  creator: "CVthèque",
  publisher: "CVthèque",
  metadataBase: process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL) : undefined,
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "CVthèque",
    title: "CVthèque | Plateforme recrutement candidats et recruteurs, tous secteurs",
    description: "Plateforme de recrutement tous secteurs : candidats, recruteurs, offres d'emploi, conseils carrière.",
  },
  other: {
    "geo.region": "FR",
    "geo.country": "FR",
    "geo.placename": "France",
  },
  twitter: {
    card: "summary_large_image",
    title: "CVthèque | Plateforme recrutement candidats et recruteurs",
    description: "Connectez candidats et recruteurs. Offres d'emploi, recherche IA, score de match. Inscription gratuite.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#2563eb",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${outfit.variable} ${jetbrainsMono.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
        <SessionProvider>{children}</SessionProvider>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
