"use client";

import { useState, useEffect, useCallback } from "react";
import { Receipt, Search } from "lucide-react";
import { Transaction } from "../../../lib/types";
import { getTransactions } from "../../../lib/api/transactions";
import { useNotification } from "../../../contexts/NotificationContext";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import { Badge } from "../../../components/ui/Badge";
import { Pagination } from "../../../components/ui/Pagination";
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
  const successCount = transactions.filter((t) => t.status === "success").length;

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-900 to-brand-700 px-6 py-8 text-white animate-fade-up">
        {/* Dot grid pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.15]"
          style={{
            backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />
        {/* Glow blobs */}
        <div className="pointer-events-none absolute -top-10 -right-10 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-8 left-1/3 h-40 w-40 rounded-full bg-white/10 blur-3xl" />

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
            <p className="mt-1 text-sm text-white/70">Payment history and records</p>
          </div>

          {/* Glassmorphism stat chips */}
          <div className="flex flex-wrap gap-2">
            <div className="flex items-center gap-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 px-4 py-2">
              <span className="text-xs font-medium text-white/70 uppercase tracking-wide">Total</span>
              <span className="text-lg font-bold">{total}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 px-4 py-2">
              <span className="text-xs font-medium text-white/70 uppercase tracking-wide">Successful</span>
              <span className="text-lg font-bold">{successCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center animate-fade-in">
        <Input
          placeholder="Search by reference…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Search size={16} />}
          wrapperClassName="flex-1 w-full"
        />
        <Select
          options={STATUS_OPTS}
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          wrapperClassName="sm:w-44 w-full"
        />
        <Select
          options={TYPE_OPTS}
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
          wrapperClassName="sm:w-40 w-full"
        />
      </div>

      {loading ? (
        <PageSpinner />
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center justify-center py-16 px-6 text-center animate-fade-in">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-900 to-brand-700 text-white shadow-lg">
            <Receipt size={28} />
          </div>
          <h3 className="text-base font-semibold text-gray-900">No transactions found</h3>
          <p className="mt-1 text-sm text-gray-500 max-w-xs">Transactions will appear here after payments are processed.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-fade-in">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-100">
                  <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Reference</th>
                  <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Type</th>
                  <th className="text-right px-5 py-3.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Amount</th>
                  <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t._id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/80 transition-colors">
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-lg">
                        {t.reference}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                          t.type === "payment"
                            ? "bg-blue-50 text-blue-700"
                            : t.type === "transfer"
                            ? "bg-purple-50 text-purple-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {t.type}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-gray-900">{formatCurrency(t.amount, t.currency)}</td>
                    <td className="px-5 py-3.5">
                      <Badge variant={STATUS_BADGE[t.status] ?? "default"} dot>
                        {t.status.charAt(0).toUpperCase() + t.status.slice(1)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-gray-400 text-xs">{formatDateTime(t.created_at)}</td>
                  </tr>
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
    </div>
  );
}
