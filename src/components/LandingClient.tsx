"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Layers,
  MapPin,
  Ruler,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { DHAKA_PILOT_AREAS } from "@/lib/dhaka-areas";
import { DhakaMap } from "@/components/DhakaMap";
import { JomiLogo } from "@/components/JomiLogo";
import { useLanguage } from "@/components/LanguageProvider";

export function LandingClient() {
  const { t } = useLanguage();

  const heroMarkers = DHAKA_PILOT_AREAS.slice(0, 7).map((area, idx) => ({
    id: area.id,
    lat: area.lat,
    lng: area.lng,
    label: area.name.split(" ")[0],
    sublabel: `${area.name} · ${area.zone}`,
    active: idx === 0,
  }));

  return (
    <div className="bg-[#f4f5ef] text-[#0b1714]">
      {/* Full-Bleed Interactive Map Hero */}
      <section className="relative min-h-[86vh] bg-[#0b1714] text-white overflow-hidden flex flex-col justify-between">
        <div className="absolute inset-0 z-0">
          <DhakaMap
            markers={heroMarkers}
            theme="dark"
            heightClass="h-full min-h-[86vh]"
            zoom={12}
          />
        </div>

        {/* Contrast gradient scrim */}
        <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#0b1714]/92 via-[#0b1714]/60 to-[#0b1714]/20" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-28 bg-gradient-to-t from-[#0b1714]/85 to-transparent" />

        {/* Main Hero Copy */}
        <div className="pointer-events-none relative z-20 flex-1 flex items-center w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-10">
          <div className="pointer-events-auto max-w-xl space-y-6">
            <div className="animate-fade-up inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[#d4f36a] text-xs font-semibold">
              <MapPin className="h-3.5 w-3.5" />
              {t.hero.badge}
            </div>

            <h1 className="animate-fade-up animate-delay-1 font-display text-4xl sm:text-6xl font-bold tracking-tight leading-[1.06]">
              {t.hero.titleStart}{" "}
              <span className="text-[#d4f36a] animate-lime-glow">
                {t.hero.titleHighlight}
              </span>
            </h1>

            <p className="animate-fade-up animate-delay-2 text-base sm:text-lg text-[#e8f1e9]/85 leading-relaxed max-w-md">
              {t.hero.subtitle}
            </p>

            <div className="animate-fade-up animate-delay-3 pt-1 flex flex-wrap items-center gap-3">
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#d4f36a] text-[#0b1714] text-sm font-bold hover:bg-[#c5e852] transition-colors shadow-lg"
              >
                {t.hero.explorePlots}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/advisor"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 backdrop-blur-md border border-white/25 text-white text-sm font-semibold hover:border-[#d4f36a] transition-colors"
              >
                <Compass className="h-4 w-4 text-[#d4f36a]" />
                {t.hero.investorAdvisor}
              </Link>
            </div>
          </div>
        </div>

        {/* Anchored Bottom Glass Summary Bar */}
        <div className="pointer-events-none relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
          <div className="pointer-events-auto grid grid-cols-1 sm:grid-cols-3 rounded-2xl bg-[#0b1714]/70 backdrop-blur-xl border border-white/15 divide-y sm:divide-y-0 sm:divide-x divide-white/15">
            <div className="px-5 py-3.5 flex items-center justify-between sm:block">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#d4f36a]">
                {t.hero.pillarALabel}
              </div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {t.hero.pillarATitle}
              </div>
            </div>
            <div className="px-5 py-3.5 flex items-center justify-between sm:block">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#d4f36a]">
                {t.hero.pillarBLabel}
              </div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {t.hero.pillarBTitle}
              </div>
            </div>
            <div className="px-5 py-3.5 flex items-center justify-between sm:block">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#d4f36a]">
                {t.hero.trustLabel}
              </div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {t.hero.trustTitle}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Electric Lime Strip */}
      <section className="bg-[#d4f36a] text-[#0b1714] border-y border-[#70853f]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs font-bold">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {t.strip.item1}
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {t.strip.item2}
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {t.strip.item3}
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {t.strip.item4}
          </div>
        </div>
      </section>

      {/* Symmetric Two-Pillar Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-xl mb-8 space-y-2">
          <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#70853f]">
            {t.pillars.eyebrow}
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#0b1714]">
            {t.pillars.heading}
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-2 items-stretch">
          <article className="flex flex-col rounded-2xl bg-white border border-[#d0d4ce] p-8 shadow-sm">
            <span className="self-start px-2.5 py-1 rounded-md bg-[#e8f1e9] text-[#0b1714] text-xs font-bold">
              {t.pillars.aBadge}
            </span>
            <h3 className="font-display text-2xl font-bold mt-4 text-[#0b1714]">
              {t.pillars.aTitle}
            </h3>
            <p className="text-sm text-[#7a847f] leading-relaxed mt-2">
              {t.pillars.aDesc}
            </p>
            <div className="mt-auto pt-6 flex flex-wrap gap-3">
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0b1714] text-[#d4f36a] text-xs font-bold hover:bg-[#142520] transition-colors"
              >
                {t.pillars.aCta}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/requirements"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#d0d4ce] text-xs font-bold text-[#0b1714] hover:bg-[#f9faf7] transition-colors"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {t.pillars.aReq}
              </Link>
            </div>
          </article>

          <article className="flex flex-col rounded-2xl bg-[#0b1714] text-white border border-[#263d35] p-8 shadow-sm">
            <span className="self-start px-2.5 py-1 rounded-md bg-[#d4f36a] text-[#0b1714] text-xs font-bold">
              {t.pillars.bBadge}
            </span>
            <h3 className="font-display text-2xl font-bold mt-4">
              {t.pillars.bTitle}
            </h3>
            <p className="text-sm text-[#e8f1e9]/80 leading-relaxed mt-2">
              {t.pillars.bDesc}
            </p>
            <div className="mt-auto pt-6 flex flex-wrap gap-3">
              <Link
                href="/advisor"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#d4f36a] text-[#0b1714] text-xs font-bold hover:bg-[#c5e852] transition-colors"
              >
                {t.pillars.bCta}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* About Us Section (#about anchor) */}
      <section
        id="about"
        className="scroll-mt-24 bg-white border-y border-[#d0d4ce] py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#70853f]">
              {t.about.eyebrow}
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#0b1714]">
              {t.about.heading}
            </h2>
            <p className="text-sm text-[#7a847f] leading-relaxed">{t.about.desc}</p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl bg-[#f4f5ef] border border-[#dde7d8] p-6 space-y-2">
              <Layers className="h-5 w-5 text-[#70853f]" />
              <h3 className="font-display font-bold text-base">{t.about.point1Title}</h3>
              <p className="text-xs text-[#7a847f] leading-relaxed">
                {t.about.point1Desc}
              </p>
            </div>
            <div className="rounded-2xl bg-[#f4f5ef] border border-[#dde7d8] p-6 space-y-2">
              <Ruler className="h-5 w-5 text-[#70853f]" />
              <h3 className="font-display font-bold text-base">{t.about.point2Title}</h3>
              <p className="text-xs text-[#7a847f] leading-relaxed">
                {t.about.point2Desc}
              </p>
            </div>
            <div className="rounded-2xl bg-[#f4f5ef] border border-[#dde7d8] p-6 space-y-2">
              <ShieldCheck className="h-5 w-5 text-[#70853f]" />
              <h3 className="font-display font-bold text-base">{t.about.point3Title}</h3>
              <p className="text-xs text-[#7a847f] leading-relaxed">
                {t.about.point3Desc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Us & Trust CTA Band (#contact anchor) */}
      <section
        id="contact"
        className="scroll-mt-24 bg-[#e8f1e9] border-t border-[#dde7d8] py-12"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <JomiLogo variant="light" size="md" showTagline />
            <p className="flex items-center gap-2 text-sm text-[#0b1714]/80 font-medium">
              <ShieldCheck className="h-4 w-4 text-[#70853f] shrink-0" />
              {t.contact.trustNote}
            </p>
            <p className="text-xs text-[#7a847f]">{t.contact.emailLabel}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-full border border-[#0b1714]/20 bg-white text-[#0b1714] text-xs font-bold hover:bg-[#f9faf7] transition-colors"
            >
              {t.contact.signIn}
            </Link>
            <Link
              href="/register"
              className="px-5 py-2.5 rounded-full bg-[#0b1714] text-[#d4f36a] text-xs font-bold hover:bg-[#142520] transition-colors"
            >
              {t.contact.createAccount}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
