"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Compass,
  FilePlus2,
  LogOut,
  MapPinned,
  Menu,
  ShieldCheck,
  SlidersHorizontal,
  UserCircle2,
  X,
} from "lucide-react";
import type { SafeUser } from "@/lib/auth";

const ROLE_LABELS: Record<SafeUser["role"], string> = {
  buyer_investor: "Buyer / Investor",
  seller: "Seller",
  admin_reviewer: "Reviewer / Admin",
};

const APP_ROUTES = [
  "/marketplace",
  "/listings",
  "/requirements",
  "/advisor",
  "/seller",
  "/admin",
  "/profile",
];

export function AppShell({
  user,
  children,
}: {
  user: SafeUser | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const isAppWorkspace = APP_ROUTES.some((r) => pathname.startsWith(r));

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
      setDrawerOpen(false);
    }
  }

  const navItems = [
    {
      href: "/marketplace",
      label: "Marketplace & Map",
      icon: MapPinned,
      visible: true,
    },
    {
      href: "/requirements",
      label: "Buyer Requirements",
      icon: SlidersHorizontal,
      visible: !user || user.role === "buyer_investor" || user.role === "admin_reviewer",
    },
    {
      href: "/advisor",
      label: "Investment Advisor",
      icon: Compass,
      visible: !user || user.role === "buyer_investor" || user.role === "admin_reviewer",
    },
    {
      href: "/seller",
      label: "Seller Portal",
      icon: FilePlus2,
      visible: user?.role === "seller" || user?.role === "admin_reviewer",
    },
    {
      href: "/admin",
      label: "Admin Review & Audit",
      icon: ShieldCheck,
      visible: user?.role === "admin_reviewer",
    },
    {
      href: "/profile",
      label: "Profile & Privacy",
      icon: UserCircle2,
      visible: Boolean(user),
    },
  ].filter((item) => item.visible);

  if (!isAppWorkspace) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f4f5ef] text-[#0b1714]">
        <header className="sticky top-0 z-40 bg-[#0b1714] text-white border-b border-[#263d35]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              <Link href="/" className="flex items-center gap-2.5 font-bold text-lg tracking-tight">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#d4f36a] text-[#0b1714] text-sm font-extrabold">
                  J3
                </span>
                <span>Jomi360</span>
                <span className="hidden sm:inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#142520] text-[#d4f36a] border border-[#263d35]">
                  Dhaka Pilot
                </span>
              </Link>
              <nav className="hidden md:flex items-center gap-1" aria-label="Public navigation">
                <Link
                  href="/marketplace"
                  className="px-3 py-1.5 rounded-lg text-sm font-medium text-[#e8f1e9] hover:bg-[#142520] hover:text-[#d4f36a] transition-colors"
                >
                  Marketplace
                </Link>
                <Link
                  href="/advisor"
                  className="px-3 py-1.5 rounded-lg text-sm font-medium text-[#e8f1e9] hover:bg-[#142520] hover:text-[#d4f36a] transition-colors"
                >
                  Investment Advisor
                </Link>
                <Link
                  href="/requirements"
                  className="px-3 py-1.5 rounded-lg text-sm font-medium text-[#e8f1e9] hover:bg-[#142520] hover:text-[#d4f36a] transition-colors"
                >
                  Requirements
                </Link>
              </nav>
            </div>

            <div className="flex items-center gap-2.5">
              {user ? (
                <>
                  <Link
                    href={user.role === "seller" ? "/seller" : "/marketplace"}
                    className="px-4 py-2 rounded-lg text-sm font-bold bg-[#d4f36a] text-[#0b1714] hover:bg-[#c5e852] transition-colors"
                  >
                    Open Workspace
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="px-3 py-2 rounded-lg text-sm font-medium text-[#e8f1e9] hover:bg-[#142520]"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="px-4 py-2 rounded-lg text-sm font-bold bg-[#d4f36a] text-[#0b1714] hover:bg-[#c5e852] transition-colors"
                  >
                    Create account
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0b1714] text-white">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#263d35]">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-base tracking-tight">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#d4f36a] text-[#0b1714] text-sm font-extrabold">
            J3
          </span>
          <span>Jomi360</span>
        </Link>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#142520] text-[#d4f36a] border border-[#263d35]">
          Pilot
        </span>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1.5" aria-label="Workspace navigation">
        {navItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                active
                  ? "bg-[#d4f36a] text-[#0b1714] font-semibold"
                  : "text-[#e8f1e9] hover:bg-[#142520] hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#263d35]">
        {user ? (
          <div className="rounded-xl bg-[#142520] border border-[#263d35] p-3 space-y-2.5">
            <div>
              <div className="text-sm font-semibold text-white truncate">{user.name}</div>
              <div className="text-[11px] text-[#d4f36a] font-medium">
                {ROLE_LABELS[user.role]}
                {user.role === "buyer_investor"
                  ? ` · ${user.activeMode === "investor" ? "Investor" : "Buyer"}`
                  : ""}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0b1714] text-[#e8f1e9] border border-[#263d35] hover:border-[#d4f36a] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <Link
              href="/login"
              className="block w-full text-center px-3 py-2 rounded-lg text-xs font-semibold bg-[#142520] text-white border border-[#263d35]"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="block w-full text-center px-3 py-2 rounded-lg text-xs font-bold bg-[#d4f36a] text-[#0b1714]"
            >
              Create account
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f4f5ef] text-[#0b1714]">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      ) : null}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-[#0b1714] text-white px-4 flex items-center justify-between border-b border-[#263d35]">
          <Link href="/" className="flex items-center gap-2 font-bold text-base">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#d4f36a] text-[#0b1714] text-xs font-extrabold">
              J3
            </span>
            <span>Jomi360</span>
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            aria-label="Toggle navigation"
            className="p-2 rounded-lg hover:bg-[#142520]"
          >
            {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
