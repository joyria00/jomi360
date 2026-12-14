export function Footer() {
  return (
    <footer className="bg-[#0b1714] text-[#e8f1e9] border-t border-[#263d35]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-white">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-[#d4f36a] text-[#0b1714] text-[11px] font-extrabold">
              J3
            </span>
            <span>Jomi360 — Dhaka Pilot Zone</span>
          </div>
          <span className="text-[#d4f36a]">
            Verified dalal-free discovery &amp; decision-support platform
          </span>
        </div>
        <p className="text-[#808681] leading-relaxed">
          <strong className="text-[#e8f1e9]">Verification &amp; Investment Disclaimer:</strong>{" "}
          Review statuses describe what Jomi360 checked and when; they are not legal title
          certification or legal opinions. Scores reflect suitability and data match quality,
          never guaranteed profit or appreciation. Jomi360 does not negotiate prices, hold
          escrow, or complete land transactions.
        </p>
      </div>
    </footer>
  );
}
