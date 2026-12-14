"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Shield,
  Trash2,
  UserCheck,
} from "lucide-react";
import type { AuthContext } from "@/lib/auth";
import type { ContactVisibility } from "@/db/schema";

export function ProfileClient({ initialAuth }: { initialAuth: AuthContext }) {
  const router = useRouter();
  const [user, setUser] = useState(initialAuth.user);
  const [session, setSession] = useState(initialAuth.session);

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [activeMode, setActiveMode] = useState<"buyer" | "investor">(user.activeMode);
  const [contactVisibility, setContactVisibility] = useState<ContactVisibility>(
    user.contactVisibility
  );
  const [showEmailInEnquiries, setShowEmailInEnquiries] = useState(
    user.showEmailInEnquiries
  );
  const [showPhoneInEnquiries, setShowPhoneInEnquiries] = useState(
    user.showPhoneInEnquiries
  );

  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  // Contact verification state
  const [verifyingChannel, setVerifyingChannel] = useState<"email" | "phone" | null>(
    null
  );
  const [verifyCodeInput, setVerifyCodeInput] = useState("");
  const [verifyDemoCode, setVerifyDemoCode] = useState<string | null>(null);
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);

  // Re-authentication state
  const [reauthPassword, setReauthPassword] = useState("");
  const [reauthMsg, setReauthMsg] = useState<string | null>(null);
  const [reauthing, setReauthing] = useState(false);

  // Account deletion state (NFR-07)
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteErr, setDeleteErr] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    setSaving(true);

    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
          activeMode,
          contactVisibility,
          showEmailInEnquiries,
          showPhoneInEnquiries,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileErr(data.error ?? "Unable to save profile.");
        return;
      }
      setUser(data.user);
      setProfileMsg("Profile and privacy settings saved.");
      router.refresh();
    } catch {
      setProfileErr("Network error while updating profile.");
    } finally {
      setSaving(false);
    }
  }

  async function startContactVerification(channel: "email" | "phone") {
    setVerifyFeedback(null);
    setVerifyDemoCode(null);
    setVerifyCodeInput("");
    setVerifyingChannel(channel);

    const res = await fetch("/api/me/verify-contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "send", channel }),
    });
    const data = await res.json();
    if (!res.ok) {
      setVerifyFeedback(data.error ?? "Failed to send verification code.");
      return;
    }
    setVerifyDemoCode(data.demoCode ?? null);
    setVerifyFeedback(`6-digit verification code issued for your ${channel}.`);
  }

  async function confirmContactVerification(e: React.FormEvent) {
    e.preventDefault();
    if (!verifyingChannel) return;
    setVerifyFeedback(null);

    const res = await fetch("/api/me/verify-contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "confirm",
        channel: verifyingChannel,
        code: verifyCodeInput,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setVerifyFeedback(data.error ?? "Invalid verification code.");
      return;
    }
    setUser(data.user);
    setVerifyingChannel(null);
    setVerifyDemoCode(null);
    setVerifyCodeInput("");
    setVerifyFeedback("Contact verified successfully.");
    router.refresh();
  }

  async function handleReauth(e: React.FormEvent) {
    e.preventDefault();
    setReauthMsg(null);
    setReauthing(true);
    try {
      const res = await fetch("/api/auth/reauth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: reauthPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReauthMsg(data.error ?? "Re-authentication failed.");
        return;
      }
      setSession((prev) => ({
        ...prev,
        lastReauthAt: data.lastReauthAt,
        isReauthFresh: true,
      }));
      setReauthPassword("");
      setReauthMsg("Identity re-confirmed for sensitive actions (valid for 15 minutes).");
    } finally {
      setReauthing(false);
    }
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setDeleteErr(null);
    setDeleting(true);
    try {
      const res = await fetch("/api/me", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: deletePassword,
          confirmationText: deleteConfirmText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDeleteErr(data.error ?? "Could not delete account.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setDeleteErr("Network error while deleting account.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Profile &amp; Contact Privacy</h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage your identity details, contact verification, and privacy controls
            (`AUTH-04`, `AUTH-05`, `NFR-07`).
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          <UserCheck className="h-3.5 w-3.5" />
          Role: {user.role.replace("_", " / ")}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-5"
        >
          <h2 className="text-lg font-bold text-slate-900">Profile &amp; Visibility</h2>

          {profileErr ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              {profileErr}
            </div>
          ) : null}
          {profileMsg ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
              {profileMsg}
            </div>
          ) : null}

          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-slate-800 mb-1">
              Full name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="prof-email" className="text-sm font-medium text-slate-800">
                  Email address
                </label>
                {user.email ? (
                  <span
                    className={`text-xs font-medium ${
                      user.emailVerified ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {user.emailVerified ? "Verified" : "Unverified"}
                  </span>
                ) : null}
              </div>
              <input
                id="prof-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              {user.email && !user.emailVerified ? (
                <button
                  type="button"
                  onClick={() => startContactVerification("email")}
                  className="mt-1.5 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  Verify email address →
                </button>
              ) : null}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="prof-phone" className="text-sm font-medium text-slate-800">
                  Mobile number
                </label>
                {user.phone ? (
                  <span
                    className={`text-xs font-medium ${
                      user.phoneVerified ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {user.phoneVerified ? "Verified" : "Unverified"}
                  </span>
                ) : null}
              </div>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01712345678"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              {user.phone && !user.phoneVerified ? (
                <button
                  type="button"
                  onClick={() => startContactVerification("phone")}
                  className="mt-1.5 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  Verify mobile number →
                </button>
              ) : null}
            </div>
          </div>

          {user.role === "buyer_investor" ? (
            <div>
              <label htmlFor="prof-mode" className="block text-sm font-medium text-slate-800 mb-1">
                Active workflow mode
              </label>
              <select
                id="prof-mode"
                value={activeMode}
                onChange={(e) => setActiveMode(e.target.value as "buyer" | "investor")}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="buyer">Buyer mode — match specific requirements</option>
                <option value="investor">Investor mode — rank Dhaka areas first</option>
              </select>
            </div>
          ) : null}

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-emerald-700" />
              Contact Privacy Rules (AUTH-04)
            </h3>
            <div>
              <label
                htmlFor="prof-visibility"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Who can see your direct contact details?
              </label>
              <select
                id="prof-visibility"
                value={contactVisibility}
                onChange={(e) =>
                  setContactVisibility(e.target.value as ContactVisibility)
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="private">Private — never release phone/email</option>
                <option value="enquiries_only">
                  Enquiries only — release only in active enquiry threads I allow
                </option>
                <option value="approved_buyers">
                  Approved counterparties — release after enquiry approval
                </option>
              </select>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={showEmailInEnquiries}
                  onChange={(e) => setShowEmailInEnquiries(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                Allow email in permitted enquiries
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={showPhoneInEnquiries}
                  onChange={(e) => setShowPhoneInEnquiries(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                Allow phone in permitted enquiries
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
          >
            {saving ? "Saving..." : "Save Profile & Privacy"}
          </button>
        </form>

        <div className="space-y-6">
          {verifyingChannel || verifyFeedback ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
              <h2 className="text-base font-bold text-slate-900">Contact Verification</h2>
              {verifyFeedback ? (
                <p className="text-xs text-slate-700">{verifyFeedback}</p>
              ) : null}
              {verifyDemoCode ? (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950">
                  <strong>Pilot Demo Code:</strong>{" "}
                  <span className="font-mono font-bold text-sm">{verifyDemoCode}</span>
                </div>
              ) : null}
              {verifyingChannel ? (
                <form onSubmit={confirmContactVerification} className="space-y-2.5">
                  <input
                    type="text"
                    required
                    pattern="\d{6}"
                    value={verifyCodeInput}
                    onChange={(e) => setVerifyCodeInput(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    Confirm {verifyingChannel} code
                  </button>
                </form>
              ) : null}
            </div>
          ) : null}

          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-slate-700" />
              Session Security (AUTH-05)
            </h2>
            <div className="text-xs text-slate-600 space-y-1">
              <div>
                <strong>Session expires:</strong>{" "}
                {new Date(session.expiresAt).toLocaleString()}
              </div>
              <div className="flex items-center gap-1.5">
                <strong>Re-auth status:</strong>
                {session.isReauthFresh ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Fresh
                  </span>
                ) : (
                  <span className="text-amber-700 font-semibold">Expired (&gt;15m)</span>
                )}
              </div>
            </div>
            {reauthMsg ? (
              <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2">
                {reauthMsg}
              </p>
            ) : null}
            <form onSubmit={handleReauth} className="space-y-2 pt-1">
              <input
                type="password"
                required
                value={reauthPassword}
                onChange={(e) => setReauthPassword(e.target.value)}
                placeholder="Confirm password to re-auth"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={reauthing}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                {reauthing ? "Checking..." : "Re-authenticate Session"}
              </button>
            </form>
          </div>

          <div className="rounded-2xl bg-white border border-rose-200 p-5 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-rose-900 flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-rose-600" />
              Delete Account (NFR-07)
            </h2>
            <p className="text-xs text-slate-600">
              Removes your profile details, active sessions, and buyer requirements.
              Immutable audit log entries are retained per compliance rules.
            </p>
            {deleteErr ? (
              <p className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-2">
                {deleteErr}
              </p>
            ) : null}
            <form onSubmit={handleDeleteAccount} className="space-y-2">
              <input
                type="password"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Current password"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder='Type "DELETE" to confirm'
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={deleting}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? "Deleting..." : "Delete Account Permanently"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
