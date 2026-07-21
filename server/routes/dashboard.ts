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

// GET /api/dashboard
router.get("/", authMiddleware, (c) => {
  const db = getDb();
  const settings = getSettings();
  const baseCurrency = settings.base_currency || "USD";
  const exchangeRate = Number(settings.exchange_rate) || 600;

  // Today's sales total
  const todaySales = db.query(`
    SELECT COALESCE(SUM(total), 0) as total, COUNT(*) as count
    FROM sales
    WHERE date(created_at) = date('now')
  `).get() as any;

  // Low stock products
  const lowStock = db.query(`
    SELECT * FROM products
    WHERE current_stock <= low_stock_threshold AND low_stock_threshold > 0
    ORDER BY current_stock ASC
  `).all();

  // Expiring within 7 days
  const expiring = db.query(`
    SELECT * FROM products
    WHERE expiry_date IS NOT NULL
      AND date(expiry_date) <= date('now', '+7 days')
      AND date(expiry_date) >= date('now')
    ORDER BY expiry_date ASC
  `).all();

  // Inventory value (cost price * stock)
  const inventoryValue = db.query(`
    SELECT COALESCE(SUM(cost_price * current_stock), 0) as total_value
    FROM products
    WHERE current_stock > 0
  `).get() as any;

  // Recent movements
  const recentMovements = db.query(`
    SELECT sm.*, p.name as product_name
    FROM stock_movements sm
    JOIN products p ON p.id = sm.product_id
    ORDER BY sm.created_at DESC
    LIMIT 10
  `).all();

  return c.json({
    todaySales: convertCurrency(todaySales.total, baseCurrency, exchangeRate),
    todaySalesCount: todaySales.count,
    lowStock,
    expiring,
    inventoryValue: convertCurrency(inventoryValue.total_value, baseCurrency, exchangeRate),
    recentMovements,
    baseCurrency,
    exchangeRate,
  });
});

export default router;
