export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "/api/v1";

export const TOKEN_KEY = "serv_access_token";
export const REFRESH_TOKEN_KEY = "serv_refresh_token";

export const ROUTES = {
  login: "/login",
  signup: "/signup",
  verify: "/verify",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  dashboard: "/dashboard",
  products: "/products",
  orders: "/orders",
  customers: "/customers",
  bot: "/bot",
  whatsapp: "/whatsapp",
  whatsappCallback: "/whatsapp/callback",
  analytics: "/analytics",
  transactions: "/transactions",
  account: "/account",
  subscription: "/subscription",
  subscriptionVerify: "/subscription/verify",
} as const;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending_payment: "Pending Payment",
  paid: "Paid",
  in_transit: "In Transit",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  failed: "Failed",
};

export const ORDER_STATUS_COLORS: Record<string, string> = {
  pending_payment: "warning",
  paid: "info",
  in_transit: "brand",
  delivered: "success",
  cancelled: "default",
  refunded: "default",
  failed: "danger",
};
