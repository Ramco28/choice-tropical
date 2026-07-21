import { Hono } from "hono";
import { getDb } from "../db";
import { authMiddleware } from "../middleware";

const router = new Hono();

// GET /api/sales — list all sales
router.get("/", authMiddleware, (c) => {
  const db = getDb();
  const rows = db.query(`
    SELECT s.*, c.name as customer_name
    FROM sales s
    LEFT JOIN customers c ON c.id = s.customer_id
    ORDER BY s.created_at DESC
    LIMIT 200
  `).all();
  return c.json(rows);
});

// GET /api/sales/:id — single sale with items
router.get("/:id", authMiddleware, (c) => {
  const db = getDb();
  const sale = db.query(`
    SELECT s.*, c.name as customer_name
    FROM sales s
    LEFT JOIN customers c ON c.id = s.customer_id
    WHERE s.id = ?
  `).get(c.req.param("id")) as any;

  if (!sale) return c.json({ error: "Sale not found" }, 404);

  const items = db.query(`
    SELECT si.*, p.name as product_name, p.unit
    FROM sale_items si
    JOIN products p ON p.id = si.product_id
    WHERE si.sale_id = ?
  `).all(sale.id);

  return c.json({ ...sale, items });
});

// POST /api/sales — create a sale with items
router.post("/", authMiddleware, async (c) => {
  const db = getDb();
  const body = await c.req.json();
  const { customer_id, currency, payment_method, items } = body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return c.json({ error: "At least one item is required" }, 400);
  }

  // Calculate total
  let total = 0;
  for (const item of items) {
    const product = db.query("SELECT * FROM products WHERE id = ?").get(item.product_id) as any;
    if (!product) return c.json({ error: `Product ${item.product_id} not found` }, 404);
    if (product.current_stock < item.quantity) {
      return c.json({ error: `Insufficient stock for ${product.name}` }, 400);
    }
    total += item.quantity * (item.unit_price ?? product.selling_price);
  }

  // Use a transaction
  const saleId = db.transaction(() => {
    const result = db.run(
      `INSERT INTO sales (customer_id, total, currency, payment_method) VALUES (?, ?, ?, ?)`,
      [customer_id || null, total, currency || "USD", payment_method || "cash"]
    );
    const sid = result.lastInsertRowid;

    for (const item of items) {
      const product = db.query("SELECT * FROM products WHERE id = ?").get(item.product_id) as any;
      const unitPrice = item.unit_price ?? product.selling_price;

      db.run(
        `INSERT INTO sale_items (sale_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)`,
        [sid, item.product_id, item.quantity, unitPrice]
      );

      // Stock movement
      db.run(
        `INSERT INTO stock_movements (product_id, type, quantity, unit_cost, reference_type, reference_id)
         VALUES (?, 'out', ?, ?, 'sale', ?)`,
        [item.product_id, item.quantity, product.cost_price, sid]
      );

      // Update stock
      db.run(
        "UPDATE products SET current_stock = current_stock - ?, updated_at = datetime('now') WHERE id = ?",
        [item.quantity, item.product_id]
      );
    }

    // Update customer credit if credit sale
    if (payment_method === "credit" && customer_id) {
      db.run("UPDATE customers SET credit_balance = credit_balance + ?, updated_at = datetime('now') WHERE id = ?", [total, customer_id]);
    }

    return sid;
  })();

  const sale = db.query("SELECT * FROM sales WHERE id = ?").get(saleId);
  return c.json(sale, 201);
});

export default router;
