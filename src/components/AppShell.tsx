"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Compass,
  FilePlus2,
  Globe,
  Inbox,
  LogOut,
  MapPinned,
  Menu,
  ShieldCheck,
  SlidersHorizontal,
  UserCircle2,
  X,
} from "lucide-react";
import { JomiLogo } from "@/components/JomiLogo";
import { useLanguage } from "@/components/LanguageProvider";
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
  "/enquiries",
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
  const { lang, toggleLang, t } = useLanguage();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
      label: t.sidebar.marketplaceMap,
      icon: MapPinned,
      visible: true,
    },
    {
      href: "/requirements",
      label: t.sidebar.requirements,
      icon: SlidersHorizontal,
      visible: !user || user.role === "buyer_investor" || user.role === "admin_reviewer",
    },
    {
      href: "/advisor",
      label: t.sidebar.advisor,
      icon: Compass,
      visible: !user || user.role === "buyer_investor" || user.role === "admin_reviewer",
    },
    {
      href: "/seller",
      label: t.sidebar.sellerPortal,
      icon: FilePlus2,
      visible: user?.role === "seller" || user?.role === "admin_reviewer",
    },
    {
      href: "/enquiries",
      label: t.sidebar.enquiries,
      icon: Inbox,
      visible: Boolean(user),
    },
    {
      href: "/admin",
      label: t.sidebar.admin,
      icon: ShieldCheck,
      visible: user?.role === "admin_reviewer",
    },
    {
      href: "/profile",
      label: t.sidebar.profile,
      icon: UserCircle2,
      visible: Boolean(user),
    },
  ].filter((item) => item.visible);

  if (!isAppWorkspace) {
    const isHome = pathname === "/";
    const publicLinks = [
      { href: "/", label: t.nav.home, active: isHome },
      { href: "/#about", label: t.nav.about, active: false },
      { href: "/marketplace", label: t.nav.marketplace, active: pathname === "/marketplace" },
      { href: "/advisor", label: t.nav.advisor, active: pathname === "/advisor" },
      { href: "/#contact", label: t.nav.contact, active: false },
    ];

    return (
      <div className="min-h-screen flex flex-col bg-[#f4f5ef] text-[#0b1714]">
        <header
          className={`z-50 w-full transition-all duration-300 ${
            isHome
              ? scrolled
                ? "fixed top-0 inset-x-0 bg-[#0b1714]/88 backdrop-blur-2xl border-b border-[#d4f36a]/20 shadow-[0_10px_32px_rgba(11,23,20,0.38)]"
                : "fixed top-0 inset-x-0 bg-gradient-to-b from-[#f4f5ef]/75 to-transparent"
              : "sticky top-0 bg-[#0b1714]/95 backdrop-blur-xl border-b border-[#263d35]"
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            {/* Left: Brand Logo */}
            <div className="flex items-center shrink-0">
              <Link
                href="/"
                className="inline-flex items-center hover:opacity-90 transition-opacity"
                aria-label="Jomi360 Home"
              >
                <JomiLogo variant={isHome && !scrolled ? "light" : "dark"} size="sm" />
              </Link>
            </div>

            {/* Center: Slim deep-forest liquid glass pill nav */}
            <nav
              aria-label="Public navigation"
              className="hidden md:flex items-center gap-1 rounded-full bg-[#10261f]/80 backdrop-blur-2xl border border-[#d4f36a]/30 p-1 shadow-[0_8px_24px_rgba(11,23,20,0.38),inset_0_1px_0_rgba(255,255,255,0.2)]"
            >
              {publicLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                    link.active
                      ? "bg-[#d4f36a] text-[#0b1714] shadow-sm font-bold"
                      : "text-white/95 hover:bg-white/15 hover:text-[#d4f36a]"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Right: Language toggle + Login + Lime Sign Up */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleLang}
                aria-label="Toggle language between English and Bangla"
                title={lang === "en" ? "Switch to Bangla" : "Switch to English"}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-white bg-[#10261f]/75 backdrop-blur-xl border border-white/25 hover:bg-[#1a3a30] transition-colors cursor-pointer whitespace-nowrap shadow-sm"
              >
                <Globe className="h-3.5 w-3.5 text-[#d4f36a]" />
                <span>{t.nav.toggleLabel}</span>
              </button>

              {user ? (
                <Link
                  href={user.role === "seller" ? "/seller" : "/marketplace"}
                  className="px-4 py-1.5 rounded-full text-xs font-bold bg-[#d4f36a] text-[#0b1714] hover:bg-[#c5e852] transition-colors shadow-md whitespace-nowrap"
                >
                  {t.nav.workspace}
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold text-white bg-[#10261f]/80 backdrop-blur-xl border border-white/30 hover:border-[#d4f36a] hover:text-[#d4f36a] transition-colors shadow-sm whitespace-nowrap"
                  >
                    {t.nav.signIn}
                  </Link>
                  <Link
                    href="/register"
                    className="px-4 py-1.5 rounded-full text-xs font-bold bg-[#d4f36a] text-[#0b1714] hover:bg-[#c5e852] transition-colors shadow-md whitespace-nowrap"
                  >
                    {t.nav.signUp}
                  </Link>
                </>
              )}

              <button
                type="button"
                onClick={() => setDrawerOpen((v) => !v)}
                aria-label="Toggle menu"
                className="md:hidden p-2 rounded-full bg-[#10261f]/85 text-white border border-white/25"
              >
                {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {drawerOpen ? (
            <div className="md:hidden mx-4 mb-3 rounded-2xl bg-[#0b1714]/90 backdrop-blur-xl border border-white/15 p-3 space-y-1 shadow-xl">
              {publicLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setDrawerOpen(false)}
                  className={`block px-4 py-2 rounded-xl text-sm font-semibold ${
                    link.active
                      ? "bg-white text-[#0b1714]"
                      : "text-white/90 hover:bg-white/10"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              {!user ? (
                <Link
                  href="/login"
                  onClick={() => setDrawerOpen(false)}
                  className="block px-4 py-2 rounded-xl text-sm font-semibold text-[#d4f36a] hover:bg-white/10"
                >
                  {t.nav.signIn}
                </Link>
              ) : null}
            </div>
          ) : null}
        </header>
        <main className="flex-1">{children}</main>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0b1714] text-white">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#263d35]">
        <Link href="/" className="inline-flex items-center" aria-label="Jomi360 Home">
          <JomiLogo variant="dark" size="md" />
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

      <div className="p-3 border-t border-[#263d35] space-y-2.5">
        <button
          type="button"
          onClick={toggleLang}
          aria-label="Toggle language between English and Bangla"
          title={lang === "en" ? "Switch to Bangla" : "Switch to English"}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-white bg-[#142520] border border-[#263d35] hover:border-[#d4f36a] transition-colors cursor-pointer"
        >
          <Globe className="h-3.5 w-3.5 text-[#d4f36a]" />
          <span>{lang === "en" ? "English → বাংলা" : "বাংলা → English"}</span>
        </button>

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
              {signingOut ? t.sidebar.signingOut : t.sidebar.signOut}
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <Link
              href="/login"
              className="block w-full text-center px-3 py-2 rounded-lg text-xs font-semibold bg-[#142520] text-white border border-[#263d35]"
            >
              {t.sidebar.signIn}
            </Link>
            <Link
              href="/register"
              className="block w-full text-center px-3 py-2 rounded-lg text-xs font-bold bg-[#d4f36a] text-[#0b1714]"
            >
              {t.sidebar.createAccount}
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
          <Link href="/" className="inline-flex items-center" aria-label="Jomi360 Home">
            <JomiLogo variant="dark" size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Toggle language between English and Bangla"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#142520] border border-[#263d35] text-white"
            >
              <Globe className="h-3 w-3 text-[#d4f36a]" />
              <span>{t.nav.toggleLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="p-2 rounded-lg hover:bg-[#142520]"
            >
              {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
