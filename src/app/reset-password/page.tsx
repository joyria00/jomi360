import { PasswordResetForm } from "@/components/AuthForms";

export default function ResetPasswordPage() {
  return (
    <div className="max-w-md mx-auto rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reset your password</h1>
        <p className="text-sm text-slate-600 mt-1">
          Request a 6-digit verification code for your registered email or phone number
          (`AUTH-06`).
        </p>
      </div>
      <PasswordResetForm />
    </div>
  );
}
