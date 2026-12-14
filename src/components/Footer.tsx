export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white mt-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center justify-between gap-2 font-medium text-slate-800">
          <span>Jomi360 — Dhaka Pilot Zone</span>
          <span>Non-brokerage direct discovery &amp; decision-support platform</span>
        </div>
        <p>
          <strong>Verification &amp; Legal Disclaimer:</strong> Review statuses describe what
          Jomi360 checked and when; they are not legal title certification or legal opinions.
          Jomi360 does not negotiate prices, hold escrow, or complete land transactions. Buyers
          must independently verify title, encumbrances, mutation, tax/dues, possession,
          boundaries, access rights, and planning restrictions with qualified professionals.
        </p>
      </div>
    </footer>
  );
}
