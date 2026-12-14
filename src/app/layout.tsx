import type { Metadata } from "next";
import "./globals.css";
import { getCurrentAuth } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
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
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <Navbar user={auth?.user ?? null} />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
