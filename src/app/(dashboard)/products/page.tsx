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
import { Card } from "../../../components/ui/Card";
import { Modal, ModalBody, ModalFooter } from "../../../components/ui/Modal";
import { Toggle } from "../../../components/ui/Toggle";
import { EmptyState } from "../../../components/ui/EmptyState";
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

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-sm text-gray-500 mt-0.5">{products.length} product{products.length !== 1 ? "s" : ""} total</p>
        </div>
        <Button variant="primary" icon={<Plus size={16} />} onClick={openCreate}>
          Add product
        </Button>
      </div>

      {/* Search */}
      <div className="mb-4 max-w-sm">
        <Input
          placeholder="Search products…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Search size={16} />}
        />
      </div>

      {loading ? (
        <PageSpinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Package size={32} />}
          title={search ? "No matching products" : "No products yet"}
          description={search ? "Try a different search term." : "Add your first product to get started."}
          action={!search ? <Button variant="primary" icon={<Plus size={16} />} onClick={openCreate}>Add product</Button> : undefined}
        />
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

      {/* Create / Edit Modal */}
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

      {/* Delete confirm */}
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
    <Card padding="none" className="overflow-hidden flex flex-col">
      {product.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.image_url} alt={product.name} className="w-full h-36 object-cover" />
      ) : (
        <div className="w-full h-36 bg-brand-50 flex items-center justify-center text-brand-200">
          <Package size={40} />
        </div>
      )}
      <div className="p-4 flex flex-col gap-2 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-gray-900 text-sm leading-tight">{product.name}</h3>
          <Badge variant={product.available ? "success" : "default"} dot>
            {product.available ? "Active" : "Inactive"}
          </Badge>
        </div>
        {product.category && (
          <span className="text-xs text-gray-500">{product.category}</span>
        )}
        {product.description && (
          <p className="text-xs text-gray-500 line-clamp-2">{product.description}</p>
        )}
        <p className="text-base font-bold text-brand-800 mt-auto">
          {formatCurrency(product.price, product.currency)}
        </p>
        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <button
            onClick={() => onToggle(product)}
            className="text-gray-400 hover:text-brand-700 transition-colors"
            title={product.available ? "Mark unavailable" : "Mark available"}
          >
            {product.available ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => onEdit(product)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-brand-700 hover:bg-brand-50 transition-colors"
            >
              <Edit2 size={15} />
            </button>
            <button
              onClick={() => onDelete(product)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
}
