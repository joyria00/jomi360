import Link from "next/link";
import {
  CheckCircle2,
  Database,
  Lock,
  MapPin,
  ShieldAlert,
  SlidersHorizontal,
  UserCheck,
} from "lucide-react";
import { isDatabaseConfigured } from "@/db";
import { getCurrentAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const dbConfigured = isDatabaseConfigured();
  let auth = null;
  if (dbConfigured) {
    try {
      auth = await getCurrentAuth();
    } catch {
      auth = null;
    }
  }

  return (
    <div className="space-y-8">
      {!dbConfigured ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 sm:p-5 text-amber-950">
          <div className="flex items-start gap-3">
            <Database className="h-5 w-5 mt-0.5 shrink-0 text-amber-700" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold">
                Database setup pending: Neon Postgres is not connected yet
              </p>
              <p className="text-amber-900">
                To enable registration, login, and saving buyer requirements on this
                deployment, open your Vercel team{" "}
                <strong>jomi360 → Integrations → Neon</strong>, add Neon Postgres to the{" "}
                <strong>jomi360</strong> project, and redeploy.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <section className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-10 shadow-sm">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            <MapPin className="h-3.5 w-3.5" />
            Dhaka Pilot Zone · Verified Land Discovery
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Find suitable land in Dhaka without brokers, guesswork, or hidden data gaps.
          </h1>
          <p className="text-base sm:text-lg text-slate-600">
            Jomi360 connects buyers, sellers, and investors around one verified land
            inventory—combining direct dalal-free discovery with transparent, rule-based
            location suitability.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            {auth ? (
              <>
                {auth.user.role !== "seller" ? (
                  <Link
                    href="/requirements"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    Manage Buyer Requirements
                  </Link>
                ) : null}
                <Link
                  href="/profile"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors"
                >
                  <UserCheck className="h-4 w-4" />
                  Profile &amp; Privacy Settings
                </Link>
                {auth.user.role === "admin_reviewer" ? (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors"
                  >
                    <Lock className="h-4 w-4" />
                    Admin Audit Log
                  </Link>
                ) : null}
              </>
            ) : (
              <>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
                >
                  Create Free Account
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Feature 1 · Live
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
              <CheckCircle2 className="h-3.5 w-3.5" />
              AUTH-01 to AUTH-06 &amp; NFR-07
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Accounts, Roles &amp; Privacy Profiles
          </h2>
          <ul className="space-y-2 text-sm text-slate-600">
            <li>• Register and sign in using email or Bangladesh mobile number + password.</li>
            <li>• Salted bcrypt password hashing, expiring HTTP-only sessions, and role enforcement.</li>
            <li>• Switch between Buyer and Investor modes inside a shared end-user account.</li>
            <li>• Granular contact visibility controls, email/phone verification, password reset, and account deletion with audit retention.</li>
          </ul>
          <div className="pt-1">
            <Link
              href={auth ? "/profile" : "/register"}
              className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
            >
              {auth ? "Open your profile →" : "Register an account →"}
            </Link>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Feature 2 · Live
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
              <CheckCircle2 className="h-3.5 w-3.5" />
              BUY-01 to BUY-04
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Buyer Requirements &amp; Unit Normalization
          </h2>
          <ul className="space-y-2 text-sm text-slate-600">
            <li>• Save BDT min/max budget, preferred Dhaka areas, plot size range, land type, and intended use.</li>
            <li>• Explicit local units (Katha, Bigha, Decimal, Sq Ft, Acre) normalized automatically for fair comparison.</li>
            <li>• Optional road-access, minimum road width, and transit-distance preferences.</li>
            <li>• Save multiple requirement profiles, mark one active, and toggle opt-in budget tolerance.</li>
          </ul>
          <div className="pt-1">
            <Link
              href="/requirements"
              className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Configure buyer requirements →
            </Link>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-slate-900 text-slate-100 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-amber-400 mt-0.5 shrink-0" />
          <div className="text-sm space-y-1">
            <p className="font-semibold">Built around explicit trust and data honesty</p>
            <p className="text-slate-300">
              Asking prices are never labelled market value, missing data is never scored as
              favourable, and private documents stay protected behind role checks.
            </p>
          </div>
        </div>
        <Link
          href="/reset-password"
          className="shrink-0 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-slate-700"
        >
          Password Reset
        </Link>
      </section>
    </div>
  );
}
