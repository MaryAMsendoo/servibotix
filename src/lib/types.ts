// ─── Auth ────────────────────────────────────────────────────────────────────

export interface AuthTokens {
  token: string;
  refresh_token: string;
}

export interface LoginResponse extends AuthTokens {
  user?: User;
}

// ─── User ─────────────────────────────────────────────────────────────────────

export interface BusinessHours {
  always_open: boolean;
  open_time?: string;
  close_time?: string;
}

export interface User {
  _id: string;
  email: string;
  display_name?: string;
  phone?: string;
  business_name?: string;
  business_bio?: string;
  business_location?: string;
  business_category?: string | BusinessCategory;
  business_hours?: BusinessHours;
  is_email_verified: boolean;
  created_at: string;
  updated_at: string;
}

// ─── Business Categories ──────────────────────────────────────────────────────

export interface BusinessCategory {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  is_active: boolean;
}

// ─── Plans ─────────────────────────────────────────────────────────────────────

export interface Plan {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  price_monthly_usd: number | null;
  sales_per_day: number | null;
  bot_replies_per_day: number | null;
  cost_percent_per_sale_usd: number | null;
  is_active: boolean;
  deleted_at?: string;
}

export interface PlanUsage {
  daily_sales: number;
  daily_bot_replies: number;
  reset_at: string;
}

export interface PlanInfo {
  plan: Plan | null;
  is_active: boolean;
  expires_at: string | null;
  is_eligible_for_ultimate: boolean;
  limits: {
    sales_per_day: number | null;
    bot_replies_per_day: number | null;
  };
  usage: PlanUsage;
}

// ─── Subscription ──────────────────────────────────────────────────────────────

export interface Subscription {
  plan: Plan;
  is_active: boolean;
  expires_at: string | null;
  started_at: string | null;
  is_eligible_for_ultimate: boolean;
  limits: {
    sales_per_day: number | null;
    bot_replies_per_day: number | null;
  };
  usage: PlanUsage;
}

export interface InitiateSubscriptionResponse {
  authorization_url: string;
  reference: string;
  plan: { id: string; name: string; slug: string };
}

// ─── Products ─────────────────────────────────────────────────────────────────

export interface Product {
  _id: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  category?: string;
  available: boolean;
  image_url?: string;
  user: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface CreateProductInput {
  name: string;
  description?: string;
  price: number;
  currency?: string;
  category?: string;
  available?: boolean;
  image_url?: string;
}

export interface UpdateProductInput extends Partial<CreateProductInput> {}

// ─── Orders ───────────────────────────────────────────────────────────────────

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "in_transit"
  | "delivered"
  | "cancelled"
  | "refunded"
  | "failed";

export interface OrderItem {
  product_id: string;
  name: string;
  quantity: number;
  price: number;
}

export interface Order {
  _id: string;
  seller: string;
  whatsapp_account: string;
  customer_wa_id: string;
  customer_name?: string;
  product: string | Product;
  product_name: string;
  amount: number;
  currency: string;
  status: OrderStatus;
  payment_reference?: string;
  seller_payout_status?: string;
  created_at: string;
  updated_at: string;
}

export interface OrdersResponse {
  data: Order[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  };
}

// ─── WhatsApp ─────────────────────────────────────────────────────────────────

export interface WhatsAppAccount {
  _id: string;
  phone_number_id: string;
  display_phone_number: string;
  business_name?: string;
  is_active: boolean;
  bot_enabled?: boolean;
  created_at: string;
}

export interface ChatContact {
  contact_wa_id: string;
  contact_name?: string;
  last_message?: string;
  last_message_at?: string;
  last_direction?: "incoming" | "outgoing";
  unread_count: number;
}

export interface ChatMessage {
  _id: string;
  contact_wa_id: string;
  contact_name?: string;
  direction: "incoming" | "outgoing";
  type: string;
  text?: string;
  status: string;
  wa_timestamp?: string;
  created_at: string;
  expires_at?: string;
}

export interface ChatMessagesResponse {
  messages: ChatMessage[];
  total: number;
  limit: number;
  offset: number;
}

// ─── Transactions ──────────────────────────────────────────────────────────────

export interface Transaction {
  _id: string;
  reference: string;
  amount: number;
  currency: string;
  status: "pending" | "success" | "failed" | "reversed";
  type: "payment" | "transfer";
  description?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface TransactionsResponse {
  data: Transaction[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  };
}

// ─── Banks ────────────────────────────────────────────────────────────────────

export interface Bank {
  _id: string;
  name: string;
  code: string;
  is_active: boolean;
}

// ─── Reviews ──────────────────────────────────────────────────────────────────

export interface Review {
  _id: string;
  order: string;
  seller: string;
  whatsapp_account?: string;
  customer_wa_id: string;
  customer_name?: string;
  rating: number;
  comment?: string;
  products?: string[];
  created_at: string;
}

export interface ReviewsResponse {
  reviews: Review[];
  total: number;
  avg_rating: number;
}

// ─── API Helpers ──────────────────────────────────────────────────────────────

export interface ApiError {
  status: number;
  message: string;
  code?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  };
}
