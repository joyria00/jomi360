"use client";

import Link from "next/link";
import { Globe, Mail, MapPin, ShieldCheck } from "lucide-react";
import { JomiLogo } from "@/components/JomiLogo";
import { useLanguage } from "@/components/LanguageProvider";

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer
      id="contact"
      className="scroll-mt-24 bg-[#f4f5ef] px-4 sm:px-6 lg:px-8 pt-6 pb-8"
    >
      <div className="max-w-7xl mx-auto rounded-[28px] bg-[#0b1714] text-[#e8f1e9] border border-[#263d35] px-8 sm:px-12 lg:px-16 pt-12 pb-8 shadow-[0_18px_48px_rgba(11,23,20,0.16)]">
        {/* Top Row: Brand on left, 3 link columns on right (matching Leap inspo) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8">
          <div className="md:col-span-4 space-y-3">
            <Link href="/" className="inline-flex items-center" aria-label="Jomi360 Home">
              <JomiLogo variant="dark" size="md" />
            </Link>
            <p className="text-xs text-[#9aa8a1] max-w-[220px] leading-relaxed">
              {t.footer.tagline}
            </p>
          </div>

          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white">
                {t.footer.colPlatform}
              </h3>
              <ul className="space-y-2.5 text-xs text-[#c5d1ca]">
                <li>
                  <Link href="/marketplace" className="hover:text-[#d4f36a] transition-colors">
                    {t.footer.linkMarketplace}
                  </Link>
                </li>
                <li>
                  <Link href="/advisor" className="hover:text-[#d4f36a] transition-colors">
                    {t.footer.linkAdvisor}
                  </Link>
                </li>
                <li>
                  <Link href="/requirements" className="hover:text-[#d4f36a] transition-colors">
                    {t.footer.linkRequirements}
                  </Link>
                </li>
                <li>
                  <Link href="/seller" className="hover:text-[#d4f36a] transition-colors">
                    {t.footer.linkSeller}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white">
                {t.footer.colResources}
              </h3>
              <ul className="space-y-2.5 text-xs text-[#c5d1ca]">
                <li>
                  <Link href="/#about" className="hover:text-[#d4f36a] transition-colors">
                    {t.footer.linkAbout}
                  </Link>
                </li>
                <li>
                  <Link href="/enquiries" className="hover:text-[#d4f36a] transition-colors">
                    {t.footer.linkEnquiries}
                  </Link>
                </li>
                <li>
                  <Link href="/profile" className="hover:text-[#d4f36a] transition-colors">
                    {t.footer.linkProfile}
                  </Link>
                </li>
                <li>
                  <Link href="/marketplace" className="hover:text-[#d4f36a] transition-colors">
                    {t.footer.linkZones}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white">
                {t.footer.colContact}
              </h3>
              <ul className="space-y-2.5 text-xs text-[#c5d1ca]">
                <li>
                  <a
                    href="mailto:joyria.official@gmail.com"
                    className="hover:text-[#d4f36a] transition-colors break-all"
                  >
                    {t.footer.linkEmail}
                  </a>
                </li>
                <li>
                  <Link href="/login" className="hover:text-[#d4f36a] transition-colors">
                    {t.footer.linkSignIn}
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-[#d4f36a] transition-colors">
                    {t.footer.linkRegister}
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className="hover:text-[#d4f36a] transition-colors">
                    {t.footer.linkAdmin}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Divider & Legal Row */}
        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#9aa8a1]">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span>{t.footer.copyright}</span>
            <Link href="/profile" className="underline underline-offset-4 hover:text-white transition-colors">
              {t.footer.privacy}
            </Link>
            <Link href="/#about" className="underline underline-offset-4 hover:text-white transition-colors">
              {t.footer.terms}
            </Link>
            <span
              title={t.footer.disclaimerText}
              className="underline underline-offset-4 cursor-help hover:text-white transition-colors"
            >
              {t.footer.disclaimer}
            </span>
          </div>

          <div className="flex items-center gap-4 text-white/85">
            <a
              href="mailto:joyria.official@gmail.com"
              aria-label="Email Jomi360"
              className="hover:text-[#d4f36a] transition-colors"
            >
              <Mail className="h-4 w-4" />
            </a>
            <Link
              href="/marketplace"
              aria-label="Dhaka Pilot Map"
              className="hover:text-[#d4f36a] transition-colors"
            >
              <MapPin className="h-4 w-4" />
            </Link>
            <Link
              href="/"
              aria-label="Jomi360 Home"
              className="hover:text-[#d4f36a] transition-colors"
            >
              <Globe className="h-4 w-4" />
            </Link>
            <Link
              href="/admin"
              aria-label="Trust & Verification"
              className="hover:text-[#d4f36a] transition-colors"
            >
              <ShieldCheck className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
