import type { Metadata } from "next";
import {
  Noto_Sans_Bengali,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from "next/font/google";
import "./globals.css";
import { getCurrentAuth } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { Footer } from "@/components/Footer";
import { LanguageProvider } from "@/components/LanguageProvider";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bn",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Jomi360 — Verified Land Marketplace & Investment Advisor (Dhaka)",
  description:
    "Verified dalal-free land discovery and evidence-based investment decision support for Dhaka, Bangladesh.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let auth = null;
  try {
    auth = await getCurrentAuth();
  } catch {
    auth = null;
  }

  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${spaceGrotesk.variable} ${notoBengali.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-[#f4f5ef] text-[#0b1714] antialiased">
        <LanguageProvider>
          <AppShell user={auth?.user ?? null}>{children}</AppShell>
          <Footer />
        </LanguageProvider>
      </body>
    </html>
  );
}
