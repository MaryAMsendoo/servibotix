"use client";

import { useState, useEffect, useCallback } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { BarChart2, TrendingUp, Package, Clock, Users, DollarSign } from "lucide-react";
import { Order } from "../../../lib/types";
import { getOrders } from "../../../lib/api/orders";
import { PageSpinner } from "../../../components/ui/Spinner";
import { EmptyState } from "../../../components/ui/EmptyState";
import { formatCurrency, groupByDate, groupByHour } from "../../../lib/utils";

interface DayRevenue {
  date: string;
  revenue: number;
  orders: number;
}

interface HourData {
  hour: string;
  orders: number;
}

interface ProductStat {
  name: string;
  revenue: number;
  count: number;
}

function buildRevenueByDay(orders: Order[]): DayRevenue[] {
  const byDate = groupByDate(orders.filter((o) => o.status === "delivered"));
  const last30: DayRevenue[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const dayOrders = byDate[key] ?? [];
    last30.push({
      date: d.toLocaleDateString("en-NG", { month: "short", day: "numeric" }),
      revenue: dayOrders.reduce((s, o) => s + o.subtotal, 0),
      orders: dayOrders.length,
    });
  }
  return last30;
}

function buildPeakHours(orders: Order[]): HourData[] {
  const byHour = groupByHour(orders);
  return Array.from({ length: 24 }, (_, h) => ({
    hour: `${h.toString().padStart(2, "0")}:00`,
    orders: (byHour[h] ?? []).length,
  }));
}

function buildTopProducts(orders: Order[]): ProductStat[] {
  const delivered = orders.filter((o) => o.status === "delivered");
  const map: Record<string, { revenue: number; count: number }> = {};
  for (const o of delivered) {
    const name = o.items?.[0]?.name ?? "Unknown";
    if (!map[name]) map[name] = { revenue: 0, count: 0 };
    map[name].revenue += o.subtotal;
    map[name].count += 1;
  }
  return Object.entries(map)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);
}

