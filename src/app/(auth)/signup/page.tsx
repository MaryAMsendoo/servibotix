"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import { signupUser } from "../../../lib/api/auth";
import { useNotification } from "../../../contexts/NotificationContext";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { validateEmail, validatePassword } from "../../../lib/utils";

export default function SignupPage() {
  const router = useRouter();
  const { success, error: toastError } = useNotification();

  const [form, setForm] = useState({ email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  function validate() {
    const e: Record<string, string> = {};
    const em = validateEmail(form.email);
    if (em) e.email = em;
    const pm = validatePassword(form.password);
    if (pm) e.password = pm;
    if (form.password !== form.confirmPassword) {
      e.confirmPassword = "Passwords do not match";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await signupUser(form.email, form.password);
      success("Account created! Check your email for a verification code.");
      router.push(`/verify?email=${encodeURIComponent(form.email)}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Signup failed";
      toastError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="mb-1">
        <h1 className="text-2xl font-bold text-gray-900">Create your account</h1>
        <p className="text-sm text-gray-500 mt-1">Start automating your WhatsApp sales</p>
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
      />

      <Input
        label="Password"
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
        label="Confirm password"
        type={showPw ? "text" : "password"}
        placeholder="Repeat your password"
        value={form.confirmPassword}
        onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
        error={errors.confirmPassword}
        icon={<Lock size={16} />}
        required
      />

      <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full mt-1">
        Create account
      </Button>

      <p className="text-sm text-center text-gray-500">
        Already have an account?{" "}
        <Link href="/login" className="text-brand-700 font-medium hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
