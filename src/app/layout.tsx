import type { Metadata } from "next";
import "./globals.css";
import { getCurrentAuth } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { Footer } from "@/components/Footer";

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
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#f4f5ef] text-[#0b1714] antialiased">
        <AppShell user={auth?.user ?? null}>
          {children}
        </AppShell>
        <Footer />
      </body>
    </html>
  );
}
