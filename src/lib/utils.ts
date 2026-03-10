// ─── Class Name Merger ────────────────────────────────────────────────────────

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(" ");
}

// ─── Currency ─────────────────────────────────────────────────────────────────

export function formatCurrency(
  amount: number,
  currency = "NGN",
  locale = "en-NG"
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

// ─── Dates ───────────────────────────────────────────────────────────────────

export function formatDate(dateStr: string, opts?: Intl.DateTimeFormatOptions): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...opts,
  });
}

export function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(dateStr);
}

// ─── JWT ─────────────────────────────────────────────────────────────────────

export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(base64);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") return true;
  return payload.exp * 1000 < Date.now() + 30_000; // 30s buffer
}

// ─── Strings ─────────────────────────────────────────────────────────────────

export function truncate(str: string, len = 60): string {
  return str.length > len ? str.slice(0, len) + "…" : str;
}

export function initials(name?: string): string {
  if (!name) return "?";
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// ─── Analytics Helpers ───────────────────────────────────────────────────────

export function groupByDate<T extends { created_at: string }>(
  items: T[]
): Record<string, T[]> {
  return items.reduce(
    (acc, item) => {
      const key = item.created_at.slice(0, 10); // YYYY-MM-DD
      if (!acc[key]) acc[key] = [];
      acc[key].push(item);
      return acc;
    },
    {} as Record<string, T[]>
  );
}

export function groupByHour<T extends { created_at: string }>(
  items: T[]
): Record<number, T[]> {
  return items.reduce(
    (acc, item) => {
      const hr = new Date(item.created_at).getHours();
      if (!acc[hr]) acc[hr] = [];
      acc[hr].push(item);
      return acc;
    },
    {} as Record<number, T[]>
  );
}

// ─── Validators ──────────────────────────────────────────────────────────────

export function validateEmail(v: string): string | null {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : "Enter a valid email address";
}

export function validatePassword(v: string): string | null {
  if (v.length < 8) return "Password must be at least 8 characters";
  if (!/[A-Z]/.test(v)) return "Must contain an uppercase letter";
  if (!/[a-z]/.test(v)) return "Must contain a lowercase letter";
  if (!/\d/.test(v)) return "Must contain a number";
  if (!/[^A-Za-z0-9]/.test(v)) return "Must contain a special character";
  return null;
}

export function validateRequired(v: string, label = "This field"): string | null {
  return v.trim() ? null : `${label} is required`;
}

export function validatePhone(v: string): string | null {
  return /^\+?[0-9]{7,15}$/.test(v.replace(/\s/g, ""))
    ? null
    : "Enter a valid phone number";
}

export function validatePrice(v: number): string | null {
  return v > 0 ? null : "Price must be greater than 0";
}
