"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ShoppingCart,
  Package,
  TrendingUp,
  Users,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import Link from "next/link";
import { Order } from "../../../lib/types";
import { getOrders } from "../../../lib/api/orders";
import { getProducts } from "../../../lib/api/products";
import { useAuth } from "../../../contexts/AuthContext";
import { Card, CardHeader, CardTitle } from "../../../components/ui/Card";
import { Badge } from "../../../components/ui/Badge";
import { OrderStatusBadge } from "../../../components/orders/OrderStatusBadge";
import { PageSpinner } from "../../../components/ui/Spinner";
import { formatCurrency, formatDateTime } from "../../../lib/utils";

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

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {greeting()}, {user?.display_name ?? user?.business_name ?? "there"} 👋
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">Here&apos;s what&apos;s happening with your business today.</p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Today's Revenue"
          value={formatCurrency(stats?.revenueToday ?? 0)}
          icon={<TrendingUp size={20} />}
          color="brand"
        />
        <StatCard
          label="This Week"
          value={formatCurrency(stats?.revenueWeek ?? 0)}
          icon={<ArrowUpRight size={20} />}
          color="success"
        />
        <StatCard
          label="Total Orders"
          value={String(stats?.totalOrders ?? 0)}
          icon={<ShoppingCart size={20} />}
          color="info"
          sub={`${stats?.pendingOrders ?? 0} pending`}
        />
        <StatCard
          label="Customers"
          value={String(stats?.activeCustomers ?? 0)}
          icon={<Users size={20} />}
          color="warning"
        />
      </div>

      {/* Second row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Total Revenue" value={formatCurrency(stats?.totalRevenue ?? 0)} icon={<TrendingUp size={20} />} color="brand" />
        <StatCard label="Products" value={String(stats?.totalProducts ?? 0)} icon={<Package size={20} />} color="default" />
        <StatCard label="Pending Orders" value={String(stats?.pendingOrders ?? 0)} icon={<Clock size={20} />} color="warning"
          sub={stats?.pendingOrders ? "Need your attention" : "All clear!"}
        />
      </div>

      {/* Recent orders */}
      <Card padding="none">
        <CardHeader className="px-5 pt-5 pb-0">
          <CardTitle>Recent Orders</CardTitle>
          <Link href="/orders" className="text-sm text-brand-700 font-medium hover:underline flex items-center gap-1">
            View all <ArrowUpRight size={14} />
          </Link>
        </CardHeader>

        {orders.length === 0 ? (
          <div className="px-5 py-12 text-center text-gray-400 text-sm">No orders yet</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 mt-4">
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Customer</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Product</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">Amount</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Status</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-3 font-medium text-gray-900">{order.customer_name || order.customer_wa_id}</td>
                    <td className="px-5 py-3 text-gray-600 max-w-32 truncate">{order.items?.[0]?.name ?? "—"}</td>
                    <td className="px-5 py-3 text-right font-semibold">{formatCurrency(order.subtotal, order.currency)}</td>
                    <td className="px-5 py-3"><OrderStatusBadge status={order.status} /></td>
                    <td className="px-5 py-3 text-gray-400 text-xs">{formatDateTime(order.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

const COLOR_MAP: Record<string, { bg: string; icon: string }> = {
  brand: { bg: "bg-brand-100", icon: "text-brand-700" },
  success: { bg: "bg-green-100", icon: "text-green-700" },
  info: { bg: "bg-blue-100", icon: "text-blue-700" },
  warning: { bg: "bg-amber-100", icon: "text-amber-700" },
  danger: { bg: "bg-red-100", icon: "text-red-700" },
  default: { bg: "bg-gray-100", icon: "text-gray-600" },
};

function StatCard({
  label,
  value,
  icon,
  color = "brand",
  sub,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  color?: string;
  sub?: string;
}) {
  const c = COLOR_MAP[color] ?? COLOR_MAP.brand;
  return (
    <Card padding="md" className="flex flex-col gap-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.bg}`}>
        <span className={c.icon}>{icon}</span>
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-sm text-gray-500 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </Card>
  );
}
