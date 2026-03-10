"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ShoppingCart,
  ChevronDown,
  RefreshCw,
  Truck,
  CheckCircle2,
  RotateCcw,
  XCircle,
  Package,
  Clock,
} from "lucide-react";
import { Order, OrderStatus } from "../../../lib/types";
import {
  getOrders,
  dispatchOrder,
  deliverOrder,
  refundOrder,
  cancelOrder,
} from "../../../lib/api/orders";
import { useNotification } from "../../../contexts/NotificationContext";
import { Button } from "../../../components/ui/Button";
import { Textarea } from "../../../components/ui/Textarea";
import { Modal, ModalBody, ModalFooter } from "../../../components/ui/Modal";
import { PageSpinner } from "../../../components/ui/Spinner";
import { Pagination } from "../../../components/ui/Pagination";
import { OrderStatusBadge } from "../../../components/orders/OrderStatusBadge";
import { formatCurrency, formatDateTime } from "../../../lib/utils";

const STATUS_TABS: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending_payment", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "in_transit", label: "In Transit" },
  { value: "delivered", label: "Delivered" },
  { value: "refunded", label: "Refunded" },
  { value: "cancelled", label: "Cancelled" },
];

const LIMIT = 20;

const AVATAR_COLORS = [
  "bg-brand-100 text-brand-700",
  "bg-violet-100 text-violet-700",
  "bg-blue-100 text-blue-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-emerald-100 text-emerald-700",
];

