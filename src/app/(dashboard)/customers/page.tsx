"use client";

import { useState, useEffect, useCallback } from "react";
import { Users, Search, Flag, ShoppingBag, Crown, Medal } from "lucide-react";
import { Order } from "../../../lib/types";
import { getOrders } from "../../../lib/api/orders";
import { useNotification } from "../../../contexts/NotificationContext";
import { Input } from "../../../components/ui/Input";
import { Badge } from "../../../components/ui/Badge";
import { Modal, ModalBody } from "../../../components/ui/Modal";
import { EmptyState } from "../../../components/ui/EmptyState";
import { PageSpinner } from "../../../components/ui/Spinner";
import { OrderStatusBadge } from "../../../components/orders/OrderStatusBadge";
import { formatCurrency, formatDate } from "../../../lib/utils";

interface Customer {
  wa_id: string;
  name?: string;
  orderCount: number;
  totalSpent: number;
  currency: string;
  lastOrder: string;
  orders: Order[];
  flagged: boolean;
}

function buildCustomers(orders: Order[]): Customer[] {
  const map: Record<string, Customer> = {};
  for (const o of orders) {
    if (!map[o.customer_wa_id]) {
      map[o.customer_wa_id] = {
        wa_id: o.customer_wa_id,
        name: o.customer_name,
        orderCount: 0,
        totalSpent: 0,
        currency: o.currency,
        lastOrder: o.created_at,
        orders: [],
        flagged: false,
      };
    }
    const c = map[o.customer_wa_id];
    c.orderCount += 1;
    if (o.status === "delivered") c.totalSpent += o.subtotal;
    if (o.created_at > c.lastOrder) c.lastOrder = o.created_at;
    c.orders.push(o);
    if (!c.name && o.customer_name) c.name = o.customer_name;
  }
  return Object.values(map).sort((a, b) => b.totalSpent - a.totalSpent);
}

const AVATAR_COLORS = [
  "bg-brand-100 text-brand-700",
  "bg-violet-100 text-violet-700",
  "bg-blue-100 text-blue-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-emerald-100 text-emerald-700",
];

const VIP_RANK_CONFIGS = [
  {
    badgeCls: "bg-gradient-to-br from-amber-400 to-yellow-500 text-white",
    accentCls: "from-amber-50 to-yellow-50/50",
    borderCls: "border-amber-100",
    tagCls: "text-amber-700 bg-amber-50 border-amber-100",
    icon: <Crown size={11} />,
    label: "Gold",
  },
  {
    badgeCls: "bg-gradient-to-br from-slate-400 to-gray-500 text-white",
    accentCls: "from-slate-50 to-gray-50/50",
    borderCls: "border-gray-100",
    tagCls: "text-gray-600 bg-gray-50 border-gray-100",
    icon: <Medal size={11} />,
    label: "Silver",
  },
  {
    badgeCls: "bg-gradient-to-br from-orange-400 to-amber-600 text-white",
    accentCls: "from-orange-50 to-amber-50/50",
    borderCls: "border-orange-100",
    tagCls: "text-orange-700 bg-orange-50 border-orange-100",
    icon: <Medal size={11} />,
    label: "Bronze",
  },
];

