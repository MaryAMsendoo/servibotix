"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ShoppingCart,
  Package,
  TrendingUp,
  Users,
  Clock,
  ArrowUpRight,
  Wallet,
  BarChart3,
} from "lucide-react";
import Link from "next/link";
import { Order } from "../../../lib/types";
import { getOrders } from "../../../lib/api/orders";
import { getProducts } from "../../../lib/api/products";
import { useAuth } from "../../../contexts/AuthContext";
import { Card, CardHeader, CardTitle } from "../../../components/ui/Card";
import { OrderStatusBadge } from "../../../components/orders/OrderStatusBadge";
import { PageSpinner } from "../../../components/ui/Spinner";
import { formatCurrency, formatDateTime } from "../../../lib/utils";
import { cn } from "../../../lib/utils";

interface Stats {
  totalOrders: number;
  totalRevenue: number;
  totalProducts: number;
  activeCustomers: number;
  pendingOrders: number;
  revenueToday: number;
  revenueWeek: number;
}

function isToday(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  return d.toDateString() === now.toDateString();
}

function isThisWeek(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  return d >= weekStart;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersRes, productsRes] = await Promise.all([
        getOrders({ limit: 50 }),
        getProducts({ limit: 100 }),
      ]);

      const allOrders = ordersRes.orders ?? [];
      const allProducts = Array.isArray(productsRes)
        ? productsRes
        : (productsRes as { products?: unknown[] }).products ?? [];

      const delivered = allOrders.filter((o) => o.status === "delivered");
      const customers = new Set(allOrders.map((o) => o.customer_wa_id)).size;
      const pending = allOrders.filter((o) =>
        ["pending_payment", "paid", "in_transit"].includes(o.status)
      ).length;

      const totalRevenue = delivered.reduce((s, o) => s + o.subtotal, 0);
      const revenueToday = delivered
        .filter((o) => isToday(o.created_at))
        .reduce((s, o) => s + o.subtotal, 0);
      const revenueWeek = delivered
        .filter((o) => isThisWeek(o.created_at))
        .reduce((s, o) => s + o.subtotal, 0);

      setOrders(allOrders.slice(0, 10));
      setStats({
        totalOrders: ordersRes.total ?? allOrders.length,
        totalRevenue,
        totalProducts: allProducts.length,
        activeCustomers: customers,
        pendingOrders: pending,
        revenueToday,
        revenueWeek,
      });
    } catch {
      // silently fail; show empty state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) return <PageSpinner />;

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric",
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-up">
      {/* Welcome */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-medium text-gray-400 mb-1 uppercase tracking-wider">{today}</p>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            {greeting()}, {user?.display_name ?? user?.business_name ?? "there"} 👋
          </h1>
          <p className="text-sm text-gray-500 mt-1">Here&apos;s what&apos;s happening with your business today.</p>
        </div>
        <Link
          href="/orders"
          className="hidden sm:flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:text-brand-800 transition-colors"
        >
          View all orders <ArrowUpRight size={15} />
        </Link>
      </div>

      {/* Primary KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Today's Revenue"
          value={formatCurrency(stats?.revenueToday ?? 0)}
          icon={<Wallet size={18} />}
          color="brand"
          delay={0}
        />
        <StatCard
          label="This Week"
          value={formatCurrency(stats?.revenueWeek ?? 0)}
          icon={<TrendingUp size={18} />}
          color="success"
          delay={50}
        />
        <StatCard
          label="Total Orders"
          value={String(stats?.totalOrders ?? 0)}
          icon={<ShoppingCart size={18} />}
          color="info"
          sub={`${stats?.pendingOrders ?? 0} pending`}
          delay={100}
        />
        <StatCard
          label="Customers"
          value={String(stats?.activeCustomers ?? 0)}
          icon={<Users size={18} />}
          color="warning"
          delay={150}
        />
      </div>

      {/* Secondary row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Revenue"
          value={formatCurrency(stats?.totalRevenue ?? 0)}
          icon={<BarChart3 size={18} />}
          color="brand"
          delay={0}
        />
        <StatCard
          label="Products"
          value={String(stats?.totalProducts ?? 0)}
          icon={<Package size={18} />}
          color="default"
          delay={50}
        />
        <StatCard
          label="Pending Orders"
          value={String(stats?.pendingOrders ?? 0)}
          icon={<Clock size={18} />}
          color="warning"
          sub={stats?.pendingOrders ? "Need attention" : "All clear!"}
          delay={100}
        />
      </div>

      {/* Recent orders */}
      <Card padding="none" className="overflow-hidden">
        <CardHeader className="px-6 pt-5 pb-4 border-b border-gray-50">
          <div>
            <CardTitle className="text-sm font-semibold text-gray-900">Recent Orders</CardTitle>
            <p className="text-xs text-gray-400 mt-0.5">Latest 10 orders across your store</p>
          </div>
          <Link
            href="/orders"
            className="flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800 transition-colors bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-lg"
          >
            View all <ArrowUpRight size={13} />
          </Link>
        </CardHeader>

        {orders.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <ShoppingCart size={20} className="text-gray-400" />
            </div>
            <p className="text-sm font-medium text-gray-500">No orders yet</p>
            <p className="text-xs text-gray-400 mt-1">Orders from your WhatsApp bot will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50/60">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Product</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Amount</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map((order) => {
                  const name = order.customer_name || order.customer_wa_id || "?";
                  const initial = name[0].toUpperCase();
                  return (
                    <tr key={order._id} className="hover:bg-gray-50/60 transition-colors group">
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0">
                            <span className="text-xs font-semibold text-brand-700">{initial}</span>
                          </div>
                          <span className="font-medium text-gray-900 text-sm">{name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-gray-500 max-w-36 truncate">{order.items?.[0]?.name ?? "—"}</td>
                      <td className="px-4 py-3.5 text-right font-semibold text-gray-900 tabular-nums">
                        {formatCurrency(order.subtotal, order.currency)}
                      </td>
                      <td className="px-4 py-3.5"><OrderStatusBadge status={order.status} /></td>
                      <td className="px-6 py-3.5 text-gray-400 text-xs whitespace-nowrap">{formatDateTime(order.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

const COLOR_MAP: Record<string, { bg: string; icon: string; ring: string }> = {
  brand:   { bg: "bg-brand-100",  icon: "text-brand-700",  ring: "ring-brand-200/60" },
  success: { bg: "bg-green-100",  icon: "text-green-700",  ring: "ring-green-200/60" },
  info:    { bg: "bg-blue-100",   icon: "text-blue-700",   ring: "ring-blue-200/60" },
  warning: { bg: "bg-amber-100",  icon: "text-amber-700",  ring: "ring-amber-200/60" },
  danger:  { bg: "bg-red-100",    icon: "text-red-700",    ring: "ring-red-200/60" },
  default: { bg: "bg-gray-100",   icon: "text-gray-600",   ring: "ring-gray-200/60" },
};

function StatCard({
  label,
  value,
  icon,
  color = "brand",
  sub,
  delay = 0,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  color?: string;
  sub?: string;
  delay?: number;
}) {
  const c = COLOR_MAP[color] ?? COLOR_MAP.brand;
  const isPendingWarning = sub && (sub.includes("pending") || sub.includes("attention"));
  return (
    <div
      className="animate-fade-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      <Card padding="md" className="flex flex-col gap-4 h-full">
        <div className="flex items-start justify-between">
          <div className={cn(
            "w-9 h-9 rounded-xl flex items-center justify-center ring-1",
            c.bg, c.ring
          )}>
            <span className={c.icon}>{icon}</span>
          </div>
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900 tabular-nums tracking-tight leading-none">{value}</p>
          <p className="text-sm text-gray-500 mt-1.5 font-medium">{label}</p>
          {sub && (
            <p className={cn(
              "text-xs mt-1 font-medium",
              isPendingWarning ? "text-amber-600" : "text-gray-400"
            )}>
              {sub}
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
