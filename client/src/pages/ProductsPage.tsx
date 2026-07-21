import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import Button from "../components/Button";

interface Product {
  id: number;
  name: string;
  category: "dry" | "fresh" | "frozen";
  unit: string;
  cost_price: number;
  selling_price: number;
  current_stock: number;
  low_stock_threshold: number;
  expiry_date: string | null;
  storage_note: string | null;
}

const categories = ["all", "dry", "fresh", "frozen"] as const;

const categoryColors: Record<string, string> = {
  dry: "bg-gray-100 text-gray-700",
  fresh: "bg-green-100 text-green-700",
  frozen: "bg-blue-100 text-blue-700",
};

const stockColors = (stock: number, threshold: number) => {
  if (stock <= 0) return "bg-red-100 text-red-700";
  if (stock <= threshold && threshold > 0) return "bg-orange-100 text-orange-700";
  return "bg-green-100 text-green-700";
};

const stockLabel = (stock: number, threshold: number) => {
  if (stock <= 0) return "Out";
  if (stock <= threshold && threshold > 0) return "Low";
  return "In stock";
};

interface Settings {
  base_currency?: string;
}

export default function ProductsPage() {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";

  const [products, setProducts] = useState<Product[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [settings, setSettings] = useState<Settings>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState({
    name: "",
    category: "dry" as string,
    unit: "unit",
    cost_price: "",
    selling_price: "",
    low_stock_threshold: "0",
    expiry_date: "",
    storage_note: "",
  });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchProducts = async () => {
    setLoading(true);
    setError("");
    try {
      const [prods, sett] = await Promise.all([
        api("/products"),
        api("/settings"),
      ]);
      setProducts(prods);
      setSettings(sett);
    } catch (err: any) {
      setError(err.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const currency = settings.base_currency || "USD";
  const formatMoney = (val: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency }).format(val);

  const filtered =
    filter === "all"
      ? products
      : products.filter((p) => p.category === filter);

  const openNew = () => {
    setEditing(null);
    setForm({
      name: "",
      category: "dry",
      unit: "unit",
      cost_price: "",
      selling_price: "",
      low_stock_threshold: "0",
      expiry_date: "",
      storage_note: "",
    });
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      category: p.category,
      unit: p.unit,
      cost_price: String(p.cost_price),
      selling_price: String(p.selling_price),
      low_stock_threshold: String(p.low_stock_threshold),
      expiry_date: p.expiry_date || "",
      storage_note: p.storage_note || "",
    });
    setFormError("");
    setShowForm(true);
  };

  const handleSave = async () => {
    setFormError("");
    if (!form.name.trim()) {
      setFormError("Product name is required");
      return;
    }
    if (!form.category) {
      setFormError("Category is required");
      return;
    }

    setSaving(true);
    try {
      const body: any = {
        name: form.name.trim(),
        category: form.category,
        unit: form.unit || "unit",
        cost_price: parseFloat(form.cost_price) || 0,
        selling_price: parseFloat(form.selling_price) || 0,
        low_stock_threshold: parseFloat(form.low_stock_threshold) || 0,
        expiry_date: form.expiry_date || null,
        storage_note: form.storage_note || null,
      };

      if (editing) {
        await api(`/products/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(body),
        });
      } else {
        await api("/products", {
          method: "POST",
          body: JSON.stringify(body),
        });
      }

      setShowForm(false);
      fetchProducts();
    } catch (err: any) {
      setFormError(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await api(`/products/${id}`, { method: "DELETE" });
      fetchProducts();
    } catch (err: any) {
      alert(err.message || "Failed to delete");
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Products</h1>
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-5 bg-gray-200 rounded w-32 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Products</h1>
        {isOwner && (
          <Button size="sm" onClick={openNew}>
            + Add
          </Button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
          <button onClick={fetchProducts} className="ml-2 underline">
            Retry
          </button>
        </div>
      )}

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-4 py-2 rounded-full text-sm font-medium capitalize transition-colors ${
              filter === cat
                ? "bg-primary text-white"
                : "bg-white text-gray-600 border border-gray-200 active:bg-gray-50"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Product list */}
      {filtered.length === 0 ? (
        <div className="card text-center py-8">
          <p className="text-gray-400 text-lg">No products found</p>
          {isOwner && (
            <p className="text-gray-400 text-sm mt-1">
              Tap + to add your first product
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="card cursor-pointer active:bg-gray-50"
              onClick={() => isOwner && openEdit(p)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-base truncate">
                      {p.name}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${categoryColors[p.category]}`}
                    >
                      {p.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-sm">
                    <span className="text-gray-600">
                      {formatMoney(p.selling_price)} / {p.unit}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${stockColors(p.current_stock, p.low_stock_threshold)}`}
                    >
                      {stockLabel(p.current_stock, p.low_stock_threshold)} ({p.current_stock})
                    </span>
                  </div>
                  {p.expiry_date && (
                    <p className="text-xs text-gray-400 mt-1">
                      Expires: {new Date(p.expiry_date).toLocaleDateString()}
                    </p>
                  )}
                  {p.storage_note && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      📝 {p.storage_note}
                    </p>
                  )}
                </div>
                {isOwner && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(p.id, p.name);
                    }}
                    className="text-red-500 text-sm px-2 py-1 active:bg-red-50 rounded ml-2"
                  >
                    🗑
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showForm && (
        <>
          <div
            className="fixed inset-0 bg-black/30 z-40"
            onClick={() => setShowForm(false)}
          />
          <div className="fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-2xl shadow-xl max-w-lg mx-auto max-h-[85vh] overflow-y-auto">
            <div className="p-5 space-y-4">
              <h2 className="text-xl font-bold">
                {editing ? "Edit Product" : "New Product"}
              </h2>

              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {formError}
                </div>
              )}

              <div>
                <label className="label">Name *</label>
                <input
                  className="input-field"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Product name"
                />
              </div>

              <div>
                <label className="label">Category *</label>
                <select
                  className="input-field"
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                >
                  <option value="dry">Dry Goods</option>
                  <option value="fresh">Fresh / Perishable</option>
                  <option value="frozen">Frozen / Meat</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Unit</label>
                  <input
                    className="input-field"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="e.g., kg, box"
                  />
                </div>
                <div>
                  <label className="label">Low Stock Threshold</label>
                  <input
                    className="input-field"
                    type="number"
                    min="0"
                    step="1"
                    value={form.low_stock_threshold}
                    onChange={(e) =>
                      setForm({ ...form, low_stock_threshold: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Cost Price</label>
                  <input
                    className="input-field"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.cost_price}
                    onChange={(e) =>
                      setForm({ ...form, cost_price: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="label">Selling Price</label>
                  <input
                    className="input-field"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.selling_price}
                    onChange={(e) =>
                      setForm({ ...form, selling_price: e.target.value })
                    }
                  />
                </div>
              </div>

              {(form.category === "fresh" || form.category === "frozen") && (
                <div>
                  <label className="label">Expiry Date</label>
                  <input
                    className="input-field"
                    type="date"
                    value={form.expiry_date}
                    onChange={(e) =>
                      setForm({ ...form, expiry_date: e.target.value })
                    }
                  />
                </div>
              )}

              {form.category === "frozen" && (
                <div>
                  <label className="label">Storage Note</label>
                  <input
                    className="input-field"
                    value={form.storage_note}
                    onChange={(e) =>
                      setForm({ ...form, storage_note: e.target.value })
                    }
                    placeholder="e.g., Keep at -18°C"
                  />
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </Button>
                <Button fullWidth onClick={handleSave} disabled={saving}>
                  {saving ? "Saving..." : editing ? "Update" : "Create"}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
