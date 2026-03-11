"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { useNotification } from "../../../contexts/NotificationContext";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { validateEmail, validateRequired } from "../../../lib/utils";
import { resendOtp, LoginError } from "../../../lib/api/auth";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { error: toastError } = useNotification();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  function validate() {
    const e: Record<string, string> = {};
    const em = validateEmail(form.email);
    if (em) e.email = em;
    const pm = validateRequired(form.password, "Password");
    if (pm) e.password = pm;
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await login(form.email, form.password);
      router.replace("/dashboard");
    } catch (err: unknown) {
      const isUnverified =
        err instanceof LoginError &&
        (err.code === "EMAIL_NOT_VERIFIED" ||
          err.message.toLowerCase().includes("not verified") ||
          err.message.toLowerCase().includes("verify your email"));

      if (isUnverified) {
        try {
          await resendOtp(form.email);
        } catch {
          // best-effort — proceed to verify page regardless
        }
        document.cookie = `pending_verify_email=${encodeURIComponent(form.email)}; max-age=600; path=/; samesite=lax`;
        router.replace("/verify");
        return;
      }

      const msg = err instanceof Error ? err.message : "Login failed";
      toastError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="mb-1">
        <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
        <p className="text-sm text-gray-500 mt-1">Sign in to your ServiBotix account</p>
      </div>

      <Input
        label="Email address"
        type="email"
        placeholder="you@example.com"
        value={form.email}
        onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
        error={errors.email}
        icon={<Mail size={16} />}
        required
        autoComplete="email"
      />

      <Input
        label="Password"
        type={showPw ? "text" : "password"}
        placeholder="Your password"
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
        autoComplete="current-password"
      />

      <div className="flex justify-end -mt-2">
        <Link
          href="/forgot-password"
          className="text-sm text-brand-700 hover:underline font-medium"
        >
          Forgot password?
        </Link>
      </div>

      <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full mt-1">
        Sign in
      </Button>

      <p className="text-sm text-center text-gray-500">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="text-brand-700 font-medium hover:underline">
          Create one
        </Link>
      </p>
    </form>
  );
}