export default function AnalyticsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getOrders({ limit: 100 });
      setOrders(res.orders ?? []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  if (loading) return <PageSpinner />;

  const revenueData = buildRevenueByDay(orders);
  const peakHoursData = buildPeakHours(orders);
  const topProducts = buildTopProducts(orders);

  const totalRevenue = orders
    .filter((o) => o.status === "delivered")
    .reduce((s, o) => s + o.subtotal, 0);

  const returnCustomers = (() => {
    const counts: Record<string, number> = {};
    for (const o of orders) counts[o.customer_wa_id] = (counts[o.customer_wa_id] ?? 0) + 1;
    const returners = Object.values(counts).filter((c) => c > 1).length;
    const total = Object.keys(counts).length;
    return total > 0 ? Math.round((returners / total) * 100) : 0;
  })();

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={<BarChart2 size={32} />}
        title="No data yet"
        description="Analytics will appear once you have orders on the platform."
      />
    );
  }

  const uniqueCustomers = new Set(orders.map((o) => o.customer_wa_id)).size;

  const kpis = [
    {
      label: "Total Revenue",
      value: formatCurrency(totalRevenue),
      icon: <DollarSign size={17} />,
      gradient: "from-brand-100 to-brand-200/60",
      iconColor: "text-brand-700",
      accent: "bg-brand-500",
      delay: 0,
    },
    {
      label: "Total Orders",
      value: String(orders.length),
      icon: <BarChart2 size={17} />,
      gradient: "from-violet-100 to-violet-200/60",
      iconColor: "text-violet-700",
      accent: "bg-violet-500",
      delay: 40,
    },
    {
      label: "Unique Customers",
      value: String(uniqueCustomers),
      icon: <Users size={17} />,
      gradient: "from-blue-100 to-blue-200/60",
      iconColor: "text-blue-700",
      accent: "bg-blue-500",
      delay: 80,
    },
    {
      label: "Return Rate",
      value: `${returnCustomers}%`,
      icon: <TrendingUp size={17} />,
      gradient: "from-amber-100 to-amber-200/60",
      iconColor: "text-amber-700",
      accent: "bg-amber-400",
      delay: 120,
    },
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

        <div className="relative">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center backdrop-blur-sm">
              <BarChart2 size={17} className="text-white" />
            </div>
            <p className="text-brand-200 text-[11px] font-semibold uppercase tracking-[0.12em]">Insights</p>
          </div>
          <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight">Analytics</h1>
          <p className="text-brand-200/70 text-sm mt-1">Based on your last 100 orders</p>

          {/* Inline stat chips */}
          <div className="mt-5 flex flex-wrap gap-3">
            <div className="bg-white/[0.08] border border-white/[0.12] rounded-xl p-3 backdrop-blur-sm hover:bg-white/[0.13] transition-colors">
              <div className="flex items-center gap-1.5 text-brand-200/80 mb-1.5">
                <DollarSign size={11} />
                <p className="text-[11px] font-medium">Total Revenue</p>
              </div>
              <p className="text-base lg:text-xl font-bold text-white tabular-nums leading-none">{formatCurrency(totalRevenue)}</p>
            </div>
            <div className="bg-white/[0.08] border border-white/[0.12] rounded-xl p-3 backdrop-blur-sm hover:bg-white/[0.13] transition-colors">
              <div className="flex items-center gap-1.5 text-brand-200/80 mb-1.5">
                <TrendingUp size={11} />
                <p className="text-[11px] font-medium">Return Rate</p>
              </div>
              <p className="text-base lg:text-xl font-bold text-white tabular-nums leading-none">{returnCustomers}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── KPI Cards ────────────────────────────────────────── */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="animate-fade-up" style={{ animationDelay: `${kpi.delay}ms` }}>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col gap-4 h-full group hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
              <div className="flex items-start justify-between">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br ${kpi.gradient}`}>
                  <span className={kpi.iconColor}>{kpi.icon}</span>
                </div>
              </div>
              <div className="flex-1">
                <p className="text-2xl font-bold text-gray-900 tabular-nums tracking-tight leading-none">{kpi.value}</p>
                <p className="text-xs font-medium text-gray-500 mt-1.5">{kpi.label}</p>
              </div>
              {/* Accent bar */}
              <div className="h-0.5 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full w-3/5 rounded-full opacity-70 group-hover:w-4/5 transition-all duration-500 ${kpi.accent}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Revenue Chart ─────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br from-brand-100 to-brand-200/60">
            <TrendingUp size={17} className="text-brand-700" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Revenue — Last 30 Days</h2>
            <p className="text-[11px] text-gray-400 mt-px">Delivered orders only</p>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={revenueData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1a5c3a" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#1a5c3a" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} interval={4} />
            <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`} />
            <Tooltip
              formatter={(v) => [formatCurrency(typeof v === "number" ? v : 0), "Revenue"]}
              contentStyle={{ fontSize: 12, borderRadius: 8 }}
            />
            <Area type="monotone" dataKey="revenue" stroke="#1a5c3a" strokeWidth={2} fill="url(#revGrad)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* ── Charts Grid ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Top products */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br from-violet-100 to-purple-200/60">
              <Package size={17} className="text-violet-700" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Top Products by Revenue</h2>
              <p className="text-[11px] text-gray-400 mt-px">Delivered orders only</p>
            </div>
          </div>
          {topProducts.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No delivered orders yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={topProducts} layout="vertical" margin={{ left: 0, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10 }} tickLine={false} tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={90} tickLine={false} />
                <Tooltip formatter={(v) => [formatCurrency(typeof v === "number" ? v : 0), "Revenue"]} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="revenue" fill="#1a5c3a" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Peak hours */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br from-blue-100 to-sky-200/60">
              <Clock size={17} className="text-blue-700" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Peak Sales Hours</h2>
              <p className="text-[11px] text-gray-400 mt-px">Order volume by hour of day</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={peakHoursData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="hour" tick={{ fontSize: 9 }} tickLine={false} interval={3} />
              <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="orders" fill="#34a85f" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

      </div>
    </div>
  );
}
