"use client";

const LIVE_PINS = [
  { label: "Uttara", top: "24%", left: "58%", delay: "0s" },
  { label: "Bashundhara", top: "40%", left: "72%", delay: "0.6s" },
  { label: "Purbachal", top: "20%", left: "84%", delay: "1.2s" },
  { label: "Aftabnagar", top: "62%", left: "68%", delay: "0.9s" },
];

/**
 * Full-bleed, high-resolution golden-hour aerial neighborhood backdrop
 * with subtle Ken Burns motion and glowing live-location markers.
 */
export function HeroMapScene() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b1714]" aria-hidden="true">
      {/* High-resolution aerial photograph with slow cinematic motion */}
      <img
        src="/images/hero-dhaka-aerial.jpg"
        alt=""
        className="w-full h-full object-cover object-center scale-105 saturate-[1.14] contrast-[1.04] animate-ken-burns"
      />

      {/* Subtle floating live-location pins over the right two-thirds */}
      <div className="hidden sm:block absolute inset-0 pointer-events-none">
        {LIVE_PINS.map((pin) => (
          <div
            key={pin.label}
            className="absolute -translate-x-1/2 -translate-y-1/2 animate-pin-float"
            style={{ top: pin.top, left: pin.left, animationDelay: pin.delay }}
          >
            <div className="relative flex flex-col items-center gap-1">
              <span className="px-2.5 py-1 rounded-full bg-[#0b1714]/82 backdrop-blur-md border border-[#d4f36a]/55 text-[#d4f36a] text-[11px] font-bold shadow-[0_8px_20px_rgba(11,23,20,0.45)] whitespace-nowrap">
                {pin.label}
              </span>
              <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                <span
                  className="absolute inline-flex h-full w-full rounded-full bg-[#d4f36a] opacity-75 animate-ping"
                  style={{ animationDuration: "2.4s", animationDelay: pin.delay }}
                />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#d4f36a] border-2 border-[#0b1714] shadow" />
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
