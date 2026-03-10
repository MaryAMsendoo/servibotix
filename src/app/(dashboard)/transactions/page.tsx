"use client";

import { useState, useEffect, useCallback } from "react";
import { Receipt, Search } from "lucide-react";
import { Transaction } from "../../../lib/types";
import { getTransactions } from "../../../lib/api/transactions";
import { useNotification } from "../../../contexts/NotificationContext";
import { Card } from "../../../components/ui/Card";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import { Badge } from "../../../components/ui/Badge";
import { Pagination } from "../../../components/ui/Pagination";
import { EmptyState } from "../../../components/ui/EmptyState";
import { PageSpinner } from "../../../components/ui/Spinner";
import { formatCurrency, formatDateTime } from "../../../lib/utils";

const STATUS_OPTS = [
  { value: "", label: "All statuses" },
  { value: "success", label: "Success" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "reversed", label: "Reversed" },
];

const TYPE_OPTS = [
  { value: "", label: "All types" },
  { value: "payment", label: "Payment" },
  { value: "transfer", label: "Transfer" },
];

const STATUS_BADGE: Record<string, "success" | "warning" | "danger" | "default"> = {
  success: "success",
  pending: "warning",
  failed: "danger",
  reversed: "default",
};

const LIMIT = 20;

export default function TransactionsPage() {
  const { error: toastError } = useNotification();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [search, setSearch] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getTransactions({
        status: statusFilter || undefined,
        type: typeFilter || undefined,
        limit: LIMIT,
        page,
      });
      setTransactions(res.data ?? []);
      setTotal(res.pagination?.total ?? 0);
    } catch {
      toastError("Failed to load transactions");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, page, toastError]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filtered = search
    ? transactions.filter(
        (t) =>
          t.reference.toLowerCase().includes(search.toLowerCase()) ||
          (t.description ?? "").toLowerCase().includes(search.toLowerCase())
      )
    : transactions;

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
          <p className="text-sm text-gray-500 mt-0.5">{total} transaction{total !== 1 ? "s" : ""} total</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <Input
          placeholder="Search by reference…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Search size={16} />}
          wrapperClassName="flex-1"
        />
        <Select
          options={STATUS_OPTS}
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          wrapperClassName="sm:w-44"
        />
        <Select
          options={TYPE_OPTS}
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
          wrapperClassName="sm:w-40"
        />
      </div>

      {loading ? (
        <PageSpinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Receipt size={32} />}
          title="No transactions found"
          description="Transactions will appear here after payments are processed."
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Reference</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Type</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">Amount</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Status</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Date</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t._id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-3 font-mono text-xs text-gray-700">{t.reference}</td>
                    <td className="px-5 py-3 capitalize text-gray-600">{t.type}</td>
                    <td className="px-5 py-3 text-right font-semibold">{formatCurrency(t.amount, t.currency)}</td>
                    <td className="px-5 py-3">
                      <Badge variant={STATUS_BADGE[t.status] ?? "default"} dot>
                        {t.status.charAt(0).toUpperCase() + t.status.slice(1)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-gray-400 text-xs">{formatDateTime(t.created_at)}</td>
                  </tr>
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
    </div>
  );
}
