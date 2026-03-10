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
  MessageSquare,
  CheckCircle2,
  Truck,
  XCircle,
  Zap,
  ChevronRight,
  Activity,
  CreditCard,
} from "lucide-react";
import Link from "next/link";
import { Order } from "../../../lib/types";
import { getOrders } from "../../../lib/api/orders";
import { getProducts } from "../../../lib/api/products";
import { useAuth } from "../../../contexts/AuthContext";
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
  deliveredOrders: number;
  inTransitOrders: number;
  cancelledOrders: number;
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
      const inTransit = allOrders.filter((o) => o.status === "in_transit");
      const cancelled = allOrders.filter((o) => o.status === "cancelled");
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

      setOrders(allOrders.slice(0, 8));
      setStats({
        totalOrders: ordersRes.total ?? allOrders.length,
        totalRevenue,
        totalProducts: allProducts.length,
        activeCustomers: customers,
        pendingOrders: pending,
        revenueToday,
        revenueWeek,
        deliveredOrders: delivered.length,
        inTransitOrders: inTransit.length,
        cancelledOrders: cancelled.length,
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

  const displayName = user?.display_name ?? user?.business_name ?? "there";
  const userInitial = displayName[0].toUpperCase();

  const pipelineTotal = (stats?.deliveredOrders ?? 0) + (stats?.inTransitOrders ?? 0) + (stats?.pendingOrders ?? 0) + (stats?.cancelledOrders ?? 0) || 1;

  const pipeline = [
    { label: "Delivered", count: stats?.deliveredOrders ?? 0, color: "bg-emerald-500", light: "bg-emerald-50 text-emerald-700", icon: <CheckCircle2 size={13} /> },
    { label: "In Transit", count: stats?.inTransitOrders ?? 0, color: "bg-blue-500", light: "bg-blue-50 text-blue-700", icon: <Truck size={13} /> },
    { label: "Pending", count: stats?.pendingOrders ?? 0, color: "bg-amber-400", light: "bg-amber-50 text-amber-700", icon: <Clock size={13} /> },
    { label: "Cancelled", count: stats?.cancelledOrders ?? 0, color: "bg-red-400", light: "bg-red-50 text-red-700", icon: <XCircle size={13} /> },
  ];

  const quickActions = [
    { label: "All Orders", icon: <ShoppingCart size={15} />, href: "/orders", color: "text-brand-700 bg-brand-50" },
    { label: "Products", icon: <Package size={15} />, href: "/products", color: "text-blue-700 bg-blue-50" },
    { label: "WhatsApp", icon: <MessageSquare size={15} />, href: "/whatsapp", color: "text-emerald-700 bg-emerald-50" },
    { label: "Analytics", icon: <BarChart3 size={15} />, href: "/analytics", color: "text-purple-700 bg-purple-50" },
    { label: "Transactions", icon: <CreditCard size={15} />, href: "/transactions", color: "text-amber-700 bg-amber-50" },
    { label: "Customers", icon: <Users size={15} />, href: "/customers", color: "text-rose-700 bg-rose-50" },
  ];

  return (
    <div className="max-w-[1400px] mx-auto space-y-5 animate-fade-up">

      {/* ── Hero Banner ──────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 p-6 lg:p-8 text-white">
        {/* Dot grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.9) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />
        {/* Glow blobs */}
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-brand-500/20 blur-3xl pointer-events-none" />
        <div className="absolute right-24 bottom-0 w-36 h-36 rounded-full bg-white/5 blur-2xl pointer-events-none" />

        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-brand-200 text-[11px] font-semibold uppercase tracking-[0.12em] mb-1">{today}</p>
            <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight">
              {greeting()}, {displayName} 👋
            </h1>
            <p className="text-brand-200/70 text-sm mt-1">Here&apos;s what&apos;s happening with your business.</p>
          </div>
          <div className="flex-shrink-0 w-11 h-11 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-sm font-bold text-white backdrop-blur-sm shadow-inner">
            {userInitial}
          </div>
        </div>

        {/* Inline revenue trio */}
        <div className="relative mt-6 grid grid-cols-3 gap-3">
          {[
            { label: "Today's Revenue", value: formatCurrency(stats?.revenueToday ?? 0), icon: <Zap size={13} /> },
            { label: "This Week", value: formatCurrency(stats?.revenueWeek ?? 0), icon: <TrendingUp size={13} /> },
            { label: "All Time", value: formatCurrency(stats?.totalRevenue ?? 0), icon: <Wallet size={13} /> },
          ].map((item) => (
            <div
              key={item.label}
              className="glass bg-white/[0.08] border border-white/[0.12] rounded-xl p-3 lg:p-4 backdrop-blur-sm hover:bg-white/[0.13] transition-colors"
            >
              <div className="flex items-center gap-1.5 text-brand-200/80 mb-1.5">
                {item.icon}
                <p className="text-[11px] font-medium">{item.label}</p>
              </div>
              <p className="text-base lg:text-xl font-bold text-white tabular-nums leading-none">{item.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── KPI Strip ────────────────────────────────────────── */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard label="Total Orders" value={String(stats?.totalOrders ?? 0)} icon={<ShoppingCart size={17} />} gradient="from-brand-100 to-brand-200/60" iconColor="text-brand-700" accent="bg-brand-500" delay={0} sub={`${stats?.pendingOrders ?? 0} pending`} />
        <KPICard label="Active Customers" value={String(stats?.activeCustomers ?? 0)} icon={<Users size={17} />} gradient="from-violet-100 to-violet-200/60" iconColor="text-violet-700" accent="bg-violet-500" delay={40} />
        <KPICard label="Products Listed" value={String(stats?.totalProducts ?? 0)} icon={<Package size={17} />} gradient="from-blue-100 to-blue-200/60" iconColor="text-blue-700" accent="bg-blue-500" delay={80} />
        <KPICard label="Needs Attention" value={String(stats?.pendingOrders ?? 0)} icon={<Clock size={17} />} gradient="from-amber-100 to-amber-200/60" iconColor="text-amber-700" accent="bg-amber-400" delay={120} sub={stats?.pendingOrders ? "Orders pending" : "All clear!"} warning={!!stats?.pendingOrders} />
      </div>

      {/* ── 3-Column Main Grid ───────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Recent Orders — spans 2 cols */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm shadow-gray-100/80 overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-gray-50">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-brand-50 flex items-center justify-center">
                <Activity size={15} className="text-brand-700" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-gray-900">Recent Orders</h2>
                <p className="text-[11px] text-gray-400 mt-px">Latest activity across your store</p>
              </div>
              {/* Live indicator */}
              <span className="ml-1 flex items-center gap-1 text-[11px] font-medium text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-full px-2 py-0.5">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                </span>
                Live
              </span>
            </div>
            <Link
              href="/orders"
              className="flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800 bg-brand-50 hover:bg-brand-100 border border-brand-100 px-3 py-1.5 rounded-lg transition-colors"
            >
              View all <ArrowUpRight size={12} />
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <ShoppingCart size={20} className="text-gray-400" />
              </div>
              <p className="text-sm font-semibold text-gray-500">No orders yet</p>
              <p className="text-xs text-gray-400 mt-1">Orders from your WhatsApp bot will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50/70">
                    <th className="text-left px-5 py-2.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Customer</th>
                    <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider hidden sm:table-cell">Item</th>
                    <th className="text-right px-4 py-2.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Amount</th>
                    <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="text-left px-5 py-2.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider hidden md:table-cell">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {orders.map((order, idx) => {
                    const name = order.customer_name || order.customer_wa_id || "?";
                    const initial = name[0].toUpperCase();
                    const avatarColors = [
                      "bg-brand-100 text-brand-700",
                      "bg-violet-100 text-violet-700",
                      "bg-blue-100 text-blue-700",
                      "bg-amber-100 text-amber-700",
                      "bg-rose-100 text-rose-700",
                      "bg-emerald-100 text-emerald-700",
                    ];
                    const avatarColor = avatarColors[idx % avatarColors.length];
                    return (
                      <tr key={order._id} className="hover:bg-gray-50/80 transition-colors group">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className={cn("w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold", avatarColor)}>
                              {initial}
                            </div>
                            <span className="font-medium text-gray-900 text-sm truncate max-w-28">{name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-400 text-xs truncate max-w-32 hidden sm:table-cell">{order.items?.[0]?.name ?? "—"}</td>
                        <td className="px-4 py-3 text-right font-bold text-gray-900 tabular-nums text-sm">
                          {formatCurrency(order.subtotal, order.currency)}
                        </td>
                        <td className="px-4 py-3"><OrderStatusBadge status={order.status} /></td>
                        <td className="px-5 py-3 text-gray-400 text-xs whitespace-nowrap hidden md:table-cell">{formatDateTime(order.created_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Panel — 1 col */}
        <div className="flex flex-col gap-5">

          {/* Order Pipeline */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm shadow-gray-100/80 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-gray-900">Order Pipeline</h2>
                <p className="text-[11px] text-gray-400 mt-px">Status breakdown</p>
              </div>
              <span className="text-[11px] font-semibold text-gray-400 bg-gray-50 border border-gray-100 rounded-lg px-2 py-1 tabular-nums">
                {stats?.totalOrders ?? 0} total
              </span>
            </div>

            {/* Segmented bar */}
            <div className="flex h-2 rounded-full overflow-hidden gap-0.5 mb-5">
              {pipeline.map((item) => (
                <div
                  key={item.label}
                  className={cn("h-full transition-all duration-700 first:rounded-l-full last:rounded-r-full", item.color)}
                  style={{ width: `${(item.count / pipelineTotal) * 100}%`, minWidth: item.count > 0 ? 4 : 0 }}
                />
              ))}
            </div>

            <div className="space-y-3">
              {pipeline.map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className={cn("flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full", item.light)}>
                        {item.icon}
                        {item.label}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-gray-700 tabular-nums">{item.count}</span>
                  </div>
                  <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={cn("h-full rounded-full transition-all duration-700", item.color)}
                      style={{ width: `${(item.count / pipelineTotal) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm shadow-gray-100/80 p-5">
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-gray-900">Quick Actions</h2>
              <p className="text-[11px] text-gray-400 mt-px">Jump to key areas</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {quickActions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="group flex items-center gap-2.5 p-3 rounded-xl border border-gray-100 hover:border-gray-200 hover:shadow-sm bg-gray-50/50 hover:bg-white transition-all duration-150"
                >
                  <span className={cn("w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110", action.color)}>
                    {action.icon}
                  </span>
                  <span className="text-xs font-semibold text-gray-700 truncate">{action.label}</span>
                </Link>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* ── Bottom 3-col Row ─────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">

        {/* Revenue spotlight */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm shadow-gray-100/80 p-5">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-100 to-brand-200/60 flex items-center justify-center">
              <TrendingUp size={15} className="text-brand-700" />
            </div>
            <div>
              <h3 className="text-xs font-semibold text-gray-900">Revenue Summary</h3>
              <p className="text-[11px] text-gray-400">Delivered orders only</p>
            </div>
          </div>
          <div className="space-y-3">
            {[
              { label: "Today", value: stats?.revenueToday ?? 0, max: stats?.totalRevenue || 1 },
              { label: "This Week", value: stats?.revenueWeek ?? 0, max: stats?.totalRevenue || 1 },
              { label: "All Time", value: stats?.totalRevenue ?? 0, max: stats?.totalRevenue || 1 },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-gray-500 font-medium">{row.label}</span>
                  <span className="font-bold text-gray-900 tabular-nums">{formatCurrency(row.value)}</span>
                </div>
                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-brand-500 to-brand-400 rounded-full transition-all duration-700"
                    style={{ width: `${Math.min((row.value / row.max) * 100, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Products card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm shadow-gray-100/80 p-5">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-100 to-blue-200/60 flex items-center justify-center">
              <Package size={15} className="text-blue-700" />
            </div>
            <div>
              <h3 className="text-xs font-semibold text-gray-900">Product Catalog</h3>
              <p className="text-[11px] text-gray-400">Items in your store</p>
            </div>
          </div>
          <p className="text-3xl font-bold text-gray-900 tabular-nums mb-1">{stats?.totalProducts ?? 0}</p>
          <p className="text-xs text-gray-400 mb-4">active listings</p>
          <Link
            href="/products"
            className="flex items-center justify-between w-full text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-100 rounded-xl px-3 py-2.5 transition-colors group"
          >
            Manage Products
            <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Pending focus */}
        <div className={cn(
          "rounded-2xl border shadow-sm p-5 transition-colors",
          stats?.pendingOrders
            ? "bg-gradient-to-br from-amber-50 to-orange-50/50 border-amber-100 shadow-amber-100/60"
            : "bg-gradient-to-br from-emerald-50 to-green-50/50 border-emerald-100 shadow-emerald-100/60"
        )}>
          <div className="flex items-center gap-2.5 mb-4">
            <div className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center",
              stats?.pendingOrders ? "bg-amber-100" : "bg-emerald-100"
            )}>
              {stats?.pendingOrders
                ? <Clock size={15} className="text-amber-700" />
                : <CheckCircle2 size={15} className="text-emerald-700" />
              }
            </div>
            <div>
              <h3 className="text-xs font-semibold text-gray-900">
                {stats?.pendingOrders ? "Needs Attention" : "All Caught Up"}
              </h3>
              <p className="text-[11px] text-gray-500">
                {stats?.pendingOrders ? "Pending fulfillment" : "No pending orders"}
              </p>
            </div>
          </div>
          <p className={cn(
            "text-3xl font-bold tabular-nums mb-1",
            stats?.pendingOrders ? "text-amber-700" : "text-emerald-700"
          )}>
            {stats?.pendingOrders ?? 0}
          </p>
          <p className="text-xs text-gray-400 mb-4">
            {stats?.pendingOrders ? "orders awaiting action" : "orders require action"}
          </p>
          <Link
            href="/orders"
            className={cn(
              "flex items-center justify-between w-full text-xs font-semibold rounded-xl px-3 py-2.5 border transition-colors group",
              stats?.pendingOrders
                ? "text-amber-700 bg-amber-100/60 hover:bg-amber-100 border-amber-200/60"
                : "text-emerald-700 bg-emerald-100/60 hover:bg-emerald-100 border-emerald-200/60"
            )}
          >
            {stats?.pendingOrders ? "Review Orders" : "View All Orders"}
            <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

      </div>
    </div>
  );
}

/* ── KPI Card ───────────────────────────────────────────────── */
function KPICard({
  label,
  value,
  icon,
  gradient,
  iconColor,
  accent,
  sub,
  delay = 0,
  warning = false,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  gradient: string;
  iconColor: string;
  accent: string;
  sub?: string;
  delay?: number;
  warning?: boolean;
}) {
  return (
    <div className="animate-fade-up" style={{ animationDelay: `${delay}ms` }}>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm shadow-gray-100/80 p-5 flex flex-col gap-4 h-full group hover:shadow-md hover:shadow-gray-200/60 hover:-translate-y-0.5 transition-all duration-200">
        <div className="flex items-start justify-between">
          <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br", gradient)}>
            <span className={iconColor}>{icon}</span>
          </div>
        </div>
        <div className="flex-1">
          <p className="text-2xl font-bold text-gray-900 tabular-nums tracking-tight leading-none">{value}</p>
          <p className="text-xs font-medium text-gray-500 mt-1.5">{label}</p>
          {sub && (
            <p className={cn("text-[11px] mt-1 font-medium", warning ? "text-amber-600" : "text-gray-400")}>
              {sub}
            </p>
          )}
        </div>
        {/* Accent bar */}
        <div className="h-0.5 bg-gray-100 rounded-full overflow-hidden">
          <div className={cn("h-full w-3/5 rounded-full opacity-70 group-hover:w-4/5 transition-all duration-500", accent)} />
        </div>
      </div>
    </div>
  );
}
