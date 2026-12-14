"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, X, ShieldCheck, LogOut, UserCircle2, SlidersHorizontal } from "lucide-react";
import type { SafeUser } from "@/lib/auth";

const ROLE_LABELS: Record<SafeUser["role"], string> = {
  buyer_investor: "Buyer / Investor",
  seller: "Seller",
  admin_reviewer: "Reviewer / Admin",
};

export function Navbar({ user }: { user: SafeUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
      setMenuOpen(false);
    }
  }

  const canUseRequirements =
    user?.role === "buyer_investor" || user?.role === "admin_reviewer";

  const linkClass = (href: string) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      pathname === href
        ? "bg-emerald-50 text-emerald-800"
        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold text-lg tracking-tight text-slate-900"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white text-sm font-bold">
              J3
            </span>
            <span>Jomi360</span>
            <span className="hidden sm:inline-block text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Dhaka Pilot
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            <Link href="/" className={linkClass("/")}>
              Overview
            </Link>
            {canUseRequirements ? (
              <Link href="/requirements" className={linkClass("/requirements")}>
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="h-4 w-4" />
                  Buyer Requirements
                </span>
              </Link>
            ) : null}
            {user ? (
              <Link href="/profile" className={linkClass("/profile")}>
                <span className="inline-flex items-center gap-1.5">
                  <UserCircle2 className="h-4 w-4" />
                  Profile &amp; Privacy
                </span>
              </Link>
            ) : null}
            {user?.role === "admin_reviewer" ? (
              <Link href="/admin" className={linkClass("/admin")}>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" />
                  Admin Audit
                </span>
              </Link>
            ) : null}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <div className="text-right leading-tight">
                <div className="text-sm font-semibold text-slate-900">{user.name}</div>
                <div className="text-xs text-slate-500">
                  {ROLE_LABELS[user.role]}
                  {user.role === "buyer_investor"
                    ? ` · ${user.activeMode === "investor" ? "Investor mode" : "Buyer mode"}`
                    : ""}
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors"
              >
                Create account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen ? (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          <Link
            href="/"
            className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
            onClick={() => setMenuOpen(false)}
          >
            Overview
          </Link>
          {canUseRequirements ? (
            <Link
              href="/requirements"
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
              onClick={() => setMenuOpen(false)}
            >
              Buyer Requirements
            </Link>
          ) : null}
          {user ? (
            <>
              <Link
                href="/profile"
                className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                onClick={() => setMenuOpen(false)}
              >
                Profile &amp; Privacy
              </Link>
              {user.role === "admin_reviewer" ? (
                <Link
                  href="/admin"
                  className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                  onClick={() => setMenuOpen(false)}
                >
                  Admin Audit
                </Link>
              ) : null}
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-rose-700 hover:bg-rose-50"
              >
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </>
          ) : (
            <div className="pt-2 flex flex-col gap-2">
              <Link
                href="/login"
                className="block text-center px-3 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-700"
                onClick={() => setMenuOpen(false)}
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="block text-center px-3 py-2 rounded-lg text-sm font-semibold bg-emerald-700 text-white"
                onClick={() => setMenuOpen(false)}
              >
                Create account
              </Link>
            </div>
          )}
        </div>
      ) : null}
    </header>
  );
}
