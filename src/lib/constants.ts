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
