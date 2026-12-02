import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Kalam } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { AppShell } from "@/components/shell/AppShell";

// Geist for the app itself: plain, exact and calm next to the handwritten board.
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });
// A handwriting face for the whiteboard; it includes Devanagari for Hindi labels.
const kalam = Kalam({ subsets: ["latin", "devanagari"], weight: ["300", "400", "700"], variable: "--font-kalam", display: "swap" });

export const metadata: Metadata = {
  title: "ConceptAI · An AI teacher on a live chalkboard",
  description: "An AI teacher that explains any topic step by step on a chalkboard, out loud, with follow-up questions, practice and exam-ready notes.",
};

export const viewport: Viewport = {
  themeColor: "#eef0f3",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${kalam.variable}`}>
      <body className="bg-bg font-sans text-fg antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
