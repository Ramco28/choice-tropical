import { Hono } from "hono";
import { getDb } from "../db";
import { authMiddleware } from "../middleware";

const router = new Hono();

// GET /api/suppliers
router.get("/", authMiddleware, (c) => {
  const db = getDb();
  const rows = db.query("SELECT * FROM suppliers ORDER BY name").all();
  return c.json(rows);
});

// POST /api/suppliers
router.post("/", authMiddleware, async (c) => {
  const db = getDb();
  const body = await c.req.json();
  const { name, phone, notes } = body;

  if (!name) return c.json({ error: "Name is required" }, 400);

  const result = db.run(
    "INSERT INTO suppliers (name, phone, notes) VALUES (?, ?, ?)",
    [name, phone || null, notes || null]
  );

  const supplier = db.query("SELECT * FROM suppliers WHERE id = ?").get(result.lastInsertRowid);
  return c.json(supplier, 201);
});

export default router;
