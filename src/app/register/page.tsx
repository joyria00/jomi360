import { redirect } from "next/navigation";
import { getCurrentAuth } from "@/lib/auth";
import { RegisterForm } from "@/components/AuthForms";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const auth = await getCurrentAuth().catch(() => null);
  if (auth) {
    redirect(auth.user.role === "buyer_investor" ? "/requirements" : "/profile");
  }

  return (
    <div className="max-w-lg mx-auto rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Create your Jomi360 account</h1>
        <p className="text-sm text-slate-600 mt-1">
          Register with an email address or Bangladesh mobile number to save requirements
          and manage your contact privacy.
        </p>
      </div>
      <RegisterForm />
    </div>
  );
}
