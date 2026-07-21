import { useEffect, useState } from "react";
import { api } from "../api";
import Button from "../components/Button";

interface Customer {
  id: number;
  name: string;
  phone: string | null;
  credit_balance: number;
  created_at: string;
}

interface Settings {
  base_currency?: string;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [settings, setSettings] = useState<Settings>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Form
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState({ name: "", phone: "" });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      const [custs, sett] = await Promise.all([
        api("/customers"),
        api("/settings"),
      ]);
      setCustomers(custs);
      setSettings(sett);
    } catch (err: any) {
      setError(err.message || "Failed to load customers");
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

  const openNew = () => {
    setEditing(null);
    setForm({ name: "", phone: "" });
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm({ name: c.name, phone: c.phone || "" });
    setFormError("");
    setShowForm(true);
  };

  const handleSave = async () => {
    setFormError("");
    if (!form.name.trim()) {
      setFormError("Customer name is required");
      return;
    }
    setSaving(true);
    try {
      const body = { name: form.name.trim(), phone: form.phone.trim() || null };
      if (editing) {
        await api(`/customers/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(body),
        });
      } else {
        await api("/customers", {
          method: "POST",
          body: JSON.stringify(body),
        });
      }
      setShowForm(false);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Customers</h1>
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
        <h1 className="text-2xl font-bold">Customers</h1>
        <Button size="sm" onClick={openNew}>
          + Add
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

      {customers.length === 0 ? (
        <div className="card text-center py-8">
          <p className="text-gray-400 text-lg">No customers yet</p>
          <p className="text-gray-400 text-sm mt-1">
            Tap + to add your first customer
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {customers.map((c) => (
            <div
              key={c.id}
              className="card cursor-pointer active:bg-gray-50"
              onClick={() => openEdit(c)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-base truncate">{c.name}</h3>
                  {c.phone && (
                    <p className="text-sm text-gray-500">{c.phone}</p>
                  )}
                </div>
                <div className="text-right ml-3">
                  {c.credit_balance > 0 && (
                    <span className="inline-block bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-sm font-bold">
                      {formatMoney(c.credit_balance)}
                    </span>
                  )}
                  {c.credit_balance === 0 && (
                    <span className="text-sm text-gray-400">No credit</span>
                  )}
                </div>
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
                {editing ? "Edit Customer" : "New Customer"}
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
                  placeholder="Customer name"
                />
              </div>

              <div>
                <label className="label">Phone</label>
                <input
                  className="input-field"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+228 90 12 34 56"
                />
              </div>

              {/* Show credit balance when editing */}
              {editing && editing.credit_balance > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
                  <p className="text-sm text-amber-800">
                    Outstanding credit:{" "}
                    <strong>{formatMoney(editing.credit_balance)}</strong>
                  </p>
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