export default function CustomersPage() {
  const { error: toastError } = useNotification();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Customer | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getOrders({ limit: 200 });
      setCustomers(buildCustomers(res.orders ?? []));
    } catch {
      toastError("Failed to load customer data");
    } finally {
      setLoading(false);
    }
  }, [toastError]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function toggleFlag(waId: string) {
    setCustomers((prev) =>
      prev.map((c) => (c.wa_id === waId ? { ...c, flagged: !c.flagged } : c))
    );
    if (selected?.wa_id === waId) {
      setSelected((c) => c ? { ...c, flagged: !c.flagged } : c);
    }
  }

  const filtered = customers.filter(
    (c) =>
      (c.name ?? "").toLowerCase().includes(search.toLowerCase()) ||
      c.wa_id.includes(search)
  );

  const returningCount = customers.filter((c) => c.orderCount > 1).length;
  const top3 = customers.slice(0, 3);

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
              <Users size={17} className="text-white" />
            </div>
            <p className="text-brand-200 text-[11px] font-semibold uppercase tracking-[0.12em]">CRM</p>
          </div>
          <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight">Customers</h1>
          <p className="text-brand-200/70 text-sm mt-1">Manage and understand your customer base.</p>

          {/* Inline stat chips */}
          <div className="mt-5 flex flex-wrap gap-3">
            <div className="bg-white/[0.08] border border-white/[0.12] rounded-xl p-3 backdrop-blur-sm hover:bg-white/[0.13] transition-colors">
              <div className="flex items-center gap-1.5 text-brand-200/80 mb-1.5">
                <Users size={11} />
                <p className="text-[11px] font-medium">Total Customers</p>
              </div>
              <p className="text-xl font-bold text-white tabular-nums leading-none">{customers.length}</p>
            </div>
            <div className="bg-white/[0.08] border border-white/[0.12] rounded-xl p-3 backdrop-blur-sm hover:bg-white/[0.13] transition-colors">
              <div className="flex items-center gap-1.5 text-brand-200/80 mb-1.5">
                <Crown size={11} />
                <p className="text-[11px] font-medium">Returning</p>
              </div>
              <p className="text-xl font-bold text-white tabular-nums leading-none">{returningCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Search Bar ───────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 max-w-sm">
            <Input
              placeholder="Search by name or WhatsApp ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={<Search size={16} />}
            />
          </div>
          <p className="text-xs text-gray-500 flex-shrink-0">
            {search ? (
              <><span className="font-semibold text-gray-900">{filtered.length}</span> result{filtered.length !== 1 ? "s" : ""}</>
            ) : (
              <><span className="font-semibold text-gray-900">{customers.length}</span> customer{customers.length !== 1 ? "s" : ""}</>
            )}
          </p>
        </div>
      </div>

      {loading ? (
        <PageSpinner />
      ) : customers.length === 0 ? (
        <EmptyState
          icon={<Users size={32} />}
          title="No customers yet"
          description="Customers are automatically added when they make purchases."
        />
      ) : (
        <>
          {/* ── VIP Top 3 Cards ────────────────────────────────── */}
          {top3.length >= 3 && !search && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {top3.map((c, i) => {
                const cfg = VIP_RANK_CONFIGS[i];
                const initial = (c.name ?? c.wa_id)[0].toUpperCase();
                const avatarColor = AVATAR_COLORS[i % AVATAR_COLORS.length];
                return (
                  <div
                    key={c.wa_id}
                    className={`bg-white rounded-2xl border ${cfg.borderCls} shadow-sm p-4 cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all duration-200`}
                    onClick={() => setSelected(c)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-sm ${cfg.badgeCls}`}>
                        {i + 1}
                      </div>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border flex items-center gap-1 ${cfg.tagCls}`}>
                        {cfg.icon}
                        {cfg.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold ${avatarColor}`}>
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 text-sm truncate">{c.name || "Unknown"}</p>
                        <p className="text-xs text-gray-400 truncate">{c.wa_id}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                      <div>
                        <p className="text-[11px] text-gray-400 mb-0.5">Total Spent</p>
                        <p className="text-sm font-bold text-brand-700">{formatCurrency(c.totalSpent, c.currency)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] text-gray-400 mb-0.5">Orders</p>
                        <p className="text-sm font-bold text-gray-900">{c.orderCount}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── Customer Table ─────────────────────────────────── */}
          {filtered.length === 0 ? (
            <EmptyState
              icon={<Search size={28} />}
              title="No results found"
              description={`No customers match your search.`}
            />
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50/70">
                      <th className="text-left px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">#</th>
                      <th className="text-left px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Customer</th>
                      <th className="text-right px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Orders</th>
                      <th className="text-right px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Total Spent</th>
                      <th className="text-left px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider hidden md:table-cell">Last Order</th>
                      <th className="text-left px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                      <th className="px-5 py-3 w-12" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filtered.map((c, i) => {
                      const avatarColor = AVATAR_COLORS[i % AVATAR_COLORS.length];
                      const initial = (c.name ?? c.wa_id)[0].toUpperCase();
                      return (
                        <tr
                          key={c.wa_id || i}
                          className="hover:bg-gray-50/80 transition-colors cursor-pointer"
                          onClick={() => setSelected(c)}
                        >
                          <td className="px-5 py-3.5 text-xs font-semibold text-gray-400 tabular-nums">{i + 1}</td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${avatarColor}`}>
                                {initial}
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900">{c.name || "Unknown"}</p>
                                <p className="text-xs text-gray-400">{c.wa_id}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-right font-semibold text-gray-900 tabular-nums">{c.orderCount}</td>
                          <td className="px-5 py-3.5 text-right">
                            <span className="font-bold text-brand-700 tabular-nums">{formatCurrency(c.totalSpent, c.currency)}</span>
                          </td>
                          <td className="px-5 py-3.5 text-gray-400 text-xs hidden md:table-cell">{formatDate(c.lastOrder)}</td>
                          <td className="px-5 py-3.5">
                            {c.flagged ? (
                              <Badge variant="danger" dot>Flagged</Badge>
                            ) : c.orderCount > 1 ? (
                              <Badge variant="success" dot>Returning</Badge>
                            ) : (
                              <Badge variant="default" dot>New</Badge>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <button
                              onClick={(e) => { e.stopPropagation(); toggleFlag(c.wa_id); }}
                              className={`p-1.5 rounded-lg transition-colors ${c.flagged ? "text-red-600 bg-red-50 hover:bg-red-100" : "text-gray-300 hover:text-red-500 hover:bg-red-50"}`}
                              title={c.flagged ? "Remove flag" : "Flag as suspicious"}
                            >
                              <Flag size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── Customer Detail Modal ─────────────────────────────── */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Customer Details" size="md">
        {selected && (
          <ModalBody className="space-y-5">
            {/* Header */}
            <div className="flex items-center gap-4">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 text-lg font-bold ${AVATAR_COLORS[0]}`}>
                {(selected.name ?? selected.wa_id)[0].toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-lg font-bold text-gray-900">{selected.name || "Unknown"}</p>
                <p className="text-sm text-gray-400">{selected.wa_id}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {selected.flagged && <Badge variant="danger" dot>Flagged</Badge>}
                  {selected.orderCount > 1 && <Badge variant="success" dot>Returning customer</Badge>}
                  {!selected.flagged && selected.orderCount <= 1 && <Badge variant="default" dot>New customer</Badge>}
                </div>
              </div>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-gradient-to-br from-brand-50 to-brand-100/40 rounded-xl p-3 text-center border border-brand-100/60">
                <p className="text-xl font-bold text-brand-800 tabular-nums">{selected.orderCount}</p>
                <p className="text-[11px] font-medium text-brand-600/70 mt-0.5">Orders</p>
              </div>
              <div className="bg-gradient-to-br from-violet-50 to-violet-100/40 rounded-xl p-3 text-center border border-violet-100/60">
                <p className="text-sm font-bold text-violet-800 tabular-nums mt-1 leading-tight">{formatCurrency(selected.totalSpent, selected.currency)}</p>
                <p className="text-[11px] font-medium text-violet-600/70 mt-0.5">Spent</p>
              </div>
              <div className="bg-gradient-to-br from-blue-50 to-blue-100/40 rounded-xl p-3 text-center border border-blue-100/60">
                <p className="text-sm font-bold text-blue-800 mt-1 leading-tight">{formatDate(selected.lastOrder)}</p>
                <p className="text-[11px] font-medium text-blue-600/70 mt-0.5">Last order</p>
              </div>
            </div>

            {/* Order history */}
            <div>
              <p className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <ShoppingBag size={14} className="text-gray-400" />
                Order History
              </p>
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {selected.orders.map((o) => (
                  <div key={o._id} className="flex items-center gap-3 py-2.5 px-3 bg-gray-50 hover:bg-gray-100/70 rounded-xl text-sm transition-colors">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{o.items?.[0]?.name ?? "—"}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{formatDate(o.created_at)}</p>
                    </div>
                    <OrderStatusBadge status={o.status} />
                    <span className="font-semibold text-gray-900 tabular-nums text-xs flex-shrink-0">{formatCurrency(o.subtotal, o.currency)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Flag button */}
            <div className="pt-1">
              <button
                onClick={() => toggleFlag(selected.wa_id)}
                className={`flex items-center gap-2 text-sm font-medium px-4 py-2.5 rounded-xl transition-colors ${
                  selected.flagged
                    ? "text-gray-600 bg-gray-100 hover:bg-gray-200 border border-gray-200"
                    : "text-red-600 bg-red-50 hover:bg-red-100 border border-red-100"
                }`}
              >
                <Flag size={14} />
                {selected.flagged ? "Remove flag" : "Flag as suspicious"}
              </button>
            </div>
          </ModalBody>
        )}
      </Modal>
    </div>
  );
}
