import { apiGet, apiPatch, apiPost } from "./client";
import { Order, OrderStatus, OrdersResponse } from "../types";

interface OrdersQueryParams {
  status?: OrderStatus;
  page?: number;
  limit?: number;
}

export const getOrders = (params?: OrdersQueryParams) => {
  const q = new URLSearchParams();
  if (params?.status) q.set("status", params.status);
  if (params?.page) q.set("page", String(params.page));
  if (params?.limit) q.set("limit", String(params.limit));
  const qs = q.toString();
  return apiGet<OrdersResponse>(`/orders${qs ? `?${qs}` : ""}`);
};

export const getOrder = (id: string) =>
  apiGet<Order>(`/orders/${id}`);

export const dispatchOrder = (id: string) =>
  apiPatch<Order>(`/orders/${id}/transit`);

export const deliverOrder = (id: string) =>
  apiPatch<Order>(`/orders/${id}/deliver`);

export const refundOrder = (id: string, note?: string) =>
  apiPost<Order>(`/orders/${id}/refund`, { note });

export const cancelOrder = (id: string, reason: string) =>
  apiPatch<Order>(`/orders/${id}/cancel`, { reason });
