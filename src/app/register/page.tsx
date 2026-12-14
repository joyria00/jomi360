import { redirect } from "next/navigation";
import { getCurrentAuth } from "@/lib/auth";
import { RegisterForm } from "@/components/AuthForms";
import { CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const auth = await getCurrentAuth().catch(() => null);
  if (auth) {
    redirect(auth.user.role === "seller" ? "/seller" : "/marketplace");
  }

  return (
    <div className="max-w-5xl mx-auto my-8 sm:my-12 px-4">
      <div className="grid md:grid-cols-12 rounded-2xl overflow-hidden border border-[#d0d4ce] bg-white shadow-sm">
        <div className="md:col-span-5 bg-[#0b1714] text-white p-7 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <span className="inline-block px-2.5 py-1 rounded-full bg-[#142520] border border-[#263d35] text-[#d4f36a] text-[11px] font-bold">
              Direct &amp; Dalal-Free
            </span>
            <h1 className="text-2xl font-bold leading-tight">
              Create your Jomi360 account.
            </h1>
            <p className="text-xs text-[#e8f1e9]/80 leading-relaxed">
              Choose Buyer/Investor mode to save requirements and rank Dhaka areas, or
              Seller mode to submit plots for review.
            </p>
          </div>
          <ul className="space-y-2 text-xs text-[#e8f1e9]">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#d4f36a] shrink-0" />
              No broker intermediaries
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#d4f36a] shrink-0" />
              Explicit Katha, Bigha &amp; Decimal unit support
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#d4f36a] shrink-0" />
              Transparent area &amp; plot explanations
            </li>
          </ul>
        </div>
        <div className="md:col-span-7 p-7 sm:p-8 space-y-5">
          <div>
            <h2 className="text-xl font-bold text-[#0b1714]">Create account</h2>
            <p className="text-xs text-[#7a847f] mt-1">
              Register with an email address or Bangladesh mobile number.
            </p>
          </div>
          <RegisterForm />
        </div>
      </div>
    </div>
  );
}
