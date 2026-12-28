import { JomiLogo } from "@/components/JomiLogo";

export function Footer() {
  return (
    <footer className="bg-[#0b1714] text-[#e8f1e9] border-t border-[#263d35]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 font-semibold text-white">
          <div className="flex items-center gap-3">
            <JomiLogo variant="dark" size="sm" />
            <span className="text-[#808681] font-normal">· Dhaka Pilot Zone</span>
          </div>
          <span className="text-[#d4f36a]">
            Find land. Invest wisely.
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
