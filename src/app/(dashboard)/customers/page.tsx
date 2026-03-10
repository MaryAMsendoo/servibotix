"use client";

import { useState, useEffect, useCallback } from "react";
import { Users, Search, Flag, ShoppingBag } from "lucide-react";
import { Order } from "../../../lib/types";
import { getOrders } from "../../../lib/api/orders";
import { useNotification } from "../../../contexts/NotificationContext";
import { Card } from "../../../components/ui/Card";
import { Input } from "../../../components/ui/Input";
import { Avatar } from "../../../components/ui/Avatar";
import { Badge } from "../../../components/ui/Badge";
import { Modal, ModalBody } from "../../../components/ui/Modal";
import { EmptyState } from "../../../components/ui/EmptyState";
import { PageSpinner } from "../../../components/ui/Spinner";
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

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
          <p className="text-sm text-gray-500 mt-0.5">{customers.length} unique customer{customers.length !== 1 ? "s" : ""}</p>
        </div>
      </div>

      <div className="mb-4 max-w-sm">
        <Input
          placeholder="Search by name or WhatsApp ID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Search size={16} />}
        />
      </div>

      {loading ? (
        <PageSpinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users size={32} />}
          title="No customers yet"
          description="Customers are automatically added when they make purchases."
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Customer</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">Orders</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">Total Spent</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Last Order</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((c, i) => (
                  <tr
                    key={c.wa_id || i}
                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors cursor-pointer"
                    onClick={() => setSelected(c)}
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={c.name ?? c.wa_id} size="sm" />
                        <div>
                          <p className="font-medium text-gray-900">{c.name || "Unknown"}</p>
                          <p className="text-xs text-gray-500">{c.wa_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right font-medium">{c.orderCount}</td>
                    <td className="px-5 py-3 text-right font-semibold text-brand-800">
                      {formatCurrency(c.totalSpent, c.currency)}
                    </td>
                    <td className="px-5 py-3 text-gray-500 text-xs">{formatDate(c.lastOrder)}</td>
                    <td className="px-5 py-3">
                      {c.flagged ? (
                        <Badge variant="danger" dot>Flagged</Badge>
                      ) : c.orderCount > 1 ? (
                        <Badge variant="success" dot>Returning</Badge>
                      ) : (
                        <Badge variant="default" dot>New</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleFlag(c.wa_id); }}
                        className={`p-1.5 rounded-lg transition-colors ${c.flagged ? "text-red-600 bg-red-50" : "text-gray-400 hover:text-red-600 hover:bg-red-50"}`}
                        title={c.flagged ? "Remove flag" : "Flag as suspicious"}
                      >
                        <Flag size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Customer detail drawer */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Customer Details" size="md">
        {selected && (
          <ModalBody className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar name={selected.name ?? selected.wa_id} size="lg" />
              <div>
                <p className="text-lg font-bold text-gray-900">{selected.name || "Unknown"}</p>
                <p className="text-sm text-gray-500">{selected.wa_id}</p>
                <div className="flex gap-2 mt-2">
                  {selected.flagged && <Badge variant="danger" dot>Flagged</Badge>}
                  {selected.orderCount > 1 && <Badge variant="success" dot>Returning customer</Badge>}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="bg-gray-50 rounded-xl p-3 text-center">
                <p className="text-xl font-bold text-gray-900">{selected.orderCount}</p>
                <p className="text-xs text-gray-500">Orders</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3 text-center">
                <p className="text-xl font-bold text-brand-800">{formatCurrency(selected.totalSpent, selected.currency)}</p>
                <p className="text-xs text-gray-500">Spent</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3 text-center">
                <p className="text-lg font-bold text-gray-900">{formatDate(selected.lastOrder)}</p>
                <p className="text-xs text-gray-500">Last order</p>
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <ShoppingBag size={14} /> Order History
              </p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {selected.orders.map((o) => (
                  <div key={o._id} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg text-sm">
                    <span className="text-gray-700 truncate max-w-36">{o.items?.[0]?.name ?? "—"}</span>
                    <span className="font-semibold text-gray-900">{formatCurrency(o.subtotal, o.currency)}</span>
                    <span className="text-xs text-gray-400">{formatDate(o.created_at)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => toggleFlag(selected.wa_id)}
                className={`flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg transition-colors ${
                  selected.flagged
                    ? "text-gray-600 bg-gray-100 hover:bg-gray-200"
                    : "text-red-600 bg-red-50 hover:bg-red-100"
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
