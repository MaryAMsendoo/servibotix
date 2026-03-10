"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle, XCircle } from "lucide-react";
import { verifySubscription } from "../../../../lib/api/subscriptions";
import { PageSpinner } from "../../../../components/ui/Spinner";
import { Button } from "../../../../components/ui/Button";
import { formatDate } from "../../../../lib/utils";

function VerifyHandler() {
  const router = useRouter();
  const params = useSearchParams();
  const reference = params.get("reference") ?? params.get("trxref");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [planName, setPlanName] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function verify() {
      if (!reference) {
        setStatus("error");
        setMessage("No payment reference found.");
        return;
      }
      try {
        const res = await verifySubscription(reference);
        setPlanName(res.plan?.name ?? "");
        setExpiresAt(res.plan_expires_at ?? "");
        setStatus("success");
        setTimeout(() => router.replace("/subscription"), 3000);
      } catch (err: unknown) {
        setStatus("error");
        setMessage(err instanceof Error ? err.message : "Payment verification failed.");
      }
    }
    verify();
  }, [reference, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
        {status === "loading" && (
          <>
            <PageSpinner />
            <p className="mt-4 text-gray-600 text-sm">Verifying your payment…</p>
          </>
        )}
        {status === "success" && (
          <>
            <CheckCircle size={56} className="text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Payment successful!</h2>
            <p className="text-gray-600 mb-1">
              You are now on the <strong>{planName}</strong> plan.
            </p>
            {expiresAt && (
              <p className="text-sm text-gray-500">Expires: {formatDate(expiresAt)}</p>
            )}
            <p className="text-gray-400 text-xs mt-4">Redirecting to subscription page…</p>
          </>
        )}
        {status === "error" && (
          <>
            <XCircle size={56} className="text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Verification failed</h2>
            <p className="text-gray-500 text-sm mb-4">{message}</p>
            <Button variant="primary" onClick={() => router.replace("/subscription")}>
              Back to Subscription
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

export default function SubscriptionVerifyPage() {
  return (
    <Suspense>
      <VerifyHandler />
    </Suspense>
  );
}
