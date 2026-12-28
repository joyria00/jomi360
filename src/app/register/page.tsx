import { redirect } from "next/navigation";
import { getCurrentAuth } from "@/lib/auth";
import { RegisterForm } from "@/components/AuthForms";
import { JomiLogo } from "@/components/JomiLogo";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const auth = await getCurrentAuth().catch(() => null);
  if (auth) {
    redirect(auth.user.role === "seller" ? "/seller" : "/marketplace");
  }

  return (
    <div className="max-w-5xl mx-auto my-8 sm:my-12 px-4">
      <div className="grid md:grid-cols-12 rounded-2xl overflow-hidden border border-[#d0d4ce] bg-white shadow-sm">
        <div className="md:col-span-5 bg-[#0b1714] text-white p-7 sm:p-10 flex flex-col items-center justify-center text-center space-y-5">
          <JomiLogo variant="dark" size="lg" showTagline />
          <h1 className="text-2xl font-bold leading-tight max-w-xs">
            Create your Jomi360 account.
          </h1>
          <p className="text-xs text-[#e8f1e9]/80 leading-relaxed max-w-xs">
            Choose Buyer/Investor mode to save requirements and rank Dhaka areas, or
            Seller mode to submit plots for review.
          </p>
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
