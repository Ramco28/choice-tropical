import { useEffect, useState } from "react";
import { api } from "../api";
import Button from "../components/Button";

interface Movement {
  id: number;
  product_id: number;
  product_name: string;
  type: "in" | "out";
  quantity: number;
  unit_cost: number;
  date: string;
  reference_type: string | null;
  notes: string | null;
  created_at: string;
}

interface Product {
  id: number;
  name: string;
  category: string;
  unit: string;
}

export default function StockPage() {
  const [tab, setTab] = useState<"in" | "all">("all");
  const [movements, setMovements] = useState<Movement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Form
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    product_id: "",
    quantity: "",
    unit_cost: "",
    notes: "",
    expiry_date: "",
  });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      const [movs, prods] = await Promise.all([
        api("/stock"),
        api("/products"),
      ]);
      setMovements(movs);
      setProducts(prods);
    } catch (err: any) {
      setError(err.message || "Failed to load stock data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filtered = tab === "in" ? movements.filter((m) => m.type === "in") : movements;

  const handleProductChange = (id: string) => {
    const prod = products.find((p) => p.id === parseInt(id)) || null;
    setSelectedProduct(prod);
    setForm({ ...form, product_id: id });
  };

  const handleSubmit = async () => {
    setFormError("");
    if (!form.product_id) {
      setFormError("Select a product");
      return;
    }
    if (!form.quantity || parseFloat(form.quantity) <= 0) {
      setFormError("Quantity must be greater than 0");
      return;
    }

    setSaving(true);
    try {
      await api("/stock", {
        method: "POST",
        body: JSON.stringify({
          product_id: parseInt(form.product_id),
          type: "in",
          quantity: parseFloat(form.quantity),
          unit_cost: parseFloat(form.unit_cost) || undefined,
          reference_type: "delivery",
          notes: form.notes || undefined,
        }),
      });

      setShowForm(false);
      setForm({
        product_id: "",
        quantity: "",
        unit_cost: "",
        notes: "",
        expiry_date: "",
      });
      setSelectedProduct(null);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || "Failed to record stock");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Stock</h1>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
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
        <h1 className="text-2xl font-bold">Stock</h1>
        <Button size="sm" onClick={() => setShowForm(true)}>
          + Stock In
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
          <button onClick={fetchData} className="ml-2 underline">
            Retry
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2">
        {(["all", "in"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-full text-sm font-medium capitalize transition-colors ${
              tab === t
                ? "bg-primary text-white"
                : "bg-white text-gray-600 border border-gray-200 active:bg-gray-50"
            }`}
          >
            {t === "in" ? "Stock In" : "All Movements"}
          </button>
        ))}
      </div>

      {/* Movements list */}
      {filtered.length === 0 ? (
        <div className="card text-center py-8">
          <p className="text-gray-400 text-lg">No movements yet</p>
          <p className="text-gray-400 text-sm mt-1">
            Tap + to record stock in
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((m) => (
            <div key={m.id} className="card">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-base truncate">
                    {m.product_name}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {new Date(m.date).toLocaleDateString()} —{" "}
                    {m.reference_type
                      ? m.reference_type.charAt(0).toUpperCase() +
                        m.reference_type.slice(1)
                      : "N/A"}
                  </p>
                  {m.notes && (
                    <p className="text-xs text-gray-400 mt-1">{m.notes}</p>
                  )}
                </div>
                <div className="text-right ml-3">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-sm font-bold ${
                      m.type === "in"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {m.type === "in" ? "+" : "−"}
                    {m.quantity}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Stock In Form Modal */}
      {showForm && (
        <>
          <div
            className="fixed inset-0 bg-black/30 z-40"
            onClick={() => setShowForm(false)}
          />
          <div className="fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-2xl shadow-xl max-w-lg mx-auto max-h-[85vh] overflow-y-auto">
            <div className="p-5 space-y-4">
              <h2 className="text-xl font-bold">Record Stock In</h2>

              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {formError}
                </div>
              )}

              <div>
                <label className="label">Product *</label>
                <select
                  className="input-field"
                  value={form.product_id}
                  onChange={(e) => handleProductChange(e.target.value)}
                >
                  <option value="">Select product...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.category})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">
                  Quantity *{" "}
                  {selectedProduct && `(${selectedProduct.unit})`}
                </label>
                <input
                  className="input-field"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  placeholder="0"
                />
              </div>

              <div>
                <label className="label">Unit Cost</label>
                <input
                  className="input-field"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.unit_cost}
                  onChange={(e) => setForm({ ...form, unit_cost: e.target.value })}
                  placeholder="Uses product cost if empty"
                />
              </div>

              {(selectedProduct?.category === "fresh" ||
                selectedProduct?.category === "frozen") && (
                <div>
                  <label className="label">Expiry Date (for this batch)</label>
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

              <div>
                <label className="label">Notes</label>
                <input
                  className="input-field"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Optional notes"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </Button>
                <Button fullWidth onClick={handleSubmit} disabled={saving}>
                  {saving ? "Saving..." : "Record Stock In"}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
