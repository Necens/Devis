import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Devis Rénovation — Necens Plus",
  description: "Base tarifaire, générateur de devis et assistant Mistral pour la rénovation.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
