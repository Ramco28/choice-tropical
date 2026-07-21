import { Hono } from "hono";
import { getDb } from "../db";
import { authMiddleware } from "../middleware";

const router = new Hono();

// GET /api/stock — list stock movements, optionally filtered
router.get("/", authMiddleware, (c) => {
  const db = getDb();
  const productId = c.req.query("product_id");
  const type = c.req.query("type");

  let sql = `
    SELECT sm.*, p.name as product_name
    FROM stock_movements sm
    JOIN products p ON p.id = sm.product_id
    WHERE 1=1
  `;
  const params: any[] = [];

  if (productId) {
    sql += " AND sm.product_id = ?";
    params.push(productId);
  }
  if (type) {
    sql += " AND sm.type = ?";
    params.push(type);
  }

  sql += " ORDER BY sm.date DESC, sm.id DESC LIMIT 200";
  const rows = db.query(sql).all(...params);
  return c.json(rows);
});

// POST /api/stock — record a stock movement (delivery in, or adjustment)
router.post("/", authMiddleware, async (c) => {
  const db = getDb();
  const body = await c.req.json();
  const { product_id, type, quantity, unit_cost, reference_type, notes } = body;

  if (!product_id || !type || quantity == null) {
    return c.json({ error: "product_id, type, and quantity are required" }, 400);
  }

  const product = db.query("SELECT * FROM products WHERE id = ?").get(product_id) as any;
  if (!product) return c.json({ error: "Product not found" }, 404);

  const cost = unit_cost ?? product.cost_price;

  const result = db.run(
    `INSERT INTO stock_movements (product_id, type, quantity, unit_cost, reference_type, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [product_id, type, quantity, cost, reference_type || null, notes || null]
  );

  // Update product stock
  const delta = type === "in" ? quantity : -quantity;
  db.run("UPDATE products SET current_stock = current_stock + ?, updated_at = datetime('now') WHERE id = ?", [delta, product_id]);

  const movement = db.query("SELECT * FROM stock_movements WHERE id = ?").get(result.lastInsertRowid);
  return c.json(movement, 201);
});

export default router;
