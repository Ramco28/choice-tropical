import { useEffect, useState } from "react";
import { api, getToken } from "../api";
import Button from "../components/Button";

interface ReportRow {
  period: string;
  sale_count: number;
  total_revenue: number;
  total_profit: number;
}

const periods = ["daily", "weekly", "monthly"] as const;
const categories = [
  { value: "", label: "All Categories" },
  { value: "dry", label: "Dry Goods" },
  { value: "fresh", label: "Fresh" },
  { value: "frozen", label: "Frozen" },
];

export default function ReportsPage() {
  const [period, setPeriod] = useState<string>("daily");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [category, setCategory] = useState("");
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [baseCurrency, setBaseCurrency] = useState("USD");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchReports = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      params.set("period", period);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (category) params.set("category", category);

      const result = await api(`/reports?${params.toString()}`);
      setRows(result.rows);
      setBaseCurrency(result.baseCurrency || "USD");
    } catch (err: any) {
      setError(err.message || "Failed to load reports");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [period, from, to, category]);

  const formatMoney = (val: number) => {
    if (baseCurrency === "XOF") {
      return `${Math.round(val).toLocaleString("en-US")} CFA`;
    }
    return `$${val.toFixed(2)}`;
  };

  const handleExportCSV = async () => {
    try {
      const params = new URLSearchParams();
      params.set("period", period);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (category) params.set("category", category);

      const token = getToken();
      const res = await fetch(`/api/reports/export?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Export failed");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "choice-tropical-report.csv";
      link.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || "Failed to export");
    }
  };

  const formatPeriod = (p: string) => {
    if (period === "daily" && p.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return new Date(p).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
    return p;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Reports</h1>
        <Button size="sm" variant="secondary" onClick={handleExportCSV}>
          📥 Export CSV
        </Button>
      </div>

      {/* Period selector */}
      <div className="flex gap-2 overflow-x-auto">
        {periods.map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-4 py-2 rounded-full text-sm font-medium capitalize transition-colors ${
              period === p
                ? "bg-primary text-white"
                : "bg-white text-gray-600 border border-gray-200 active:bg-gray-50"
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div>
          <label className="label">From</label>
          <input
            type="date"
            className="input-field"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div>
          <label className="label">To</label>
          <input
            type="date"
            className="input-field"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Category</label>
          <select
            className="input-field"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
          <button onClick={fetchReports} className="ml-2 underline">
            Retry
          </button>
        </div>
      )}

      {/* Report table */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-5 bg-gray-200 rounded w-full" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="card text-center py-8">
          <p className="text-gray-400 text-lg">No sales data for this period</p>
          <p className="text-gray-400 text-sm mt-1">
            Try a different period or date range
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-2 font-semibold text-gray-600">
                  Period
                </th>
                <th className="text-right py-3 px-2 font-semibold text-gray-600">
                  Sales
                </th>
                <th className="text-right py-3 px-2 font-semibold text-gray-600">
                  Revenue
                </th>
                <th className="text-right py-3 px-2 font-semibold text-gray-600">
                  Profit
                </th>
                <th className="text-right py-3 px-2 font-semibold text-gray-600">
                  Margin
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => {
                const margin =
                  r.total_revenue > 0
                    ? ((r.total_profit / r.total_revenue) * 100).toFixed(1)
                    : "0.0";
                return (
                  <tr
                    key={idx}
                    className="border-b border-gray-100 hover:bg-gray-50"
                  >
                    <td className="py-3 px-2 font-medium text-gray-800">
                      {formatPeriod(r.period)}
                    </td>
                    <td className="py-3 px-2 text-right">{r.sale_count}</td>
                    <td className="py-3 px-2 text-right">
                      {formatMoney(r.total_revenue)}
                    </td>
                    <td className="py-3 px-2 text-right">
                      <span
                        className={
                          r.total_profit >= 0
                            ? "text-green-600"
                            : "text-red-600"
                        }
                      >
                        {formatMoney(r.total_profit)}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          parseFloat(margin) >= 20
                            ? "bg-green-100 text-green-700"
                            : parseFloat(margin) >= 10
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {margin}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
