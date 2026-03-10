import { apiPost, apiGet } from "./client";
import { InitiateSubscriptionResponse, Subscription } from "../types";

export const initiateSubscription = (plan_id: string, callback_url: string) =>
  apiPost<InitiateSubscriptionResponse>("/subscriptions/initiate", {
    plan_id,
    callback_url,
  });

export const verifySubscription = (reference: string) =>
  apiGet<{
    plan: { id: string; name: string; slug: string };
    plan_started_at: string;
    plan_expires_at: string;
  }>(`/subscriptions/verify/${reference}`);

export const getMySubscription = () =>
  apiGet<Subscription>("/subscriptions/me");
