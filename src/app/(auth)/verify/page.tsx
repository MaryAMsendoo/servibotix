"use client";

import { useState, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail } from "lucide-react";
import { verifyEmail, resendOtp } from "../../../lib/api/auth";
import { useNotification } from "../../../contexts/NotificationContext";
import { Button } from "../../../components/ui/Button";

function getAndClearPendingEmail(fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const match = document.cookie.match(/(?:^|;\s*)pending_verify_email=([^;]*)/);
  if (match) {
    document.cookie = "pending_verify_email=; max-age=0; path=/";
    return decodeURIComponent(match[1]);
  }
  return fallback;
}

function VerifyForm() {
  const router = useRouter();
  const params = useSearchParams();
  const email = getAndClearPendingEmail(params.get("email") ?? "");
  const { success, error: toastError } = useNotification();

  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  function handleChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...code];
    next[index] = digit;
    setCode(next);
    if (digit && index < 5) inputs.current[index + 1]?.focus();
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 6) {
      setCode(pasted.split(""));
      inputs.current[5]?.focus();
    }
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    const fullCode = code.join("");
    if (fullCode.length < 6) return;
    setLoading(true);
    try {
      await verifyEmail(email, fullCode);
      success("Email verified! You can now sign in.");
      router.push("/login");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Verification failed";
      toastError(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setResending(true);
    try {
      await resendOtp(email);
      success("Verification code resent!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to resend";
      toastError(msg);
    } finally {
      setResending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="mb-1">
        <div className="w-12 h-12 bg-brand-100 rounded-2xl flex items-center justify-center mb-4">
          <Mail size={24} className="text-brand-700" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900">Check your email</h1>
        <p className="text-sm text-gray-500 mt-1">
          Enter the 6-digit code sent to{" "}
          <span className="font-medium text-gray-700">{email || "your email"}</span>
        </p>
      </div>

      <div className="flex gap-2 justify-center" onPaste={handlePaste}>
        {code.map((digit, i) => (
          <input
            key={i}
            ref={(el) => { inputs.current[i] = el; }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            className="w-12 h-14 text-center text-xl font-bold border-2 rounded-xl outline-none transition-colors
              border-gray-200 focus:border-brand-600 text-gray-900"
          />
        ))}
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        loading={loading}
        className="w-full"
        disabled={code.join("").length < 6}
      >
        Verify email
      </Button>

      <p className="text-sm text-center text-gray-500">
        Didn&apos;t receive the code?{" "}
        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="text-brand-700 font-medium hover:underline disabled:opacity-50"
        >
          {resending ? "Resending…" : "Resend"}
        </button>
      </p>

      <p className="text-sm text-center text-gray-500">
        <Link href="/login" className="text-brand-700 font-medium hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

export default function VerifyPage() {
  return (
    <Suspense>
      <VerifyForm />
    </Suspense>
  );
}
