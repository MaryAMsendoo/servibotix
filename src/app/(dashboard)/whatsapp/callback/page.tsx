"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, XCircle } from "lucide-react";
import { listWhatsAppAccounts } from "../../../../lib/api/whatsapp";
import { PageSpinner } from "../../../../components/ui/Spinner";
import { Button } from "../../../../components/ui/Button";

export default function WhatsAppCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");

  useEffect(() => {
    async function handle() {
      try {
        const accounts = await listWhatsAppAccounts();
        if (!accounts || accounts.length === 0) {
          setStatus("error");
        } else {
          setStatus("success");
          setTimeout(() => router.replace("/whatsapp"), 2000);
        }
      } catch {
        setStatus("error");
      }
    }
    handle();
  }, [router]);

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
            <p className="text-gray-500 text-sm">Your WhatsApp account has been connected.</p>
            <p className="text-gray-400 text-xs mt-2">Redirecting to your accounts…</p>
          </>
        )}
        {status === "error" && (
          <>
            <XCircle size={48} className="text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Connection failed</h2>
            <p className="text-gray-500 text-sm mb-4">Could not connect your WhatsApp account. Please try again.</p>
            <Button variant="primary" onClick={() => router.replace("/whatsapp")}>
              Back to WhatsApp
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
