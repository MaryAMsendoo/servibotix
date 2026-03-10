import { apiGet } from "./client";
import { Review, ReviewsResponse } from "../types";

interface ReviewsParams {
  account_id?: string;
  product_id?: string;
  page?: number;
  limit?: number;
}

export const getReviews = (params?: ReviewsParams) => {
  const q = new URLSearchParams();
  if (params?.account_id) q.set("account_id", params.account_id);
  if (params?.product_id) q.set("product_id", params.product_id);
  if (params?.page) q.set("page", String(params.page));
  if (params?.limit) q.set("limit", String(params.limit));
  const qs = q.toString();
  return apiGet<ReviewsResponse>(`/reviews${qs ? `?${qs}` : ""}`);
};

export const getReviewByOrder = (orderId: string) =>
  apiGet<Review>(`/reviews/order/${orderId}`);