export default function OrdersPage() {
  const { success, error: toastError } = useNotification();

  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");

  // Action modals
  const [actionOrder, setActionOrder] = useState<Order | null>(null);
  const [actionType, setActionType] = useState<"cancel" | "refund" | null>(null);
  const [actionNote, setActionNote] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getOrders({
        status: statusFilter === "all" ? undefined : statusFilter,
        page,
        limit: LIMIT,
      });
      setOrders(res.orders ?? []);
      setTotal(res.total ?? 0);
    } catch {
      toastError("Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page, toastError]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  function handleTabChange(status: OrderStatus | "all") {
    setStatusFilter(status);
    setPage(1);
  }

  async function handleAction(order: Order, type: "dispatch" | "deliver") {
    setActionLoading(true);
    try {
      let updated: Order;
      if (type === "dispatch") {
        updated = await dispatchOrder(order._id);
      } else {
        updated = await deliverOrder(order._id);
      }
      setOrders((prev) => prev.map((o) => (o._id === order._id ? updated : o)));
      success(type === "dispatch" ? "Order marked as in transit" : "Order marked as delivered");
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleModalAction() {
    if (!actionOrder || !actionType) return;
    if (actionType === "cancel" && !actionNote.trim()) {
      toastError("Please enter a reason for cancellation");
      return;
    }
    setActionLoading(true);
    try {
      let updated: Order;
      if (actionType === "cancel") {
        updated = await cancelOrder(actionOrder._id, actionNote);
      } else {
        updated = await refundOrder(actionOrder._id, actionNote || undefined);
      }
      setOrders((prev) => prev.map((o) => (o._id === actionOrder._id ? updated : o)));
      success(actionType === "cancel" ? "Order cancelled" : "Refund issued");
      setActionOrder(null);
      setActionType(null);
      setActionNote("");
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setActionLoading(false);
    }
  }

  const totalPages = Math.ceil(total / LIMIT);

  // Derive hero stats from currently loaded orders slice
  const pendingCount = orders.filter((o) =>
    ["pending_payment", "paid", "in_transit"].includes(o.status)
  ).length;
  const deliveredCount = orders.filter((o) => o.status === "delivered").length;

  return (
    <div className="max-w-[1400px] mx-auto space-y-5 animate-fade-up">

      {/* ── Hero Banner ─────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 p-6 lg:p-8 text-white">
        {/* Dot grid */}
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

        <div className="relative flex items-start justify-between gap-4 flex-wrap">
          {/* Left: icon + title + subtitle */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center backdrop-blur-sm flex-shrink-0">
              <ShoppingCart size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight">Orders</h1>
              <p className="text-brand-200/70 text-sm mt-0.5">Manage and track customer orders</p>
            </div>
          </div>
          {/* Right: total count badge + refresh */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-3.5 py-2 backdrop-blur-sm">
              <span className="text-brand-200 text-[11px] font-semibold uppercase tracking-wider">Total</span>
              <span className="text-white text-lg font-bold tabular-nums">{total}</span>
            </div>
            <button
              onClick={fetchOrders}
              className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center hover:bg-white/20 transition-colors backdrop-blur-sm"
              title="Refresh"
            >
              <RefreshCw size={14} className="text-white" />
            </button>
          </div>
        </div>

        {/* Inline stat chips */}
        <div className="relative mt-5 grid grid-cols-3 gap-3">
          {[
            { label: "Total Orders", value: total, icon: <ShoppingCart size={13} /> },
            { label: "Pending", value: pendingCount, icon: <Clock size={13} /> },
            { label: "Delivered", value: deliveredCount, icon: <CheckCircle2 size={13} /> },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-white/[0.08] border border-white/[0.12] rounded-xl p-3 lg:p-4 backdrop-blur-sm hover:bg-white/[0.13] transition-colors"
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

      {/* ── Status Filter Tabs ───────────────────────────────────── */}
      <div className="flex gap-1.5 p-1 bg-gray-100 rounded-2xl overflow-x-auto mb-5">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => handleTabChange(tab.value)}
            className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
              statusFilter === tab.value
                ? "bg-white shadow-sm text-brand-800 font-semibold"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Content ─────────────────────────────────────────────── */}
      {loading ? (
        <PageSpinner />
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-100 to-brand-200/60 flex items-center justify-center mb-4 shadow-sm">
            <Package size={28} className="text-brand-600" />
          </div>
          <p className="text-base font-semibold text-gray-700 mb-1">No orders found</p>
          <p className="text-sm text-gray-400 text-center max-w-xs">
            Orders will appear here when customers complete purchases.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50/70">
                  <th className="text-left px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-4 rounded bg-brand-50 flex items-center justify-center">
                        <ShoppingCart size={9} className="text-brand-600" />
                      </div>
                      Customer
                    </div>
                  </th>
                  <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-4 rounded bg-blue-50 flex items-center justify-center">
                        <Package size={9} className="text-blue-600" />
                      </div>
                      Product
                    </div>
                  </th>
                  <th className="text-right px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Amount</th>
                  <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Date</th>
                  <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map((order, idx) => (
                  <OrderRow
                    key={order._id}
                    order={order}
                    idx={idx}
                    onDispatch={() => handleAction(order, "dispatch")}
                    onDeliver={() => handleAction(order, "deliver")}
                    onRefund={() => { setActionOrder(order); setActionType("refund"); setActionNote(""); }}
                    onCancel={() => { setActionOrder(order); setActionType("cancel"); setActionNote(""); }}
                    loading={actionLoading}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-6">
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}

      {/* ── Action modal (cancel / refund) ───────────────────────── */}
      <Modal
        open={!!actionOrder && !!actionType}
        onClose={() => { setActionOrder(null); setActionType(null); }}
        title={actionType === "cancel" ? "Cancel order" : "Issue refund"}
        size="sm"
      >
        <ModalBody className="flex flex-col gap-4">
          <p className="text-sm text-gray-600">
            {actionType === "cancel"
              ? "Please provide a reason. The customer will be notified via WhatsApp."
              : "Optionally add a note for the customer. They will be notified via WhatsApp."}
          </p>
          <Textarea
            label={actionType === "cancel" ? "Reason (required)" : "Note (optional)"}
            value={actionNote}
            onChange={(e) => setActionNote(e.target.value)}
            placeholder={actionType === "cancel" ? "e.g. Item out of stock" : "e.g. Refund for delayed delivery"}
            rows={3}
            required={actionType === "cancel"}
          />
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={() => { setActionOrder(null); setActionType(null); }}>Cancel</Button>
          <Button
            variant={actionType === "cancel" ? "danger" : "primary"}
            loading={actionLoading}
            onClick={handleModalAction}
          >
            {actionType === "cancel" ? "Cancel order" : "Issue refund"}
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}

function OrderRow({
  order,
  idx,
  onDispatch,
  onDeliver,
  onRefund,
  onCancel,
  loading,
}: {
  order: Order;
  idx: number;
  onDispatch: () => void;
  onDeliver: () => void;
  onRefund: () => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const canDispatch = order.status === "paid";
  const canDeliver = order.status === "in_transit";
  const canRefund = ["paid", "in_transit", "delivered"].includes(order.status);
  const canCancel = !["delivered", "refunded", "cancelled", "failed"].includes(order.status);

  const name = order.customer_name || order.customer_wa_id || "?";
  const initial = name[0].toUpperCase();
  const avatarColor = AVATAR_COLORS[idx % AVATAR_COLORS.length];

  const hasActions = canDispatch || canDeliver || canRefund || canCancel;

  const d = new Date(order.created_at);
  const dateLabel = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const timeLabel = d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  return (
    <tr className="hover:bg-gray-50/80 transition-colors">
      <td className="px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${avatarColor}`}>
            {initial}
          </div>
          <span className="font-medium text-gray-900 truncate max-w-28">{name}</span>
        </div>
      </td>
      <td className="px-4 py-3.5 text-gray-500 text-xs max-w-32 truncate">
        {order.items?.[0]?.name ?? "—"}
      </td>
      <td className="px-4 py-3.5 text-right font-bold text-gray-900 tabular-nums">
        {formatCurrency(order.subtotal, order.currency)}
      </td>
      <td className="px-4 py-3.5">
        <OrderStatusBadge status={order.status} />
      </td>
      <td className="px-4 py-3.5 whitespace-nowrap">
        <p className="text-xs font-medium text-gray-700">{dateLabel}</p>
        <p className="text-[11px] text-gray-400">{timeLabel}</p>
      </td>
      <td className="px-4 py-3.5 relative">
        {!hasActions ? (
          <span className="text-gray-300 text-xs">—</span>
        ) : (
          <div className="relative inline-block">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300 disabled:opacity-50 transition-all"
            >
              Actions <ChevronDown size={11} />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-full mt-1.5 w-48 bg-white rounded-2xl border border-gray-100 shadow-xl py-1.5 z-20 animate-scale-in">
                  {canDispatch && (
                    <ActionBtn
                      onClick={() => { setMenuOpen(false); onDispatch(); }}
                      label="Mark In Transit"
                      icon={<Truck size={13} />}
                    />
                  )}
                  {canDeliver && (
                    <ActionBtn
                      onClick={() => { setMenuOpen(false); onDeliver(); }}
                      label="Mark Delivered"
                      icon={<CheckCircle2 size={13} />}
                    />
                  )}
                  {canRefund && (
                    <ActionBtn
                      onClick={() => { setMenuOpen(false); onRefund(); }}
                      label="Issue Refund"
                      icon={<RotateCcw size={13} />}
                      danger
                    />
                  )}
                  {canCancel && (
                    <ActionBtn
                      onClick={() => { setMenuOpen(false); onCancel(); }}
                      label="Cancel Order"
                      icon={<XCircle size={13} />}
                      danger
                    />
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}

function ActionBtn({
  onClick,
  label,
  icon,
  danger,
}: {
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium transition-colors hover:bg-gray-50 ${
        danger ? "text-red-600" : "text-gray-700"
      }`}
    >
      <span className={danger ? "text-red-400" : "text-gray-400"}>{icon}</span>
      {label}
    </button>
  );
}
