"use client";

import { useState, useEffect, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, MessageCircle, Search } from "lucide-react";
import { ChatContact } from "../../../../../lib/types";
import { listChats } from "../../../../../lib/api/whatsapp";
import { useNotification } from "../../../../../contexts/NotificationContext";
import { Input } from "../../../../../components/ui/Input";
import { Avatar } from "../../../../../components/ui/Avatar";
import { Badge } from "../../../../../components/ui/Badge";
import { PageSpinner } from "../../../../../components/ui/Spinner";
import { EmptyState } from "../../../../../components/ui/EmptyState";
import { timeAgo } from "../../../../../lib/utils";

export default function ChatsPage({ params }: { params: Promise<{ accountId: string }> }) {
  const { accountId } = use(params);
  const router = useRouter();
  const { error: toastError } = useNotification();

  const [chats, setChats] = useState<ChatContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchChats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listChats(accountId);
      setChats(Array.isArray(res) ? res : []);
    } catch {
      toastError("Failed to load chats");
    } finally {
      setLoading(false);
    }
  }, [accountId, toastError]);

  useEffect(() => { fetchChats(); }, [fetchChats]);

  const filtered = chats.filter(
    (c) =>
      (c.contact_name ?? "").toLowerCase().includes(search.toLowerCase()) ||
      c.contact_wa_id.includes(search)
  );

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Chats</h1>
          <p className="text-sm text-gray-500">{chats.length} conversation{chats.length !== 1 ? "s" : ""}</p>
        </div>
      </div>

      <div className="mb-4">
        <Input
          placeholder="Search by name or number…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Search size={16} />}
        />
      </div>

      {loading ? (
        <PageSpinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<MessageCircle size={32} />}
          title="No conversations"
          description="Chats will appear here when customers message your business."
        />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden divide-y divide-gray-100">
          {filtered.map((chat) => (
            <button
              key={chat.contact_wa_id}
              onClick={() => router.push(`/whatsapp/${accountId}/chats/${chat.contact_wa_id}`)}
              className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 transition-colors text-left"
            >
              <Avatar name={chat.contact_name ?? chat.contact_wa_id} size="md" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-gray-900 text-sm truncate">
                    {chat.contact_name || chat.contact_wa_id}
                  </p>
                  <span className="text-xs text-gray-400 flex-shrink-0">
                    {chat.last_message_at ? timeAgo(chat.last_message_at) : ""}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <p className="text-xs text-gray-500 truncate">{chat.last_message ?? "No messages"}</p>
                  {chat.unread_count > 0 && (
                    <Badge variant="brand" className="flex-shrink-0">{chat.unread_count}</Badge>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
