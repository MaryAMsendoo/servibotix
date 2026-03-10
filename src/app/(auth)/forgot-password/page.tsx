"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import { forgotPassword } from "../../../lib/api/auth";
import { useNotification } from "../../../contexts/NotificationContext";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { validateEmail } from "../../../lib/utils";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { success, error: toastError } = useNotification();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validateEmail(email);
    setEmailError(err);
    if (err) return;
    setLoading(true);
    try {
      await forgotPassword(email);
      success("If that email is registered, a reset code was sent.");
      router.push(`/reset-password?email=${encodeURIComponent(email)}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Request failed";
      toastError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="mb-1">
        <h1 className="text-2xl font-bold text-gray-900">Forgot your password?</h1>
        <p className="text-sm text-gray-500 mt-1">
          Enter your email and we&apos;ll send you a reset code.
        </p>
      </div>

      <Input
        label="Email address"
        type="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={emailError}
        icon={<Mail size={16} />}
        required
      />

      <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
        Send reset code
      </Button>

      <p className="text-sm text-center text-gray-500">
        Remembered it?{" "}
        <Link href="/login" className="text-brand-700 font-medium hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
