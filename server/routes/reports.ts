import { Hono } from "hono";
import { getDb } from "../db";
import { authMiddleware } from "../middleware";

const router = new Hono();

function getSettings() {
  const db = getDb();
  const rows = db.query("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  const settings: Record<string, string> = {};
  for (const row of rows) {
    settings[row.key] = row.value;
  }
  return settings;
}

function convertCurrency(amount: number | null, baseCurrency: string, exchangeRate: number): number {
  const val = Number(amount) || 0;
  if (baseCurrency === "XOF") {
    return val * exchangeRate;
  }
  return val;
}

function buildReportQuery(params: {
  period: string;
  from?: string;
  to?: string;
  category?: string;
}) {
  let dateGroup: string;
  switch (params.period) {
    case "weekly":
      dateGroup = "strftime('%Y-%W', s.created_at)";
      break;
    case "monthly":
      dateGroup = "strftime('%Y-%m', s.created_at)";
      break;
    default:
      dateGroup = "date(s.created_at)";
  }

  let sql = `
    SELECT ${dateGroup} as period,
           COUNT(*) as sale_count,
           COALESCE(SUM(s.total), 0) as total_revenue,
           COALESCE(SUM(
             (SELECT COALESCE(SUM((si.unit_price - p.cost_price) * si.quantity), 0)
              FROM sale_items si
              JOIN products p ON p.id = si.product_id
              WHERE si.sale_id = s.id)
           ), 0) as total_profit
    FROM sales s
    WHERE 1=1
  `;
  const queryParams: any[] = [];

  if (params.from) {
    sql += " AND date(s.created_at) >= ?";
    queryParams.push(params.from);
  }
  if (params.to) {
    sql += " AND date(s.created_at) <= ?";
    queryParams.push(params.to);
  }
  if (params.category) {
    sql += ` AND s.id IN (
      SELECT DISTINCT si.sale_id FROM sale_items si
      JOIN products p ON p.id = si.product_id
      WHERE p.category = ?
    )`;
    queryParams.push(params.category);
  }

  sql += ` GROUP BY period ORDER BY period DESC LIMIT 90`;

  return { sql, params: queryParams };
}

// GET /api/reports?period=daily|weekly|monthly&from=&to=&category=
router.get("/", authMiddleware, (c) => {
  const db = getDb();
  const settings = getSettings();
  const baseCurrency = settings.base_currency || "USD";
  const exchangeRate = Number(settings.exchange_rate) || 600;

  const period = c.req.query("period") || "daily";
  const from = c.req.query("from");
  const to = c.req.query("to");
  const category = c.req.query("category");

  const { sql, params } = buildReportQuery({ period, from, to, category });

  const rows = db.query(sql).all(...params) as any[];

  // Apply currency conversion
  const converted = rows.map((row: any) => ({
    period: row.period,
    sale_count: row.sale_count,
    total_revenue: convertCurrency(row.total_revenue, baseCurrency, exchangeRate),
    total_profit: convertCurrency(row.total_profit, baseCurrency, exchangeRate),
  }));

  return c.json({
    rows: converted,
    baseCurrency,
    exchangeRate,
  });
});

// GET /api/reports/export?period=daily|weekly|monthly&from=&to=&category=
router.get("/export", authMiddleware, (c) => {
  const db = getDb();
  const settings = getSettings();
  const baseCurrency = settings.base_currency || "USD";
  const exchangeRate = Number(settings.exchange_rate) || 600;

  const period = c.req.query("period") || "daily";
  const from = c.req.query("from");
  const to = c.req.query("to");
  const category = c.req.query("category");

  const { sql, params } = buildReportQuery({ period, from, to, category });

  const rows = db.query(sql).all(...params) as any[];

  // Apply currency conversion
  const converted = rows.map((row: any) => ({
    period: row.period,
    sale_count: row.sale_count,
    total_revenue: convertCurrency(row.total_revenue, baseCurrency, exchangeRate),
    total_profit: convertCurrency(row.total_profit, baseCurrency, exchangeRate),
  }));

  // Build CSV
  const header = "Period,Sales Count,Revenue,Profit,Profit Margin %";
  const csvRows = converted.map((r: any) => {
    const margin =
      r.total_revenue > 0
        ? ((r.total_profit / r.total_revenue) * 100).toFixed(1)
        : "0.0";
    return `${r.period},${r.sale_count},${r.total_revenue.toFixed(2)},${r.total_profit.toFixed(2)},${margin}`;
  });

  const csv = [header, ...csvRows].join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="choice-tropical-report.csv"',
    },
  });
});

export default router;
