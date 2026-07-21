import { Hono } from "hono";
import { getDb } from "../db";
import { authMiddleware, requireRole } from "../middleware";

const router = new Hono();

// GET /api/settings
router.get("/", authMiddleware, (c) => {
  const db = getDb();
  const rows = db.query("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  const settings: Record<string, string> = {};
  for (const row of rows) {
    settings[row.key] = row.value;
  }
  return c.json(settings);
});

// PUT /api/settings (owner only)
router.put("/", authMiddleware, requireRole("owner"), async (c) => {
  const db = getDb();
  const body = await c.req.json();

  db.transaction(() => {
    for (const [key, value] of Object.entries(body)) {
      db.run(
        "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?",
        [key, String(value), String(value)]
      );
    }
  })();

  // Return updated settings
  const rows = db.query("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  const settings: Record<string, string> = {};
  for (const row of rows) {
    settings[row.key] = row.value;
  }

  return c.json(settings);
});

export default router;
