import { apiGet, apiPost, apiPatch, apiDelete } from "./client";
import {
  WhatsAppAccount,
  ChatContact,
  ChatMessagesResponse,
  ChatMessage,
} from "../types";

export const getWhatsAppOAuthUrl = (frontendRedirect: string) =>
  apiGet<{ oauth_url: string }>(
    `/whatsapp/oauth/url?frontend_redirect=${encodeURIComponent(frontendRedirect)}`
  );

export const getWhatsAppOAuthConfig = () =>
  apiGet<{ app_id: string; config_id: string }>("/whatsapp/oauth/config");

export const exchangeWhatsAppCode = (code: string) =>
  apiPost<{ connected: number; already_connected: number }>(
    "/whatsapp/oauth/exchange",
    { code }
  );

export const listWhatsAppAccounts = () =>
  apiGet<WhatsAppAccount[]>("/whatsapp/accounts");

export const disconnectWhatsAppAccount = (accountId: string) =>
  apiDelete<{ message: string }>(`/whatsapp/accounts/${accountId}`);

export const sendWhatsAppMessage = (accountId: string, contact_wa_id: string, text: string) =>
  apiPost<ChatMessage>(`/whatsapp/accounts/${accountId}/send`, {
    contact_wa_id,
    text,
  });

export const listChats = (accountId: string) =>
  apiGet<ChatContact[]>(`/whatsapp/accounts/${accountId}/chats`);

export const getChatMessages = (
  accountId: string,
  contactWaId: string,
  params?: { limit?: number; offset?: number }
) => {
  const q = new URLSearchParams();
  if (params?.limit) q.set("limit", String(params.limit));
  if (params?.offset) q.set("offset", String(params.offset));
  const qs = q.toString();
  return apiGet<ChatMessagesResponse>(
    `/whatsapp/accounts/${accountId}/chats/${contactWaId}${qs ? `?${qs}` : ""}`
  );
};

export const toggleBot = (accountId: string, enabled: boolean) =>
  apiPatch<WhatsAppAccount>(`/whatsapp/accounts/${accountId}/bot`, { enabled });
