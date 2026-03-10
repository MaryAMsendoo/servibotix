"use client";

import { useState, useEffect, useCallback } from "react";
import { Bot, MessageCircle } from "lucide-react";
import { WhatsAppAccount } from "../../../lib/types";
import { listWhatsAppAccounts, toggleBot } from "../../../lib/api/whatsapp";
import { useNotification } from "../../../contexts/NotificationContext";
import { Card, CardHeader, CardTitle } from "../../../components/ui/Card";
import { Toggle } from "../../../components/ui/Toggle";
import { EmptyState } from "../../../components/ui/EmptyState";
import { PageSpinner } from "../../../components/ui/Spinner";
import { Badge } from "../../../components/ui/Badge";

export default function BotPage() {
  const { success, error: toastError } = useNotification();

  const [accounts, setAccounts] = useState<WhatsAppAccount[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listWhatsAppAccounts();
      setAccounts(Array.isArray(res) ? res : []);
    } catch {
      toastError("Failed to load accounts");
    } finally {
      setLoading(false);
    }
  }, [toastError]);

  useEffect(() => { fetchAccounts(); }, [fetchAccounts]);

  async function handleToggleBot(account: WhatsAppAccount) {
    const newState = !account.bot_enabled;
    try {
      const updated = await toggleBot(account._id, newState);
      setAccounts((prev) => prev.map((a) => (a._id === account._id ? { ...a, bot_enabled: updated.bot_enabled } : a)));
      success(`Bot ${newState ? "enabled" : "disabled"} for ${account.display_phone_number}`);
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Failed to toggle bot");
    }
  }

  if (loading) return <PageSpinner />;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Bot Management</h1>
        <p className="text-sm text-gray-500 mt-0.5">Enable or disable your AI sales bot</p>
      </div>

      <Card padding="md">
        <CardHeader>
          <CardTitle>Bot Status</CardTitle>
        </CardHeader>
        {accounts.length === 0 ? (
          <EmptyState
            icon={<MessageCircle size={24} />}
            title="No WhatsApp accounts"
            description="Connect a WhatsApp account first to enable the bot."
          />
        ) : (
          <div className="divide-y divide-gray-100">
            {accounts.map((account) => (
              <div key={account._id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <Bot size={16} className="text-green-700" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{account.business_name || "WhatsApp Business"}</p>
                    <p className="text-xs text-gray-500">{account.display_phone_number}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={account.bot_enabled ? "success" : "default"}>
                    {account.bot_enabled ? "Active" : "Off"}
                  </Badge>
                  <Toggle
                    checked={account.bot_enabled ?? false}
                    onChange={() => handleToggleBot(account)}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
