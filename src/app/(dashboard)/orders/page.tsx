"use client";

import { useState, useEffect, useCallback } from "react";
import { ShoppingCart, ChevronDown, RefreshCw } from "lucide-react";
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
import { Input } from "../../../components/ui/Input";
import { Textarea } from "../../../components/ui/Textarea";
import { Card } from "../../../components/ui/Card";
import { Modal, ModalBody, ModalFooter } from "../../../components/ui/Modal";
import { EmptyState } from "../../../components/ui/EmptyState";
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

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          <p className="text-sm text-gray-500 mt-0.5">{total} order{total !== 1 ? "s" : ""} total</p>
        </div>
        <Button variant="outline" size="sm" icon={<RefreshCw size={14} />} onClick={fetchOrders}>
          Refresh
        </Button>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1 mb-4 border-b border-gray-200">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => handleTabChange(tab.value)}
            className={`px-3 py-2 text-sm font-medium whitespace-nowrap rounded-t-lg transition-colors ${
              statusFilter === tab.value
                ? "text-brand-800 border-b-2 border-brand-700 -mb-px"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <PageSpinner />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart size={32} />}
          title="No orders found"
          description="Orders will appear here when customers complete purchases."
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Customer</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Product</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500">Amount</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Date</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <OrderRow
                    key={order._id}
                    order={order}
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
        </Card>
      )}

      {totalPages > 1 && (
        <div className="mt-6">
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}

      {/* Action modal (cancel / refund) */}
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
  onDispatch,
  onDeliver,
  onRefund,
  onCancel,
  loading,
}: {
  order: Order;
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

  if (!canDispatch && !canDeliver && !canRefund && !canCancel) {
    return (
      <tr className="border-b border-gray-50 last:border-0">
        <td className="px-4 py-3 font-medium text-gray-900">{order.customer_name || order.customer_wa_id}</td>
        <td className="px-4 py-3 text-gray-600">{order.items?.[0]?.name ?? "—"}</td>
        <td className="px-4 py-3 text-right font-semibold">{formatCurrency(order.subtotal, order.currency)}</td>
        <td className="px-4 py-3"><OrderStatusBadge status={order.status} /></td>
        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{formatDateTime(order.created_at)}</td>
        <td className="px-4 py-3 text-gray-400 text-xs">—</td>
      </tr>
    );
  }

  return (
    <tr className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
      <td className="px-4 py-3 font-medium text-gray-900">{order.customer_name || order.customer_wa_id}</td>
      <td className="px-4 py-3 text-gray-600 max-w-32 truncate">{order.items?.[0]?.name ?? "—"}</td>
      <td className="px-4 py-3 text-right font-semibold">{formatCurrency(order.subtotal, order.currency)}</td>
      <td className="px-4 py-3"><OrderStatusBadge status={order.status} /></td>
      <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">{formatDateTime(order.created_at)}</td>
      <td className="px-4 py-3 relative">
        <div className="relative inline-block">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            disabled={loading}
            className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-50 transition-colors"
          >
            Actions <ChevronDown size={12} />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-xl border border-gray-200 shadow-lg py-1 z-20">
                {canDispatch && (
                  <ActionBtn onClick={() => { setMenuOpen(false); onDispatch(); }} label="Mark In Transit" />
                )}
                {canDeliver && (
                  <ActionBtn onClick={() => { setMenuOpen(false); onDeliver(); }} label="Mark Delivered" />
                )}
                {canRefund && (
                  <ActionBtn onClick={() => { setMenuOpen(false); onRefund(); }} label="Issue Refund" danger />
                )}
                {canCancel && (
                  <ActionBtn onClick={() => { setMenuOpen(false); onCancel(); }} label="Cancel Order" danger />
                )}
              </div>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

function ActionBtn({
  onClick,
  label,
  danger,
}: {
  onClick: () => void;
  label: string;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-2 text-xs hover:bg-gray-50 transition-colors ${danger ? "text-red-600" : "text-gray-700"}`}
    >
      {label}
    </button>
  );
}
