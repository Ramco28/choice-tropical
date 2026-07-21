import { useEffect, useState } from "react";
import { api } from "../api";
import Button from "../components/Button";

interface Supplier {
  id: number;
  name: string;
  phone: string | null;
  notes: string | null;
  created_at: string;
}

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Form
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", notes: "" });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchSuppliers = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api("/suppliers");
      setSuppliers(data);
    } catch (err: any) {
      setError(err.message || "Failed to load suppliers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const openNew = () => {
    setForm({ name: "", phone: "", notes: "" });
    setFormError("");
    setShowForm(true);
  };

  const handleSave = async () => {
    setFormError("");
    if (!form.name.trim()) {
      setFormError("Supplier name is required");
      return;
    }
    setSaving(true);
    try {
      await api("/suppliers", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim() || null,
          notes: form.notes.trim() || null,
        }),
      });
      setShowForm(false);
      fetchSuppliers();
    } catch (err: any) {
      setFormError(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Suppliers</h1>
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
        <h1 className="text-2xl font-bold">Suppliers</h1>
        <Button size="sm" onClick={openNew}>
          + Add
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
          <button onClick={fetchSuppliers} className="ml-2 underline">
            Retry
          </button>
        </div>
      )}

      {suppliers.length === 0 ? (
        <div className="card text-center py-8">
          <p className="text-gray-400 text-lg">No suppliers yet</p>
          <p className="text-gray-400 text-sm mt-1">
            Tap + to add your first supplier
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {suppliers.map((s) => (
            <div key={s.id} className="card">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-base truncate">{s.name}</h3>
                  {s.phone && (
                    <p className="text-sm text-gray-500">{s.phone}</p>
                  )}
                  {s.notes && (
                    <p className="text-xs text-gray-400 mt-1">{s.notes}</p>
                  )}
                </div>
                <span className="text-sm text-gray-400 ml-3">
                  🚚
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Modal */}
      {showForm && (
        <>
          <div
            className="fixed inset-0 bg-black/30 z-40"
            onClick={() => setShowForm(false)}
          />
          <div className="fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-2xl shadow-xl max-w-lg mx-auto max-h-[85vh] overflow-y-auto">
            <div className="p-5 space-y-4">
              <h2 className="text-xl font-bold">New Supplier</h2>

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
                  placeholder="Supplier name"
                />
              </div>

              <div>
                <label className="label">Phone</label>
                <input
                  className="input-field"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+228 70 11 22 33"
                />
              </div>

              <div>
                <label className="label">Notes</label>
                <textarea
                  className="input-field"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="e.g., Reliable for grains"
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
                <Button fullWidth onClick={handleSave} disabled={saving}>
                  {saving ? "Saving..." : "Create"}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
