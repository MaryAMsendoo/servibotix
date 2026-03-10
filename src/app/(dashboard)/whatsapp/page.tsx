"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Trash2, MessageSquare, Bot } from "lucide-react";
import { WhatsAppAccount } from "../../../lib/types";
import {
  listWhatsAppAccounts,
  disconnectWhatsAppAccount,
  getWhatsAppOAuthUrl,
  toggleBot,
} from "../../../lib/api/whatsapp";
import { useNotification } from "../../../contexts/NotificationContext";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { Badge } from "../../../components/ui/Badge";
import { Toggle } from "../../../components/ui/Toggle";
import { Modal, ModalBody, ModalFooter } from "../../../components/ui/Modal";
import { EmptyState } from "../../../components/ui/EmptyState";
import { PageSpinner } from "../../../components/ui/Spinner";
import { formatDate } from "../../../lib/utils";

export default function WhatsAppPage() {
  const router = useRouter();
  const { success, error: toastError } = useNotification();

  const [account, setAccount] = useState<WhatsAppAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingBot, setTogglingBot] = useState(false);

  const fetchAccount = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listWhatsAppAccounts();
      const list = Array.isArray(res) ? res : [];
      setAccount(list[0] ?? null);
    } catch {
      toastError("Failed to load WhatsApp account");
    } finally {
      setLoading(false);
    }
  }, [toastError]);

  useEffect(() => { fetchAccount(); }, [fetchAccount]);

  async function handleConnect() {
    setConnecting(true);
    try {
      const callbackUrl = `${window.location.origin}/whatsapp/callback`;
      const res = await getWhatsAppOAuthUrl(callbackUrl);
      window.location.href = res.oauth_url;
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Failed to get connect URL");
      setConnecting(false);
    }
  }

  async function handleToggleBot() {
    if (!account) return;
    const newState = !account.bot_enabled;
    setTogglingBot(true);
    try {
      const updated = await toggleBot(account._id, newState);
      setAccount((prev) => prev ? { ...prev, bot_enabled: updated.bot_enabled } : prev);
      success(`Bot ${newState ? "enabled" : "disabled"}`);
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Failed to toggle bot");
    } finally {
      setTogglingBot(false);
    }
  }

  async function handleDisconnect() {
    if (!account) return;
    setDeleting(true);
    try {
      await disconnectWhatsAppAccount(account._id);
      setAccount(null);
      success("Account disconnected");
      setConfirmDisconnect(false);
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Failed to disconnect");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">WhatsApp</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage your connected WhatsApp Business account</p>
      </div>

      {loading ? (
        <PageSpinner />
      ) : account === null ? (
        <EmptyState
          icon={<MessageCircle size={32} />}
          title="No WhatsApp account connected"
          description="Connect your WhatsApp Business account to start receiving and replying to messages."
          action={
            <Button variant="primary" icon={<MessageCircle size={16} />} onClick={handleConnect} loading={connecting}>
              Connect WhatsApp account
            </Button>
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          {/* Account header */}
          <div className="flex items-start justify-between p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <MessageCircle size={20} className="text-green-700" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">{account.business_name || "WhatsApp Business"}</p>
                <p className="text-sm text-gray-500">{account.display_phone_number}</p>
                <p className="text-xs text-gray-400 mt-0.5">Connected {formatDate(account.created_at)}</p>
              </div>
            </div>
            <Badge variant={account.is_active ? "success" : "default"} dot>
              {account.is_active ? "Active" : "Inactive"}
            </Badge>
          </div>

          {/* Bot toggle */}
          <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100 bg-gray-50/50">
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${account.bot_enabled ? "bg-brand-100" : "bg-gray-100"}`}>
                <Bot size={16} className={account.bot_enabled ? "text-brand-700" : "text-gray-400"} />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">AI Sales Bot</p>
                <p className="text-xs text-gray-400">Auto-reply to customer messages</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={account.bot_enabled ? "success" : "default"}>
                {account.bot_enabled ? "Active" : "Off"}
              </Badge>
              <Toggle
                checked={account.bot_enabled ?? false}
                onChange={handleToggleBot}
                disabled={togglingBot}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 px-5 py-4 border-t border-gray-100">
            <Button
              variant="secondary"
              size="sm"
              icon={<MessageSquare size={14} />}
              onClick={() => router.push(`/whatsapp/${account._id}/chats`)}
              className="flex-1"
            >
              View chats
            </Button>
            <button
              onClick={() => setConfirmDisconnect(true)}
              className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
              title="Disconnect account"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </Card>
      )}

      <Modal
        open={confirmDisconnect}
        onClose={() => setConfirmDisconnect(false)}
        title="Disconnect account"
        size="sm"
      >
        <ModalBody>
          <p className="text-sm text-gray-600">
            Are you sure you want to disconnect{" "}
            <strong>{account?.display_phone_number}</strong>? This will stop all bot activity.
          </p>
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={() => setConfirmDisconnect(false)}>Cancel</Button>
          <Button variant="danger" loading={deleting} onClick={handleDisconnect}>Disconnect</Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
