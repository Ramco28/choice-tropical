import { Hono } from "hono";
import { getDb } from "../db";
import { authMiddleware, requireRole } from "../middleware";

const router = new Hono();

// GET /api/products — list all products
router.get("/", authMiddleware, (c) => {
  const db = getDb();
  const category = c.req.query("category");
  let rows;
  if (category) {
    rows = db.query("SELECT * FROM products WHERE category = ? ORDER BY name").all(category);
  } else {
    rows = db.query("SELECT * FROM products ORDER BY category, name").all();
  }
  return c.json(rows);
});

// GET /api/products/:id
router.get("/:id", authMiddleware, (c) => {
  const db = getDb();
  const row = db.query("SELECT * FROM products WHERE id = ?").get(c.req.param("id"));
  if (!row) return c.json({ error: "Product not found" }, 404);
  return c.json(row);
});

// POST /api/products — create (owner only)
router.post("/", authMiddleware, requireRole("owner"), async (c) => {
  const db = getDb();
  const body = await c.req.json();
  const { name, category, unit, cost_price, selling_price, low_stock_threshold, expiry_date, storage_note } = body;

  const result = db.run(
    `INSERT INTO products (name, category, unit, cost_price, selling_price, low_stock_threshold, expiry_date, storage_note, current_stock)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [name, category, unit || "unit", cost_price || 0, selling_price || 0, low_stock_threshold || 0, expiry_date || null, storage_note || null]
  );

  const product = db.query("SELECT * FROM products WHERE id = ?").get(result.lastInsertRowid);
  return c.json(product, 201);
});

// PUT /api/products/:id — update (owner only)
router.put("/:id", authMiddleware, requireRole("owner"), async (c) => {
  const db = getDb();
  const body = await c.req.json();
  const id = c.req.param("id");

  const existing = db.query("SELECT * FROM products WHERE id = ?").get(id);
  if (!existing) return c.json({ error: "Product not found" }, 404);

  const fields: string[] = [];
  const values: any[] = [];

  for (const key of ["name", "category", "unit", "cost_price", "selling_price", "current_stock", "low_stock_threshold", "expiry_date", "storage_note"]) {
    if (body[key] !== undefined) {
      fields.push(`${key} = ?`);
      values.push(body[key]);
    }
  }

  if (fields.length > 0) {
    fields.push("updated_at = datetime('now')");
    db.run(`UPDATE products SET ${fields.join(", ")} WHERE id = ?`, [...values, id]);
  }

  const updated = db.query("SELECT * FROM products WHERE id = ?").get(id);
  return c.json(updated);
});

// DELETE /api/products/:id (owner only)
router.delete("/:id", authMiddleware, requireRole("owner"), async (c) => {
  const db = getDb();
  const id = c.req.param("id");
  const existing = db.query("SELECT * FROM products WHERE id = ?").get(id);
  if (!existing) return c.json({ error: "Product not found" }, 404);

  db.run("DELETE FROM products WHERE id = ?", [id]);
  return c.json({ success: true });
});

export default router;
