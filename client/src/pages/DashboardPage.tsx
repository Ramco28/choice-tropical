import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

interface DashboardData {
  todaySales: number;
  todaySalesCount: number;
  lowStock: any[];
  expiring: any[];
  inventoryValue: number;
  recentMovements: any[];
  baseCurrency: string;
  exchangeRate: number;
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      const dash = await api("/dashboard");
      setData(dash);
    } catch (err: any) {
      setError(err.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const baseCurrency = data?.baseCurrency || "USD";

  const formatMoney = (val: number) => {
    if (baseCurrency === "XOF") {
      return `${Math.round(val).toLocaleString("en-US")} CFA`;
    }
    return `$${val.toFixed(2)}`;
  };

  const daysLeft = (dateStr: string) => {
    const diff = new Date(dateStr).getTime() - Date.now();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-24 mb-2" />
              <div className="h-8 bg-gray-200 rounded w-16" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="card text-center py-8">
          <p className="text-red-600 mb-3">{error}</p>
          <button onClick={fetchData} className="btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card">
          <h3 className="text-sm text-gray-500 mb-1">Today's Sales</h3>
          <p className="text-2xl font-bold text-primary">
            {formatMoney(data?.todaySales || 0)}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {data?.todaySalesCount || 0} sale{data?.todaySalesCount !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="card">
          <h3 className="text-sm text-gray-500 mb-1">Low Stock Items</h3>
          <p className="text-2xl font-bold text-orange-600">
            {data?.lowStock?.length || 0}
          </p>
          <p className="text-xs text-gray-400 mt-1">need restocking</p>
        </div>
        <div className="card">
          <h3 className="text-sm text-gray-500 mb-1">Inventory Value</h3>
          <p className="text-2xl font-bold text-secondary">
            {formatMoney(data?.inventoryValue || 0)}
          </p>
          <p className="text-xs text-gray-400 mt-1">at cost</p>
        </div>
      </div>

      {/* Expiring Soon */}
      {data?.expiring && data.expiring.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            ⚠️ Expiring Soon
          </h2>
          <div className="space-y-2">
            {data.expiring.map((p: any) => {
              const days = daysLeft(p.expiry_date);
              return (
                <div
                  key={p.id}
                  className="card flex items-center justify-between"
                >
                  <div>
                    <p className="font-medium">{p.name}</p>
                    <p className="text-sm text-gray-500">
                      Expires: {new Date(p.expiry_date).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      days <= 1
                        ? "bg-red-100 text-red-700"
                        : days <= 3
                        ? "bg-orange-100 text-orange-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {days} day{days !== 1 ? "s" : ""} left
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Low Stock */}
      {data?.lowStock && data.lowStock.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            📉 Low Stock
          </h2>
          <div className="space-y-2">
            {data.lowStock.map((p: any) => (
              <div
                key={p.id}
                className="card flex items-center justify-between"
              >
                <div>
                  <p className="font-medium">{p.name}</p>
                  <p className="text-sm text-gray-500">
                    Threshold: {p.low_stock_threshold} {p.unit}
                  </p>
                </div>
                <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-sm font-medium">
                  {p.current_stock} left
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {(!data?.expiring || data.expiring.length === 0) &&
        (!data?.lowStock || data.lowStock.length === 0) && (
          <div className="card text-center py-6">
            <p className="text-gray-400 text-lg mb-1">All good! 🎉</p>
            <p className="text-gray-400 text-sm">
              No low stock or expiring items
            </p>
          </div>
        )}

      {/* Quick-add sale FAB */}
      <button
        onClick={() => navigate("/sales")}
        className="fixed bottom-20 right-4 z-40 bg-primary text-white rounded-full w-14 h-14 shadow-lg flex items-center justify-center text-2xl font-bold active:bg-primary-dark transition-colors"
        aria-label="New Sale"
      >
        +
      </button>
    </div>
  );
}
