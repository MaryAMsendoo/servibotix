import { apiGet } from "./client";
import { Transaction, TransactionsResponse } from "../types";

interface TransactionsParams {
  status?: string;
  type?: string;
  limit?: number;
  page?: number;
}

export const getTransactions = (params?: TransactionsParams) => {
  const q = new URLSearchParams();
  if (params?.status) q.set("status", params.status);
  if (params?.type) q.set("type", params.type);
  if (params?.limit) q.set("limit", String(params.limit));
  if (params?.page) q.set("page", String(params.page));
  const qs = q.toString();
  return apiGet<TransactionsResponse>(`/transactions${qs ? `?${qs}` : ""}`);
};

export const getTransaction = (reference: string) =>
  apiGet<Transaction>(`/transactions/${reference}`);
