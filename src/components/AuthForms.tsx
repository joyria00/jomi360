"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, KeyRound, ShieldCheck, UserPlus } from "lucide-react";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"buyer_investor" | "seller">("buyer_investor");
  const [activeMode, setActiveMode] = useState<"buyer" | "investor">("buyer");
  const [nidNumber, setNidNumber] = useState("");
  const [nidFile, setNidFile] = useState<{
    name: string;
    mime: "application/pdf" | "image/jpeg" | "image/png";
    base64: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleNidFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setNidFile(null);
      return;
    }
    const allowed = ["application/pdf", "image/jpeg", "image/png"];
    if (!allowed.includes(file.type)) {
      setError("NID document must be a PDF, JPG, or PNG file.");
      e.target.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("NID document must be 10 MB or smaller.");
      e.target.value = "";
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      setNidFile({
        name: file.name,
        mime: file.type as "application/pdf" | "image/jpeg" | "image/png",
        base64,
      });
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
          password,
          role,
          activeMode,
          nidNumber: nidNumber.trim() || undefined,
          nidDocumentName: nidFile?.name,
          nidDocumentMime: nidFile?.mime,
          nidDocumentBase64: nidFile?.base64,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to create account.");
        return;
      }
      window.location.assign(role === "buyer_investor" ? "/marketplace" : "/seller");
    } catch {
      setError("Network error while creating account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
        >
          {error}
        </div>
      ) : null}

      <div>
        <label htmlFor="reg-name" className="block text-sm font-medium text-slate-800 mb-1">
          Full name
        </label>
        <input
          id="reg-name"
          type="text"
          required
          minLength={2}
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Rupsana Akter Joyria"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="reg-email" className="block text-sm font-medium text-slate-800 mb-1">
            Email address <span className="text-slate-400 font-normal">(or phone)</span>
          </label>
          <input
            id="reg-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <div>
          <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-800 mb-1">
            Mobile number <span className="text-slate-400 font-normal">(BD or E.164)</span>
          </label>
          <input
            id="reg-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01712345678"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
      </div>

      <div>
        <label htmlFor="reg-password" className="block text-sm font-medium text-slate-800 mb-1">
          Password <span className="text-slate-400 font-normal">(min 8 characters)</span>
        </label>
        <div className="relative">
          <input
            id="reg-password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2.5 top-2 text-slate-500 hover:text-slate-800"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div>
        <span className="block text-sm font-medium text-slate-800 mb-1.5">Primary account role</span>
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setRole("buyer_investor")}
            className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
              role === "buyer_investor"
                ? "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600"
                : "border-slate-200 hover:bg-slate-50"
            }`}
          >
            <div className="text-sm font-semibold text-slate-900">Buyer / Investor</div>
            <div className="text-xs text-slate-600 mt-0.5">
              Save land requirements, search plots, and run advisor workflows.
            </div>
          </button>
          <button
            type="button"
            onClick={() => setRole("seller")}
            className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
              role === "seller"
                ? "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600"
                : "border-slate-200 hover:bg-slate-50"
            }`}
          >
            <div className="text-sm font-semibold text-slate-900">Seller / Landowner</div>
            <div className="text-xs text-slate-600 mt-0.5">
              Submit land details &amp; private documents for review (future module).
            </div>
          </button>
        </div>
      </div>

      {role === "buyer_investor" ? (
        <div>
          <label htmlFor="reg-mode" className="block text-sm font-medium text-slate-800 mb-1">
            Starting workflow mode
          </label>
          <select
            id="reg-mode"
            value={activeMode}
            onChange={(e) => setActiveMode(e.target.value as "buyer" | "investor")}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="buyer">Buyer mode (known area, size &amp; budget)</option>
            <option value="investor">Investor mode (discover areas first)</option>
          </select>
        </div>
      ) : null}

      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
        <div>
          <span className="block text-sm font-semibold text-slate-900">
            NID Verification <span className="text-slate-500 font-normal">(Buyer, Seller &amp; Investor)</span>
          </span>
          <p className="text-xs text-slate-600 mt-0.5">
            Upload your National ID (NID) as part of authentication. An admin will verify this document before granting full system access.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-nid-number" className="block text-xs font-medium text-slate-700 mb-1">
              NID Number
            </label>
            <input
              id="reg-nid-number"
              type="text"
              required
              minLength={10}
              maxLength={30}
              value={nidNumber}
              onChange={(e) => setNidNumber(e.target.value)}
              placeholder="10, 13, or 17 digit NID"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div>
            <label htmlFor="reg-nid-file" className="block text-xs font-medium text-slate-700 mb-1">
              NID Document (PDF, JPG, PNG · max 10 MB)
            </label>
            <input
              id="reg-nid-file"
              type="file"
              required
              accept="application/pdf,image/jpeg,image/png"
              onChange={handleNidFileChange}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 file:mr-2 file:rounded-md file:border-0 file:bg-[#0b1714] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#d4f36a] cursor-pointer"
            />
            {nidFile ? (
              <p className="text-[11px] text-emerald-700 mt-1 truncate">
                Selected: {nidFile.name}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1714] px-4 py-2.5 text-sm font-bold text-[#d4f36a] hover:bg-[#142520] disabled:opacity-60 cursor-pointer"
      >
        <UserPlus className="h-4 w-4" />
        {submitting ? "Creating account..." : "Create Account"}
      </button>

      <p className="text-xs text-slate-500 text-center">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-emerald-700 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Invalid credentials.");
        return;
      }

      const fallback =
        data.user?.role === "admin_reviewer"
          ? "/admin"
          : data.user?.role === "buyer_investor"
            ? "/marketplace"
            : "/seller";
      const target = nextPath && nextPath.startsWith("/") ? nextPath : fallback;
      window.location.assign(target);
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
        >
          {error}
        </div>
      ) : null}

      <div>
        <label htmlFor="login-id" className="block text-sm font-medium text-slate-800 mb-1">
          Email or mobile number
        </label>
        <input
          id="login-id"
          type="text"
          required
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="you@example.com or 01712345678"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label htmlFor="login-pw" className="block text-sm font-medium text-slate-800">
            Password
          </label>
          <Link
            href="/reset-password"
            className="text-xs font-medium text-emerald-700 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <input
            id="login-pw"
            type={showPassword ? "text" : "password"}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2.5 top-2 text-slate-500 hover:text-slate-800"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1714] px-4 py-2.5 text-sm font-bold text-[#d4f36a] hover:bg-[#142520] disabled:opacity-60 cursor-pointer"
      >
        <ShieldCheck className="h-4 w-4" />
        {submitting ? "Signing in..." : "Sign In"}
      </button>

      <p className="text-xs text-slate-500 text-center">
        New to Jomi360?{" "}
        <Link href="/register" className="font-semibold text-emerald-700 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function PasswordResetForm() {
  const router = useRouter();
  const [step, setStep] = useState<"request" | "confirm">("request");
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/password-reset/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not send reset code.");
        return;
      }
      setDemoCode(data.demoCode ?? null);
      setStatusMsg(data.message ?? "Reset code issued.");
      setStep("confirm");
    } catch {
      setError("Network error while requesting reset code.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/password-reset/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, code, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to reset password.");
        return;
      }
      router.push("/login");
    } catch {
      setError("Network error while confirming password reset.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
        >
          {error}
        </div>
      ) : null}

      {statusMsg ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
          {statusMsg}
        </div>
      ) : null}

      {demoCode ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
          <strong>Pilot Demo Mode (No SMS/SMTP configured):</strong> Use reset code{" "}
          <span className="font-mono font-bold text-sm">{demoCode}</span>
        </div>
      ) : null}

      {step === "request" ? (
        <form onSubmit={handleRequest} className="space-y-4">
          <div>
            <label htmlFor="rst-id" className="block text-sm font-medium text-slate-800 mb-1">
              Registered email or mobile number
            </label>
            <input
              id="rst-id"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@example.com or 01712345678"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
          >
            <KeyRound className="h-4 w-4" />
            {submitting ? "Requesting code..." : "Send Reset Code"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleConfirm} className="space-y-4">
          <div>
            <label htmlFor="rst-code" className="block text-sm font-medium text-slate-800 mb-1">
              6-digit verification code
            </label>
            <input
              id="rst-code"
              type="text"
              required
              pattern="\d{6}"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div>
            <label htmlFor="rst-pw" className="block text-sm font-medium text-slate-800 mb-1">
              New password
            </label>
            <input
              id="rst-pw"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep("request")}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Updating..." : "Confirm New Password"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
