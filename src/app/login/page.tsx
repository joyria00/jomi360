import { redirect } from "next/navigation";
import { getCurrentAuth } from "@/lib/auth";
import { LoginForm } from "@/components/AuthForms";
import { CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const auth = await getCurrentAuth().catch(() => null);
  if (auth) {
    redirect(auth.user.role === "seller" ? "/seller" : "/marketplace");
  }

  const params = await searchParams;

  return (
    <div className="max-w-4xl mx-auto my-8 sm:my-12 px-4">
      <div className="grid md:grid-cols-12 rounded-2xl overflow-hidden border border-[#d0d4ce] bg-white shadow-sm">
        <div className="md:col-span-5 bg-[#0b1714] text-white p-7 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <span className="inline-block px-2.5 py-1 rounded-full bg-[#142520] border border-[#263d35] text-[#d4f36a] text-[11px] font-bold">
              Jomi360 · Dhaka Pilot
            </span>
            <h1 className="text-2xl font-bold leading-tight">
              Welcome back to verified land discovery.
            </h1>
            <p className="text-xs text-[#e8f1e9]/80 leading-relaxed">
              Sign in with your email or Bangladesh mobile number to access saved
              requirements, interactive Dhaka maps, and direct seller enquiries.
            </p>
          </div>
          <ul className="space-y-2 text-xs text-[#e8f1e9]">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#d4f36a] shrink-0" />
              Salted bcrypt authentication &amp; expiring sessions
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#d4f36a] shrink-0" />
              Privacy-gated contact visibility
            </li>
          </ul>
        </div>
        <div className="md:col-span-7 p-7 sm:p-8 space-y-5">
          <div>
            <h2 className="text-xl font-bold text-[#0b1714]">Sign in</h2>
            <p className="text-xs text-[#7a847f] mt-1">
              Enter your registered email or mobile number and password.
            </p>
          </div>
          <LoginForm nextPath={params.next} />
        </div>
      </div>
    </div>
  );
}
