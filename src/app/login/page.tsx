import { redirect } from "next/navigation";
import { getCurrentAuth } from "@/lib/auth";
import { LoginForm } from "@/components/AuthForms";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const auth = await getCurrentAuth().catch(() => null);
  if (auth) {
    redirect(auth.user.role === "buyer_investor" ? "/requirements" : "/profile");
  }

  const params = await searchParams;

  return (
    <div className="max-w-md mx-auto rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Sign in to Jomi360</h1>
        <p className="text-sm text-slate-600 mt-1">
          Use your registered email or mobile number and password.
        </p>
      </div>
      <LoginForm nextPath={params.next} />
    </div>
  );
}
