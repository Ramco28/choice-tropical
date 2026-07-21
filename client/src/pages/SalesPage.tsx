import { useEffect, useState } from "react";
import { api } from "../api";
import Button from "../components/Button";

interface Product {
  id: number;
  name: string;
  category: string;
  unit: string;
  selling_price: number;
  current_stock: number;
}

interface Customer {
  id: number;
  name: string;
  phone: string | null;
  credit_balance: number;
}

interface SaleItem {
  product_id: number;
  product_name?: string;
  quantity: number;
  unit_price: number;
}

interface Sale {
  id: number;
  customer_id: number | null;
  customer_name: string | null;
  total: number;
  currency: string;
  payment_method: "cash" | "credit";
  created_at: string;
}

interface Settings {
  base_currency?: string;
}

export default function SalesPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [settings, setSettings] = useState<Settings>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // New sale form
  const [showForm, setShowForm] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "credit">("cash");
  const [items, setItems] = useState<SaleItem[]>([]);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Add item form
  const [itemProductId, setItemProductId] = useState("");
  const [itemQuantity, setItemQuantity] = useState("");
  const [itemPrice, setItemPrice] = useState("");

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      const [s, p, c, sett] = await Promise.all([
        api("/sales"),
        api("/products"),
        api("/customers"),
        api("/settings"),
      ]);
      setSales(s);
      setProducts(p);
      setCustomers(c);
      setSettings(sett);
    } catch (err: any) {
      setError(err.message || "Failed to load sales");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const currency = settings.base_currency || "USD";
  const formatMoney = (val: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency }).format(val);

  const filteredCustomers = customers.filter((c) =>
    c.name.toLowerCase().includes(customerSearch.toLowerCase())
  );

  const runningTotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unit_price,
    0
  );

  const handleAddItem = () => {
    if (!itemProductId) return;
    const product = products.find((p) => p.id === parseInt(itemProductId));
    if (!product) return;

    const qty = parseFloat(itemQuantity);
    if (!qty || qty <= 0) return;

    const price = itemPrice ? parseFloat(itemPrice) : product.selling_price;

    const existing = items.find((i) => i.product_id === product.id);
    if (existing) {
      setItems(
        items.map((i) =>
          i.product_id === product.id
            ? { ...i, quantity: i.quantity + qty }
            : i
        )
      );
    } else {
      setItems([
        ...items,
        {
          product_id: product.id,
          product_name: product.name,
          quantity: qty,
          unit_price: price,
        },
      ]);
    }

    setItemProductId("");
    setItemQuantity("");
    setItemPrice("");
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSubmitSale = async () => {
    setFormError("");
    if (items.length === 0) {
      setFormError("Add at least one item");
      return;
    }
    if (paymentMethod === "credit" && !customerId) {
      setFormError("Credit sales require a customer");
      return;
    }

    setSaving(true);
    try {
      await api("/sales", {
        method: "POST",
        body: JSON.stringify({
          customer_id: customerId ? parseInt(customerId) : null,
          currency,
          payment_method: paymentMethod,
          items: items.map((i) => ({
            product_id: i.product_id,
            quantity: i.quantity,
            unit_price: i.unit_price,
          })),
        }),
      });

      setShowForm(false);
      setCustomerId("");
      setCustomerSearch("");
      setPaymentMethod("cash");
      setItems([]);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || "Failed to create sale");
    } finally {
      setSaving(false);
    }
  };

  const openNewSale = () => {
    setCustomerId("");
    setCustomerSearch("");
    setPaymentMethod("cash");
    setItems([]);
    setFormError("");
    setShowForm(true);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Sales</h1>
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
        <h1 className="text-2xl font-bold">Sales</h1>
        <Button size="sm" onClick={openNewSale}>
          + New Sale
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

      {/* Recent sales */}
      {sales.length === 0 ? (
        <div className="card text-center py-8">
          <p className="text-gray-400 text-lg">
            No sales yet — tap + to record your first sale
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {sales.map((s) => (
            <div key={s.id} className="card">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-base">
                    {s.customer_name || "Walk-in Customer"}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {new Date(s.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="text-right ml-3">
                  <p className="text-lg font-bold text-primary">
                    {formatMoney(s.total)}
                  </p>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${
                      s.payment_method === "cash"
                        ? "bg-green-100 text-green-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {s.payment_method}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Sale Modal */}
      {showForm && (
        <>
          <div
            className="fixed inset-0 bg-black/30 z-40"
            onClick={() => setShowForm(false)}
          />
          <div className="fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-2xl shadow-xl max-w-lg mx-auto max-h-[90vh] overflow-y-auto">
            <div className="p-5 space-y-4">
              <h2 className="text-xl font-bold">New Sale</h2>

              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {formError}
                </div>
              )}

              {/* Customer selector */}
              <div>
                <label className="label">Customer (optional)</label>
                {customerId && (
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-medium bg-primary/10 text-primary px-3 py-1 rounded-full">
                      {customers.find((c) => c.id === parseInt(customerId))
                        ?.name || "Unknown"}
                    </span>
                    <button
                      onClick={() => setCustomerId("")}
                      className="text-xs text-gray-400 underline"
                    >
                      Clear
                    </button>
                  </div>
                )}
                {!customerId && (
                  <>
                    <input
                      className="input-field mb-2"
                      placeholder="Search customers..."
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                    />
                    {customerSearch && filteredCustomers.length > 0 && (
                      <div className="border rounded-lg max-h-32 overflow-y-auto">
                        {filteredCustomers.map((c) => (
                          <button
                            key={c.id}
                            className="w-full text-left px-3 py-2 text-sm active:bg-gray-50 hover:bg-gray-50"
                            onClick={() => {
                              setCustomerId(String(c.id));
                              setCustomerSearch("");
                            }}
                          >
                            {c.name} — {c.phone || "No phone"}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Payment method */}
              <div>
                <label className="label">Payment Method</label>
                <div className="flex gap-2">
                  {(["cash", "credit"] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setPaymentMethod(m)}
                      className={`flex-1 py-3 rounded-lg text-sm font-medium capitalize transition-colors ${
                        paymentMethod === m
                          ? m === "cash"
                            ? "bg-green-600 text-white"
                            : "bg-amber-500 text-white"
                          : "bg-white border border-gray-200 text-gray-600"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Items list */}
              <div>
                <label className="label">Items</label>
                {items.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {item.product_name ||
                              products.find((p) => p.id === item.product_id)
                                ?.name ||
                              `Product #${item.product_id}`}
                          </p>
                          <p className="text-xs text-gray-500">
                            {item.quantity} × {formatMoney(item.unit_price)}
                          </p>
                        </div>
                        <div className="text-right ml-3">
                          <p className="text-sm font-semibold">
                            {formatMoney(item.quantity * item.unit_price)}
                          </p>
                          <button
                            onClick={() => handleRemoveItem(idx)}
                            className="text-xs text-red-500 active:text-red-700"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add item row */}
                <div className="space-y-2 bg-gray-50 rounded-lg p-3">
                  <select
                    className="input-field bg-white"
                    value={itemProductId}
                    onChange={(e) => {
                      setItemProductId(e.target.value);
                      const prod = products.find(
                        (p) => p.id === parseInt(e.target.value)
                      );
                      if (prod) setItemPrice(String(prod.selling_price));
                    }}
                  >
                    <option value="">Select product...</option>
                    {products
                      .filter((p) => p.current_stock > 0)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.current_stock} in stock,{" "}
                          {formatMoney(p.selling_price)})
                        </option>
                      ))}
                  </select>
                  <div className="flex gap-2">
                    <input
                      className="input-field flex-1"
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="Qty"
                      value={itemQuantity}
                      onChange={(e) => setItemQuantity(e.target.value)}
                    />
                    <input
                      className="input-field w-28"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Price"
                      value={itemPrice}
                      onChange={(e) => setItemPrice(e.target.value)}
                    />
                    <Button size="sm" onClick={handleAddItem}>
                      Add
                    </Button>
                  </div>
                </div>
              </div>

              {/* Running total */}
              <div className="flex items-center justify-between bg-primary/5 rounded-lg px-4 py-3">
                <span className="text-lg font-bold">Total</span>
                <span className="text-2xl font-bold text-primary">
                  {formatMoney(runningTotal)}
                </span>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </Button>
                <Button
                  fullWidth
                  onClick={handleSubmitSale}
                  disabled={saving || items.length === 0}
                >
                  {saving ? "Creating..." : "Complete Sale"}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
