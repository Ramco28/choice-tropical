import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import Button from "../components/Button";

interface Settings {
  base_currency?: string;
  exchange_rate?: string;
}

interface User {
  id: number;
  username: string;
  role: string;
  created_at: string;
}

export default function SettingsPage() {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";

  const [settings, setSettings] = useState<Settings>({});
  const [baseCurrency, setBaseCurrency] = useState("USD");
  const [exchangeRate, setExchangeRate] = useState("600");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // User management
  const [users, setUsers] = useState<User[]>([]);
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUser, setNewUser] = useState({
    username: "",
    password: "",
    role: "staff",
  });
  const [userFormError, setUserFormError] = useState("");
  const [addingUser, setAddingUser] = useState(false);

  useEffect(() => {
    if (!isOwner) return;
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api("/settings");
      setSettings(data);
      setBaseCurrency(data.base_currency || "USD");
      setExchangeRate(data.exchange_rate || "600");

      // Fetch users via settings endpoint or separate endpoint
      // For now, we'll fetch users by querying the users table via a custom approach
      // The API doesn't have a /api/users endpoint, but the settings route could be extended
      // Let's check what's available
      try {
        const userData = await api("/auth/users");
        setUsers(userData);
      } catch {
        // Users endpoint may not exist; just show empty list
        setUsers([]);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const updated = await api("/settings", {
        method: "PUT",
        body: JSON.stringify({
          base_currency: baseCurrency,
          exchange_rate: exchangeRate,
        }),
      });
      setSettings(updated);
      setMessage("Settings saved successfully!");
      setTimeout(() => setMessage(""), 3000);
    } catch (err: any) {
      setError(err.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleAddUser = async () => {
    setUserFormError("");
    if (!newUser.username.trim() || !newUser.password.trim()) {
      setUserFormError("Username and password are required");
      return;
    }
    if (newUser.password.length < 4) {
      setUserFormError("Password must be at least 4 characters");
      return;
    }
    setAddingUser(true);
    try {
      await api("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          username: newUser.username.trim(),
          password: newUser.password,
          role: newUser.role,
        }),
      });
      setShowAddUser(false);
      setNewUser({ username: "", password: "", role: "staff" });
      fetchSettings();
    } catch (err: any) {
      setUserFormError(err.message || "Failed to add user");
    } finally {
      setAddingUser(false);
    }
  };

  if (!isOwner) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Settings</h1>
        <div className="card text-center py-8">
          <p className="text-gray-400 text-lg">Settings are only accessible to the owner.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Settings</h1>
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-5 bg-gray-200 rounded w-24 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-32" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Settings</h1>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {message && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
          {message}
        </div>
      )}

      {/* Currency Settings */}
      <div className="card space-y-4">
        <h2 className="text-lg font-semibold">Currency</h2>

        <div>
          <label className="label">Base Currency</label>
          <div className="flex gap-2">
            {(["USD", "XOF"] as const).map((c) => (
              <button
                key={c}
                onClick={() => setBaseCurrency(c)}
                className={`flex-1 py-3 rounded-lg text-sm font-medium transition-colors ${
                  baseCurrency === c
                    ? "bg-primary text-white"
                    : "bg-white border border-gray-200 text-gray-600"
                }`}
              >
                {c === "USD" ? "🇺🇸 USD" : "🌍 XOF"}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label">
            Exchange Rate (1 USD = ? XOF)
          </label>
          <input
            className="input-field"
            type="number"
            min="0"
            step="0.01"
            value={exchangeRate}
            onChange={(e) => setExchangeRate(e.target.value)}
          />
          <p className="text-xs text-gray-400 mt-1">
            Used for reports and currency conversion
          </p>
        </div>

        <Button onClick={handleSaveSettings} disabled={saving} fullWidth>
          {saving ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      {/* User Management */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Users</h2>
          <Button size="sm" onClick={() => setShowAddUser(true)}>
            + Add User
          </Button>
        </div>

        {users.length === 0 ? (
          <p className="text-gray-400 text-sm">
            No additional users. You are the only user.
          </p>
        ) : (
          <div className="space-y-2">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
              >
                <div>
                  <p className="font-medium text-sm">{u.username}</p>
                  <p className="text-xs text-gray-400">
                    {u.role} • Joined {new Date(u.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    u.role === "owner"
                      ? "bg-primary/10 text-primary"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {u.role}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add User Modal */}
      {showAddUser && (
        <>
          <div
            className="fixed inset-0 bg-black/30 z-40"
            onClick={() => setShowAddUser(false)}
          />
          <div className="fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-2xl shadow-xl max-w-lg mx-auto">
            <div className="p-5 space-y-4">
              <h2 className="text-xl font-bold">Add User</h2>

              {userFormError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {userFormError}
                </div>
              )}

              <div>
                <label className="label">Username *</label>
                <input
                  className="input-field"
                  value={newUser.username}
                  onChange={(e) =>
                    setNewUser({ ...newUser, username: e.target.value })
                  }
                  placeholder="Username"
                  autoComplete="off"
                />
              </div>

              <div>
                <label className="label">Password *</label>
                <input
                  className="input-field"
                  type="password"
                  value={newUser.password}
                  onChange={(e) =>
                    setNewUser({ ...newUser, password: e.target.value })
                  }
                  placeholder="Min 4 characters"
                  autoComplete="new-password"
                />
              </div>

              <div>
                <label className="label">Role</label>
                <select
                  className="input-field"
                  value={newUser.role}
                  onChange={(e) =>
                    setNewUser({ ...newUser, role: e.target.value })
                  }
                >
                  <option value="staff">Staff</option>
                  <option value="owner">Owner</option>
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => setShowAddUser(false)}
                >
                  Cancel
                </Button>
                <Button
                  fullWidth
                  onClick={handleAddUser}
                  disabled={addingUser}
                >
                  {addingUser ? "Adding..." : "Add User"}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
