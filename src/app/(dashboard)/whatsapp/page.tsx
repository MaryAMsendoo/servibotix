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
import { Badge } from "../../../components/ui/Badge";
import { Toggle } from "../../../components/ui/Toggle";
import { Modal, ModalBody, ModalFooter } from "../../../components/ui/Modal";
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
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-up">

      {/* ── Hero Banner ──────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 p-6 lg:p-8 text-white">
        {/* Dot grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.9) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />
        {/* Glow blobs */}
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-brand-500/20 blur-3xl pointer-events-none" />
        <div className="absolute right-24 bottom-0 w-36 h-36 rounded-full bg-white/5 blur-2xl pointer-events-none" />

        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-green-500/20 border border-green-400/20 flex items-center justify-center flex-shrink-0 backdrop-blur-sm">
            <MessageCircle size={24} className="text-green-300" />
          </div>
          <div>
            <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight">WhatsApp</h1>
            <p className="text-brand-200/70 text-sm mt-0.5">Manage your connected WhatsApp Business account</p>
          </div>
        </div>
      </div>

      {/* ── Main Content ─────────────────────────────────────── */}
      {loading ? (
        <PageSpinner />
      ) : account === null ? (
        /* ── Empty State ── */
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 text-center">
          <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-green-100 to-emerald-100 flex items-center justify-center mb-6">
            <MessageCircle size={36} className="text-green-600" />
          </div>
          <h2 className="font-bold text-xl text-gray-900 mb-2">No WhatsApp account connected</h2>
          <p className="text-sm text-gray-500 max-w-sm mx-auto mb-6">
            Connect your WhatsApp Business account to start receiving and replying to messages from customers.
          </p>
          <Button
            variant="primary"
            icon={<MessageCircle size={16} />}
            onClick={handleConnect}
            loading={connecting}
          >
            Connect WhatsApp account
          </Button>
        </div>
      ) : (
        /* ── Connected Account Card ── */
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

          {/* Top section — account info */}
          <div className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-600 rounded-2xl flex items-center justify-center flex-shrink-0 text-white shadow-sm">
                  <MessageCircle size={22} />
                </div>
                <div>
                  <p className="font-bold text-gray-900 text-base leading-tight">
                    {account.business_name || "WhatsApp Business"}
                  </p>
                  <p className="text-sm text-gray-500 mt-0.5">{account.display_phone_number}</p>
                  <p className="text-xs text-gray-400 mt-1">Connected {formatDate(account.created_at)}</p>
                </div>
              </div>
              <Badge variant={account.is_active ? "success" : "default"} dot>
                {account.is_active ? "Active" : "Inactive"}
              </Badge>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-gray-100" />

          {/* Bot section */}
          <div className={`p-5 flex items-center justify-between transition-colors ${account.bot_enabled ? "bg-brand-50/40" : "bg-gray-50/50"}`}>
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  account.bot_enabled
                    ? "bg-gradient-to-br from-brand-700 to-brand-600 text-white shadow-sm"
                    : "bg-gray-200 text-gray-400"
                }`}
              >
                <Bot size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">AI Sales Bot</p>
                <p className="text-xs text-gray-400 mt-0.5">Auto-reply to customer messages</p>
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

          {/* Actions section */}
          <div className="p-5 border-t border-gray-100 flex items-center gap-3">
            <Button
              variant="primary"
              icon={<MessageSquare size={15} />}
              onClick={() => router.push(`/whatsapp/${account._id}/chats`)}
              className="flex-1"
            >
              View Chats
            </Button>
            <button
              onClick={() => setConfirmDisconnect(true)}
              className="p-2.5 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 border border-gray-100 hover:border-red-100 transition-colors"
              title="Disconnect account"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      )}

      {/* ── Disconnect Modal ─────────────────────────────────── */}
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
