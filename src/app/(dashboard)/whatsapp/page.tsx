"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Plus, Trash2, MessageSquare, Wifi, WifiOff, Bot } from "lucide-react";
import { WhatsAppAccount } from "../../../lib/types";
import {
  listWhatsAppAccounts,
  disconnectWhatsAppAccount,
  getWhatsAppOAuthUrl,
} from "../../../lib/api/whatsapp";
import { useNotification } from "../../../contexts/NotificationContext";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { Badge } from "../../../components/ui/Badge";
import { Modal, ModalBody, ModalFooter } from "../../../components/ui/Modal";
import { EmptyState } from "../../../components/ui/EmptyState";
import { PageSpinner } from "../../../components/ui/Spinner";
import { formatDate } from "../../../lib/utils";

export default function WhatsAppPage() {
  const router = useRouter();
  const { success, error: toastError } = useNotification();

  const [accounts, setAccounts] = useState<WhatsAppAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WhatsAppAccount | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listWhatsAppAccounts();
      setAccounts(Array.isArray(res) ? res : []);
    } catch {
      toastError("Failed to load WhatsApp accounts");
    } finally {
      setLoading(false);
    }
  }, [toastError]);

  useEffect(() => { fetchAccounts(); }, [fetchAccounts]);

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

  async function handleDisconnect() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await disconnectWhatsAppAccount(deleteTarget._id);
      setAccounts((prev) => prev.filter((a) => a._id !== deleteTarget._id));
      success("Account disconnected");
      setDeleteTarget(null);
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Failed to disconnect");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">WhatsApp Accounts</h1>
          <p className="text-sm text-gray-500 mt-0.5">Connect your WhatsApp Business accounts</p>
        </div>
        <Button
          variant="primary"
          icon={<Plus size={16} />}
          onClick={handleConnect}
          loading={connecting}
        >
          Connect account
        </Button>
      </div>

      {loading ? (
        <PageSpinner />
      ) : accounts.length === 0 ? (
        <EmptyState
          icon={<MessageCircle size={32} />}
          title="No WhatsApp accounts connected"
          description="Connect your WhatsApp Business account to start receiving and replying to messages."
          action={
            <Button variant="primary" icon={<Plus size={16} />} onClick={handleConnect} loading={connecting}>
              Connect your first account
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {accounts.map((account) => (
            <AccountCard
              key={account._id}
              account={account}
              onChats={() => router.push(`/whatsapp/${account._id}/chats`)}
              onBot={() => router.push("/bot")}
              onDisconnect={() => setDeleteTarget(account)}
            />
          ))}
        </div>
      )}

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Disconnect account"
        size="sm"
      >
        <ModalBody>
          <p className="text-sm text-gray-600">
            Are you sure you want to disconnect{" "}
            <strong>{deleteTarget?.display_phone_number}</strong>? This will stop all bot activity for this account.
          </p>
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" loading={deleting} onClick={handleDisconnect}>Disconnect</Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}

function AccountCard({
  account,
  onChats,
  onBot,
  onDisconnect,
}: {
  account: WhatsAppAccount;
  onChats: () => void;
  onBot: () => void;
  onDisconnect: () => void;
}) {
  return (
    <Card padding="md" className="flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <MessageCircle size={20} className="text-green-700" />
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-sm">{account.business_name || "WhatsApp Business"}</p>
            <p className="text-xs text-gray-500">{account.display_phone_number}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {account.is_active ? (
            <Badge variant="success" dot>Active</Badge>
          ) : (
            <Badge variant="default" dot>Inactive</Badge>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className={`flex items-center gap-1.5 text-xs ${account.bot_enabled ? "text-brand-700" : "text-gray-400"}`}>
          {account.bot_enabled ? <Bot size={14} /> : <Bot size={14} />}
          Bot {account.bot_enabled ? "ON" : "OFF"}
        </div>
      </div>

      <p className="text-xs text-gray-400">Connected {formatDate(account.created_at)}</p>

      <div className="flex gap-2 pt-1 border-t border-gray-100">
        <Button variant="secondary" size="sm" icon={<MessageSquare size={14} />} onClick={onChats} className="flex-1">
          Chats
        </Button>
        <Button variant="ghost" size="sm" icon={<Bot size={14} />} onClick={onBot} className="flex-1">
          Bot
        </Button>
        <button
          onClick={onDisconnect}
          className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
          title="Disconnect"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </Card>
  );
}
