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
import { BarChart2, TrendingUp } from "lucide-react";
import { Order } from "../../../lib/types";
import { getOrders } from "../../../lib/api/orders";
import { Card, CardHeader, CardTitle } from "../../../components/ui/Card";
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
      // Fetch enough for meaningful analytics — last 100 orders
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

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-sm text-gray-500 mt-0.5">Based on your last 100 orders</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Revenue", value: formatCurrency(totalRevenue) },
          { label: "Total Orders", value: String(orders.length) },
          { label: "Unique Customers", value: String(new Set(orders.map((o) => o.customer_wa_id)).size) },
          { label: "Return Rate", value: `${returnCustomers}%` },
        ].map((kpi) => (
          <Card key={kpi.label} padding="md">
            <p className="text-xs text-gray-500 mb-1">{kpi.label}</p>
            <p className="text-xl font-bold text-gray-900">{kpi.value}</p>
          </Card>
        ))}
      </div>

      {/* Revenue over time */}
      <Card padding="md">
        <CardHeader>
          <CardTitle>Revenue — Last 30 Days</CardTitle>
          <TrendingUp size={18} className="text-brand-600" />
        </CardHeader>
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
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top products */}
        <Card padding="md">
          <CardHeader className="mb-4">
            <CardTitle>Top Products by Revenue</CardTitle>
          </CardHeader>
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
        </Card>

        {/* Peak hours */}
        <Card padding="md">
          <CardHeader className="mb-4">
            <CardTitle>Peak Sales Hours</CardTitle>
          </CardHeader>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={peakHoursData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="hour" tick={{ fontSize: 9 }} tickLine={false} interval={3} />
              <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="orders" fill="#34a85f" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}
