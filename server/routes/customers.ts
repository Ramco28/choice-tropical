import { Hono } from "hono";
import { getDb } from "../db";
import { authMiddleware } from "../middleware";

const router = new Hono();

// GET /api/customers
router.get("/", authMiddleware, (c) => {
  const db = getDb();
  const rows = db.query("SELECT * FROM customers ORDER BY name").all();
  return c.json(rows);
});

// GET /api/customers/:id
router.get("/:id", authMiddleware, (c) => {
  const db = getDb();
  const row = db.query("SELECT * FROM customers WHERE id = ?").get(c.req.param("id"));
  if (!row) return c.json({ error: "Customer not found" }, 404);
  return c.json(row);
});

// POST /api/customers
router.post("/", authMiddleware, async (c) => {
  const db = getDb();
  const body = await c.req.json();
  const { name, phone } = body;

  if (!name) return c.json({ error: "Name is required" }, 400);

  const result = db.run(
    "INSERT INTO customers (name, phone) VALUES (?, ?)",
    [name, phone || null]
  );

  const customer = db.query("SELECT * FROM customers WHERE id = ?").get(result.lastInsertRowid);
  return c.json(customer, 201);
});

// PUT /api/customers/:id
router.put("/:id", authMiddleware, async (c) => {
  const db = getDb();
  const body = await c.req.json();
  const id = c.req.param("id");

  const existing = db.query("SELECT * FROM customers WHERE id = ?").get(id);
  if (!existing) return c.json({ error: "Customer not found" }, 404);

  const fields: string[] = [];
  const values: any[] = [];

  for (const key of ["name", "phone", "credit_balance"]) {
    if (body[key] !== undefined) {
      fields.push(`${key} = ?`);
      values.push(body[key]);
    }
  }

  if (fields.length > 0) {
    fields.push("updated_at = datetime('now')");
    db.run(`UPDATE customers SET ${fields.join(", ")} WHERE id = ?`, [...values, id]);
  }

  const updated = db.query("SELECT * FROM customers WHERE id = ?").get(id);
  return c.json(updated);
});

export default router;
