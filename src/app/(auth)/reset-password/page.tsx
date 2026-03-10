"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock } from "lucide-react";
import { resetPassword } from "../../../lib/api/auth";
import { useNotification } from "../../../contexts/NotificationContext";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { validatePassword, validateRequired } from "../../../lib/utils";

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const { success, error: toastError } = useNotification();

  const [form, setForm] = useState({ code: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  function validate() {
    const e: Record<string, string> = {};
    const cr = validateRequired(form.code, "Reset code");
    if (cr) e.code = cr;
    const pm = validatePassword(form.password);
    if (pm) e.password = pm;
    if (form.password !== form.confirmPassword) e.confirmPassword = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await resetPassword(email, form.code, form.password);
      success("Password reset! Please sign in with your new password.");
      router.push("/login");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Reset failed";
      toastError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="mb-1">
        <h1 className="text-2xl font-bold text-gray-900">Reset your password</h1>
        <p className="text-sm text-gray-500 mt-1">Enter the code from your email and a new password.</p>
      </div>

      <Input
        label="Reset code"
        type="text"
        placeholder="6-digit code"
        value={form.code}
        onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
        error={errors.code}
        required
      />

      <Input
        label="New password"
        type={showPw ? "text" : "password"}
        placeholder="Min 8 chars, upper, lower, digit, symbol"
        value={form.password}
        onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
        error={errors.password}
        icon={<Lock size={16} />}
        iconRight={
          <button type="button" onClick={() => setShowPw((s) => !s)} tabIndex={-1}>
            {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        }
        required
      />

      <Input
        label="Confirm new password"
        type={showPw ? "text" : "password"}
        placeholder="Repeat new password"
        value={form.confirmPassword}
        onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
        error={errors.confirmPassword}
        icon={<Lock size={16} />}
        required
      />

      <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
        Reset password
      </Button>

      <p className="text-sm text-center text-gray-500">
        <Link href="/login" className="text-brand-700 font-medium hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
