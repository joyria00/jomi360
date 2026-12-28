"use client";

import { JomiLogo } from "@/components/JomiLogo";
import { useLanguage } from "@/components/LanguageProvider";

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-[#0b1714] text-[#e8f1e9] border-t border-[#263d35]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 font-semibold text-white">
          <div className="flex items-center gap-3">
            <JomiLogo variant="dark" size="sm" />
            <span className="text-[#808681] font-normal">{t.footer.zone}</span>
          </div>
          <span className="text-[#d4f36a]">{t.footer.tagline}</span>
        </div>
        <p className="text-[#808681] leading-relaxed">
          <strong className="text-[#e8f1e9]">{t.footer.disclaimerTitle}</strong>{" "}
          {t.footer.disclaimerBody}
        </p>
      </div>
    </footer>
  );
}
