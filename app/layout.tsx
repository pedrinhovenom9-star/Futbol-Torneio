import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "⚽ Torneio de Futebol",
  description: "Sistema de gerenciamento de torneios de futebol",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="pitch-bg min-h-screen">{children}</body>
    </html>
  );
}
