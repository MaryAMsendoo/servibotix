"use client";

import { useState, useEffect, useCallback, useRef, use } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send, RefreshCw } from "lucide-react";
import { ChatMessage } from "../../../../../../lib/types";
import { getChatMessages, sendWhatsAppMessage } from "../../../../../../lib/api/whatsapp";
import { useNotification } from "../../../../../../contexts/NotificationContext";
import { Avatar } from "../../../../../../components/ui/Avatar";
import { PageSpinner } from "../../../../../../components/ui/Spinner";
import { cn, timeAgo } from "../../../../../../lib/utils";

export default function ChatThreadPage({
  params,
}: {
  params: Promise<{ accountId: string; contactWaId: string }>;
}) {
  const { accountId, contactWaId } = use(params);
  const router = useRouter();
  const { error: toastError } = useNotification();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchMessages = useCallback(async () => {
    try {
      const res = await getChatMessages(accountId, contactWaId, { limit: 50 });
      // API returns newest first — reverse for display
      setMessages([...(res.messages ?? [])].reverse());
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [accountId, contactWaId]);

  useEffect(() => {
    fetchMessages();
    // Poll every 30s for new messages
    const interval = setInterval(fetchMessages, 30_000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || sending) return;
    const msg = text.trim();
    setText("");
    setSending(true);
    try {
      const sent = await sendWhatsAppMessage(accountId, contactWaId, msg);
      setMessages((prev) => [...prev, sent]);
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Failed to send message");
      setText(msg); // restore
    } finally {
      setSending(false);
    }
  }

  const contactName = messages.find((m) => m.contact_name)?.contact_name ?? contactWaId;

  return (
    <div className="max-w-2xl mx-auto h-[calc(100vh-120px)] flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-gray-200 mb-0">
        <button onClick={() => router.back()} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <Avatar name={contactName} size="md" />
        <div className="flex-1">
          <p className="font-semibold text-gray-900 text-sm">{contactName}</p>
          <p className="text-xs text-gray-500">{contactWaId}</p>
        </div>
        <button onClick={fetchMessages} className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors" title="Refresh">
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-4 space-y-3">
        {loading ? (
          <PageSpinner />
        ) : messages.length === 0 ? (
          <div className="text-center text-gray-400 text-sm py-12">No messages yet</div>
        ) : (
          messages.map((msg) => (
            <MessageBubble key={msg._id} message={msg} />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="flex gap-2 pt-4 border-t border-gray-200">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message…"
          disabled={sending}
          className="flex-1 h-10 px-3 rounded-lg border border-gray-300 text-sm outline-none focus:border-brand-600 focus:ring-1 focus:ring-brand-600 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          className="w-10 h-10 flex items-center justify-center rounded-lg bg-brand-800 text-white hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isOutgoing = message.direction === "outgoing";
  return (
    <div className={cn("flex", isOutgoing ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-xs lg:max-w-sm px-4 py-2.5 rounded-2xl text-sm",
          isOutgoing
            ? "bg-brand-800 text-white rounded-br-sm"
            : "bg-white border border-gray-200 text-gray-900 rounded-bl-sm shadow-sm"
        )}
      >
        <p className="leading-relaxed">{message.text}</p>
        <p className={cn("text-xs mt-1", isOutgoing ? "text-brand-300" : "text-gray-400")}>
          {message.wa_timestamp ? timeAgo(message.wa_timestamp) : timeAgo(message.created_at)}
        </p>
      </div>
    </div>
  );
}
