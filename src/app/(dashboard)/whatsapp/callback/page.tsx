"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle, XCircle } from "lucide-react";
import { exchangeWhatsAppCode } from "../../../../lib/api/whatsapp";
import { PageSpinner } from "../../../../components/ui/Spinner";
import { Button } from "../../../../components/ui/Button";

function CallbackHandler() {
  const router = useRouter();
  const params = useSearchParams();
  const code = params.get("code");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function handle() {
      if (!code) {
        setStatus("error");
        setMessage("No authorization code received from Meta.");
        return;
      }
      try {
        const res = await exchangeWhatsAppCode(code);
        const connected = (res as { connected?: number }).connected ?? 0;
        const already = (res as { already_connected?: number }).already_connected ?? 0;
        setStatus("success");
        setMessage(
          already > 0
            ? `${already} account(s) were already connected. ${connected} new account(s) added.`
            : `Successfully connected ${connected} WhatsApp account(s).`
        );
        setTimeout(() => router.replace("/whatsapp"), 2000);
      } catch (err: unknown) {
        setStatus("error");
        setMessage(err instanceof Error ? err.message : "Connection failed. Please try again.");
      }
    }
    handle();
  }, [code, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
        {status === "loading" && (
          <>
            <PageSpinner />
            <p className="mt-4 text-gray-600 text-sm">Connecting your WhatsApp account…</p>
          </>
        )}
        {status === "success" && (
          <>
            <CheckCircle size={48} className="text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Connected!</h2>
            <p className="text-gray-500 text-sm">{message}</p>
            <p className="text-gray-400 text-xs mt-2">Redirecting to your accounts…</p>
          </>
        )}
        {status === "error" && (
          <>
            <XCircle size={48} className="text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Connection failed</h2>
            <p className="text-gray-500 text-sm mb-4">{message}</p>
            <Button variant="primary" onClick={() => router.replace("/whatsapp")}>
              Back to WhatsApp
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

export default function WhatsAppCallbackPage() {
  return (
    <Suspense>
      <CallbackHandler />
    </Suspense>
  );
}
