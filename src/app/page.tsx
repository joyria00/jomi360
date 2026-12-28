import Link from "next/link";
import { ArrowRight, CheckCircle2, Compass, MapPin, ShieldCheck } from "lucide-react";
import { DHAKA_PILOT_AREAS } from "@/lib/dhaka-areas";
import { DhakaMap } from "@/components/DhakaMap";

export const dynamic = "force-dynamic";

export default function HomePage() {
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
      {/* Full-bleed Interactive Map Hero */}
      <section className="relative min-h-[82vh] bg-[#0b1714] text-white overflow-hidden flex items-center">
        <div className="absolute inset-0 z-0">
          <DhakaMap
            markers={heroMarkers}
            theme="dark"
            heightClass="h-full min-h-[82vh]"
            zoom={12}
          />
        </div>

        {/* Contrast gradient overlay (pointer-events-none so map stays interactive) */}
        <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#0b1714]/95 via-[#0b1714]/70 to-[#0b1714]/20" />

        <div className="pointer-events-none relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
          <div className="pointer-events-auto max-w-xl space-y-5">
            <div className="animate-fade-up inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[#d4f36a] text-xs font-semibold">
              <MapPin className="h-3.5 w-3.5" />
              Dhaka Pilot Zone
            </div>

            <h1 className="animate-fade-up animate-delay-1 font-display text-4xl sm:text-6xl font-bold tracking-tight leading-[1.04]">
              Land decisions,{" "}
              <span className="text-[#d4f36a] animate-lime-glow">made clearer.</span>
            </h1>

            <p className="animate-fade-up animate-delay-2 text-base sm:text-lg text-[#e8f1e9]/85 leading-relaxed">
              Verified dalal-free plots and transparent area scoring across Dhaka.
            </p>

            <div className="animate-fade-up animate-delay-3 pt-1 flex flex-wrap items-center gap-3">
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#d4f36a] text-[#0b1714] text-sm font-bold hover:bg-[#c5e852] transition-all shadow-lg"
              >
                Explore Plots
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/advisor"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-white text-sm font-semibold hover:border-[#d4f36a] transition-all"
              >
                <Compass className="h-4 w-4 text-[#d4f36a]" />
                Area Advisor
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Lime Trust Strip */}
      <section className="bg-[#d4f36a] text-[#0b1714] border-y border-[#70853f]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs font-bold">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Direct Seller Contact
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Hard Filters First
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Katha · Bigha · Decimal
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Explicit Data Provenance
          </div>
        </div>
      </section>

      {/* Minimal Two Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl bg-white border border-[#d0d4ce] p-6 space-y-3">
          <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#e8f1e9] text-[#0b1714] text-xs font-bold">
            Marketplace
          </span>
          <h2 className="font-display text-2xl font-bold">Reviewed plots, zero brokers</h2>
          <p className="text-sm text-[#7a847f]">
            Only Approved &amp; Active listings appear, matched strictly to your BDT budget
            and plot size.
          </p>
          <div className="pt-1 flex gap-3">
            <Link
              href="/marketplace"
              className="px-4 py-2 rounded-xl bg-[#0b1714] text-[#d4f36a] text-xs font-bold hover:bg-[#142520]"
            >
              Open Map
            </Link>
            <Link
              href="/requirements"
              className="px-4 py-2 rounded-xl border border-[#d0d4ce] text-xs font-bold text-[#0b1714] hover:bg-[#f9faf7]"
            >
              Set Requirements
            </Link>
          </div>
        </div>

        <div className="rounded-2xl bg-[#0b1714] text-white border border-[#263d35] p-6 space-y-3">
          <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#d4f36a] text-[#0b1714] text-xs font-bold">
            Investment Advisor
          </span>
          <h2 className="font-display text-2xl font-bold">Areas ranked before plots</h2>
          <p className="text-sm text-[#e8f1e9]/75">
            Transparent 6-factor scoring with source dates, confidence levels, and real
            available inventory.
          </p>
          <div className="pt-1">
            <Link
              href="/advisor"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#d4f36a] text-[#0b1714] text-xs font-bold hover:bg-[#c5e852]"
            >
              Run Advisor
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Compact Trust Row */}
      <section className="bg-[#e8f1e9] border-t border-[#dde7d8] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#0b1714]" />
            <span className="font-display font-bold text-sm">
              Layered review labels — never a bare &ldquo;Verified&rdquo; badge.
            </span>
          </div>
          <Link
            href="/register"
            className="px-4 py-2 rounded-xl bg-[#0b1714] text-[#d4f36a] text-xs font-bold hover:bg-[#142520]"
          >
            Create Account
          </Link>
        </div>
      </section>
    </div>
  );
}
