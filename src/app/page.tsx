import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  MapPin,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { DHAKA_PILOT_AREAS } from "@/lib/dhaka-areas";
import { DhakaMap } from "@/components/DhakaMap";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const heroMarkers = DHAKA_PILOT_AREAS.slice(0, 6).map((area, idx) => ({
    id: area.id,
    lat: area.lat,
    lng: area.lng,
    label: area.name.split(" ")[0],
    sublabel: `${area.name} · ${area.zone}`,
    active: idx === 0,
  }));

  return (
    <div className="bg-[#f4f5ef] text-[#0b1714]">
      {/* Hero section matching dark #0B1714 Figma prototype */}
      <section className="bg-[#0b1714] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#142520] border border-[#263d35] text-[#d4f36a] text-xs font-semibold">
              <MapPin className="h-3.5 w-3.5" />
              Dhaka Pilot Zone · Verified Land Intelligence
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
              Land decisions, <span className="text-[#d4f36a]">made clearer.</span>
            </h1>
            <p className="text-base sm:text-lg text-[#e8f1e9]/85 max-w-xl leading-relaxed">
              Connect directly with reviewed landowners in Dhaka without dalals, filter by
              normalized Katha/Bigha/Decimal sizes, and rank areas with transparent
              evidence—never hidden guesses.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#d4f36a] text-[#0b1714] text-sm font-bold hover:bg-[#c5e852] transition-colors"
              >
                Explore Dhaka Plots
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/advisor"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#142520] border border-[#263d35] text-white text-sm font-semibold hover:border-[#d4f36a] transition-colors"
              >
                <Compass className="h-4 w-4 text-[#d4f36a]" />
                Run Investment Advisor
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-[#142520] border border-[#263d35] p-3.5 shadow-2xl space-y-3">
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="font-semibold text-[#e8f1e9]">
                  Dhaka Pilot Inventory Map
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#0b1714] text-[#d4f36a] border border-[#263d35] font-semibold">
                  Live OSM Layer
                </span>
              </div>
              <DhakaMap
                markers={heroMarkers}
                theme="dark"
                heightClass="h-72 sm:h-80"
                zoom={11}
              />
              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="rounded-lg bg-[#0b1714] border border-[#263d35] p-2">
                  <div className="text-xs font-bold text-[#d4f36a]">5 Layers</div>
                  <div className="text-[11px] text-[#808681]">Explicit Review</div>
                </div>
                <div className="rounded-lg bg-[#0b1714] border border-[#263d35] p-2">
                  <div className="text-xs font-bold text-white">Asking Only</div>
                  <div className="text-[11px] text-[#808681]">Never Market Value</div>
                </div>
                <div className="rounded-lg bg-[#0b1714] border border-[#263d35] p-2">
                  <div className="text-xs font-bold text-[#d4f36a]">0 Brokers</div>
                  <div className="text-[11px] text-[#808681]">Direct Enquiries</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width #D4F36A Lime Trust Strip */}
      <section className="bg-[#d4f36a] text-[#0b1714] border-y border-[#70853f]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs font-bold">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Hard Filters Never Overridden
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Missing Data Shown as &ldquo;Not Scored&rdquo;
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Katha · Bigha · Decimal Normalized
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Private Deeds Never Public
          </div>
        </div>
      </section>

      {/* Two Pillars Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid gap-8 lg:grid-cols-2">
        <div className="rounded-2xl bg-white border border-[#d0d4ce] p-7 space-y-4">
          <span className="inline-block px-2.5 py-1 rounded-md bg-[#e8f1e9] text-[#0b1714] text-xs font-bold">
            Pillar A · Verified Marketplace
          </span>
          <h2 className="text-2xl font-bold">Search reviewed Dhaka plots directly</h2>
          <p className="text-sm text-[#7a847f] leading-relaxed">
            Save your BDT budget, preferred sectors, and plot size in local units. Only{" "}
            <strong className="text-[#0b1714]">Approved &amp; Active</strong> listings appear
            on the map and search list, each showing what layers were checked.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/marketplace"
              className="px-4 py-2 rounded-xl bg-[#0b1714] text-white text-xs font-bold hover:bg-[#142520]"
            >
              Open Marketplace &amp; Map
            </Link>
            <Link
              href="/requirements"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#d0d4ce] text-xs font-bold text-[#0b1714] hover:bg-[#f9faf7]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Save Requirements
            </Link>
          </div>
        </div>

        <div className="rounded-2xl bg-[#0b1714] text-white border border-[#263d35] p-7 space-y-4">
          <span className="inline-block px-2.5 py-1 rounded-md bg-[#d4f36a] text-[#0b1714] text-xs font-bold">
            Pillar B · Option C Advisor
          </span>
          <h2 className="text-2xl font-bold">Rank Dhaka areas first, then plots</h2>
          <p className="text-sm text-[#e8f1e9]/80 leading-relaxed">
            Enter your investment budget and priorities. Engine 2 scores candidate areas
            across Affordability (25%), Accessibility (20%), Facilities (15%), Planning
            (15%), Environment (15%), and Inventory Fit (10%).
          </p>
          <div className="grid grid-cols-3 gap-2 text-xs pt-1">
            <div className="rounded-lg bg-[#142520] border border-[#263d35] p-2.5">
              <div className="text-[#d4f36a] font-bold">AreaScore</div>
              <div className="text-[#808681]">0–100 Transparent</div>
            </div>
            <div className="rounded-lg bg-[#142520] border border-[#263d35] p-2.5">
              <div className="text-white font-bold">Confidence</div>
              <div className="text-[#808681]">High / Med / Low</div>
            </div>
            <div className="rounded-lg bg-[#142520] border border-[#263d35] p-2.5">
              <div className="text-[#d4f36a] font-bold">Real Plots</div>
              <div className="text-[#808681]">Zero-fit flagged</div>
            </div>
          </div>
          <div className="pt-2">
            <Link
              href="/advisor"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#d4f36a] text-[#0b1714] text-xs font-bold hover:bg-[#c5e852]"
            >
              Launch Investment Advisor
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Sage Verification Section */}
      <section className="bg-[#e8f1e9] border-y border-[#dde7d8] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold">Layered Trust — Never a Bare &ldquo;Verified&rdquo; Badge</h2>
              <p className="text-sm text-[#7a847f] mt-1">
                Every listing states exactly which checks passed and when (`TRU-01`, `TRU-02`).
              </p>
            </div>
            <ShieldCheck className="h-7 w-7 text-[#0b1714]" />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl bg-white border border-[#d0d4ce] p-5 space-y-1.5">
              <span className="inline-block px-2 py-0.5 rounded bg-[#e8f1e9] text-[#0b1714] text-[11px] font-bold">
                Account &amp; Authority
              </span>
              <h3 className="font-bold text-sm">Reviewed Identity &amp; Authority</h3>
              <p className="text-xs text-[#7a847f]">
                Confirms owner, co-owner, or representative status without claiming legal title.
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#d0d4ce] p-5 space-y-1.5">
              <span className="inline-block px-2 py-0.5 rounded bg-[#f8e6db] text-[#0b1714] text-[11px] font-bold">
                Property &amp; Pin
              </span>
              <h3 className="font-bold text-sm">Location &amp; Unit Checked</h3>
              <p className="text-xs text-[#7a847f]">
                Coordinates carry source and confidence metadata; never implies parcel boundaries.
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#d0d4ce] p-5 space-y-1.5">
              <span className="inline-block px-2 py-0.5 rounded bg-[#0b1714] text-[#d4f36a] text-[11px] font-bold">
                Due Diligence
              </span>
              <h3 className="font-bold text-sm">8-Point Legal Checklist</h3>
              <p className="text-xs text-[#7a847f]">
                Every listing reminds buyers to verify title, mutation, khajna, and RAJUK DAP.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
