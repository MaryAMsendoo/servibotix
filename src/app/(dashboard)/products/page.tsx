"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Package, Search, Edit2, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { Product, CreateProductInput } from "../../../lib/types";
import { getProducts, createProduct, updateProduct, deleteProduct } from "../../../lib/api/products";
import { useNotification } from "../../../contexts/NotificationContext";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Textarea } from "../../../components/ui/Textarea";
import { Select } from "../../../components/ui/Select";
import { Badge } from "../../../components/ui/Badge";
import { Modal, ModalBody, ModalFooter } from "../../../components/ui/Modal";
import { Toggle } from "../../../components/ui/Toggle";
import { PageSpinner } from "../../../components/ui/Spinner";
import { formatCurrency, validateRequired, validatePrice } from "../../../lib/utils";

const CURRENCIES = [
  { value: "NGN", label: "NGN — Nigerian Naira" },
  { value: "USD", label: "USD — US Dollar" },
];

const BLANK: CreateProductInput = {
  name: "",
  description: "",
  price: 0,
  currency: "NGN",
  category: "",
  available: true,
  image_url: "",
};

export default function ProductsPage() {
  const { success, error: toastError } = useNotification();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<CreateProductInput>(BLANK);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getProducts();
      const list = Array.isArray(res) ? res : (res as { products?: Product[]; data?: Product[] }).products ?? (res as { data?: Product[] }).data ?? [];
      setProducts(list);
    } catch {
      toastError("Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [toastError]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  function openCreate() {
    setEditing(null);
    setForm(BLANK);
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(p: Product) {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description ?? "",
      price: p.price,
      currency: p.currency,
      category: p.category ?? "",
      available: p.available,
      image_url: p.image_url ?? "",
    });
    setErrors({});
    setModalOpen(true);
  }

  function validate() {
    const e: Record<string, string> = {};
    const n = validateRequired(form.name, "Product name");
    if (n) e.name = n;
    const p = validatePrice(form.price);
    if (p) e.price = p;
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave() {
    if (!validate()) return;
    setSaving(true);
    try {
      if (editing) {
        const updated = await updateProduct(editing._id, form);
        setProducts((prev) => prev.map((p) => (p._id === editing._id ? updated : p)));
        success("Product updated");
      } else {
        const created = await createProduct(form);
        setProducts((prev) => [created, ...prev]);
        success("Product created");
      }
      setModalOpen(false);
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget._id);
      setProducts((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      success("Product deleted");
      setDeleteTarget(null);
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  }

  async function toggleAvailability(p: Product) {
    try {
      const updated = await updateProduct(p._id, { available: !p.available });
      setProducts((prev) => prev.map((x) => (x._id === p._id ? updated : x)));
    } catch {
      toastError("Failed to update availability");
    }
  }

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.category ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const availableCount = products.filter((p) => p.available).length;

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
          {/* Left: icon + title + subtitle + add button */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center backdrop-blur-sm flex-shrink-0">
              <Package size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight">Products</h1>
              <p className="text-brand-200/70 text-sm mt-0.5">Manage your product catalog</p>
            </div>
          </div>
          {/* Right: stat chips + add button */}
          <div className="flex items-center gap-2.5 flex-shrink-0 flex-wrap">
            {/* Available stat */}
            <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-3.5 py-2 backdrop-blur-sm">
              <span className="text-brand-200 text-[11px] font-semibold uppercase tracking-wider">Available</span>
              <span className="text-white text-lg font-bold tabular-nums">{availableCount}</span>
            </div>
            {/* Total stat */}
            <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-3.5 py-2 backdrop-blur-sm">
              <span className="text-brand-200 text-[11px] font-semibold uppercase tracking-wider">Total</span>
              <span className="text-white text-lg font-bold tabular-nums">{products.length}</span>
            </div>
            {/* Add product button */}
            <button
              onClick={openCreate}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-white/30 text-white text-sm font-semibold hover:bg-white/10 transition-colors backdrop-blur-sm"
            >
              <Plus size={15} />
              Add product
            </button>
          </div>
        </div>
      </div>

      {/* ── Search bar ──────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex-1 min-w-48 max-w-sm">
            <Input
              placeholder="Search products…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={<Search size={16} />}
            />
          </div>
          {search && (
            <p className="text-sm text-gray-500">
              <span className="font-semibold text-gray-700">{filtered.length}</span> result{filtered.length !== 1 ? "s" : ""} found
            </p>
          )}
          {!search && (
            <p className="text-sm text-gray-400">
              {products.length} product{products.length !== 1 ? "s" : ""} total
            </p>
          )}
        </div>
      </div>

      {/* ── Content ─────────────────────────────────────────────── */}
      {loading ? (
        <PageSpinner />
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-100 to-brand-200/60 flex items-center justify-center mb-4 shadow-sm">
            <Package size={28} className="text-brand-600" />
          </div>
          <p className="text-base font-semibold text-gray-700 mb-1">
            {search ? "No matching products" : "No products yet"}
          </p>
          <p className="text-sm text-gray-400 text-center max-w-xs mb-5">
            {search ? "Try a different search term." : "Add your first product to get started."}
          </p>
          {!search && (
            <button
              onClick={openCreate}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-700 text-white text-sm font-semibold hover:bg-brand-800 transition-colors"
            >
              <Plus size={15} />
              Add product
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <ProductCard
              key={p._id}
              product={p}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
              onToggle={toggleAvailability}
            />
          ))}
        </div>
      )}

      {/* ── Create / Edit Modal ──────────────────────────────────── */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit product" : "New product"}
        size="md"
      >
        <ModalBody className="flex flex-col gap-4">
          <Input
            label="Product name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            error={errors.name}
            required
            placeholder="e.g. Jollof Rice"
          />
          <Textarea
            label="Description"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Brief description of the product"
            rows={2}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Price"
              type="number"
              min={0}
              step={0.01}
              value={form.price || ""}
              onChange={(e) => setForm((f) => ({ ...f, price: parseFloat(e.target.value) || 0 }))}
              error={errors.price}
              required
              placeholder="0.00"
            />
            <Select
              label="Currency"
              options={CURRENCIES}
              value={form.currency}
              onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
            />
          </div>
          <Input
            label="Category"
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            placeholder="e.g. Food, Clothing"
          />
          <Input
            label="Image URL"
            type="url"
            value={form.image_url}
            onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
            placeholder="https://..."
          />
          {form.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.image_url} alt="Preview" className="h-24 w-full object-cover rounded-lg" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
          )}
          <Toggle
            label="Available for purchase"
            checked={form.available ?? true}
            onChange={(v) => setForm((f) => ({ ...f, available: v }))}
          />
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button variant="primary" loading={saving} onClick={handleSave}>
            {editing ? "Save changes" : "Create product"}
          </Button>
        </ModalFooter>
      </Modal>

      {/* ── Delete confirm ───────────────────────────────────────── */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete product"
        size="sm"
      >
        <ModalBody>
          <p className="text-sm text-gray-600">
            Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? This cannot be undone.
          </p>
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" loading={deleting} onClick={handleDelete}>Delete</Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}

function ProductCard({
  product,
  onEdit,
  onDelete,
  onToggle,
}: {
  product: Product;
  onEdit: (p: Product) => void;
  onDelete: (p: Product) => void;
  onToggle: (p: Product) => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col group hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
      {/* Image / placeholder area */}
      <div className="relative">
        {product.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-40 object-cover"
          />
        ) : (
          <div className="w-full h-40 bg-gradient-to-br from-brand-50 to-brand-100 flex items-center justify-center">
            <Package size={40} className="text-brand-300" />
          </div>
        )}

        {/* Category pill overlay */}
        {product.category && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-sm text-[11px] font-semibold text-gray-600 border border-white/60 shadow-sm">
            {product.category}
          </span>
        )}

        {/* Availability badge top-right */}
        <span className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[11px] font-semibold shadow-sm border ${
          product.available
            ? "bg-emerald-50/90 text-emerald-700 border-emerald-100/60 backdrop-blur-sm"
            : "bg-gray-50/90 text-gray-500 border-gray-100/60 backdrop-blur-sm"
        }`}>
          {product.available ? "Available" : "Unavailable"}
        </span>
      </div>

      {/* Card body */}
      <div className="p-4 flex flex-col gap-1.5 flex-1">
        <h3 className="font-semibold text-gray-900 text-sm leading-tight">{product.name}</h3>

        {product.description && (
          <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">{product.description}</p>
        )}

        <p className="text-brand-800 font-bold text-lg mt-auto pt-1.5">
          {formatCurrency(product.price, product.currency)}
        </p>

        {/* Footer actions */}
        <div className="flex items-center justify-between pt-2.5 border-t border-gray-100 mt-1">
          <button
            onClick={() => onToggle(product)}
            className="text-gray-400 hover:text-brand-700 transition-colors"
            title={product.available ? "Mark unavailable" : "Mark available"}
          >
            {product.available ? <ToggleRight size={18} className="text-brand-600" /> : <ToggleLeft size={18} />}
          </button>
          <div className="flex gap-1.5">
            <button
              onClick={() => onEdit(product)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-brand-700 hover:bg-brand-50 transition-colors"
              title="Edit product"
            >
              <Edit2 size={14} />
            </button>
            <button
              onClick={() => onDelete(product)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
              title="Delete product"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
