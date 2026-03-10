"use client";

import { useState, useEffect, useCallback } from "react";
import { Bot, Plus, Trash2, MessageCircle } from "lucide-react";
import { WhatsAppAccount } from "../../../lib/types";
import { listWhatsAppAccounts, toggleBot } from "../../../lib/api/whatsapp";
import { useNotification } from "../../../contexts/NotificationContext";
import { Card, CardHeader, CardTitle } from "../../../components/ui/Card";
import { Toggle } from "../../../components/ui/Toggle";
import { Input } from "../../../components/ui/Input";
import { Textarea } from "../../../components/ui/Textarea";
import { Button } from "../../../components/ui/Button";
import { EmptyState } from "../../../components/ui/EmptyState";
import { PageSpinner } from "../../../components/ui/Spinner";
import { Badge } from "../../../components/ui/Badge";

interface Faq {
  question: string;
  answer: string;
}

export default function BotPage() {
  const { success, error: toastError } = useNotification();

  const [accounts, setAccounts] = useState<WhatsAppAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [greeting, setGreeting] = useState(
    "Hello! 👋 Welcome to our store. How can I help you today?"
  );
  const [faqs, setFaqs] = useState<Faq[]>([
    { question: "What do you sell?", answer: "We sell quality products at affordable prices. Ask us for our current catalogue!" },
    { question: "How do I pay?", answer: "Click the payment link in our post to pay securely online." },
  ]);
  const [newQ, setNewQ] = useState("");
  const [newA, setNewA] = useState("");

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

  function addFaq() {
    if (!newQ.trim() || !newA.trim()) return;
    setFaqs((prev) => [...prev, { question: newQ.trim(), answer: newA.trim() }]);
    setNewQ("");
    setNewA("");
    success("FAQ added");
  }

  function removeFaq(index: number) {
    setFaqs((prev) => prev.filter((_, i) => i !== index));
  }

  if (loading) return <PageSpinner />;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Bot Management</h1>
        <p className="text-sm text-gray-500 mt-0.5">Configure and control your AI sales bot</p>
      </div>

      {/* Bot toggle per account */}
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

      {/* Greeting message */}
      <Card padding="md">
        <CardHeader className="mb-3">
          <CardTitle>Greeting Message</CardTitle>
        </CardHeader>
        <Textarea
          value={greeting}
          onChange={(e) => setGreeting(e.target.value)}
          rows={3}
          hint="This is the first message the bot sends when a customer initiates a conversation."
        />
        <Button
          variant="primary"
          size="sm"
          className="mt-3"
          onClick={() => success("Greeting saved (local preview only)")}
        >
          Save greeting
        </Button>
      </Card>

      {/* FAQs */}
      <Card padding="md">
        <CardHeader className="mb-4">
          <CardTitle>FAQ Responses</CardTitle>
          <span className="text-xs text-gray-500">{faqs.length} FAQ{faqs.length !== 1 ? "s" : ""}</span>
        </CardHeader>

        <div className="space-y-3 mb-5">
          {faqs.map((faq, i) => (
            <div key={i} className="bg-gray-50 rounded-xl p-4 flex gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 mb-1">Q: {faq.question}</p>
                <p className="text-sm text-gray-600">A: {faq.answer}</p>
              </div>
              <button
                onClick={() => removeFaq(i)}
                className="p-1 text-gray-400 hover:text-red-600 transition-colors flex-shrink-0"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        {/* Add FAQ */}
        <div className="border-t border-gray-100 pt-4 space-y-3">
          <p className="text-sm font-medium text-gray-700">Add new FAQ</p>
          <Input
            label="Question"
            value={newQ}
            onChange={(e) => setNewQ(e.target.value)}
            placeholder="e.g. Do you offer delivery?"
          />
          <Textarea
            label="Answer"
            value={newA}
            onChange={(e) => setNewA(e.target.value)}
            placeholder="e.g. Yes, we deliver nationwide within 2-3 business days."
            rows={2}
          />
          <Button
            variant="secondary"
            size="sm"
            icon={<Plus size={14} />}
            onClick={addFaq}
            disabled={!newQ.trim() || !newA.trim()}
          >
            Add FAQ
          </Button>
        </div>
      </Card>
    </div>
  );
}
