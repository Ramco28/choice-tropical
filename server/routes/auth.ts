import { Hono } from "hono";
import { getDb } from "../db";
import { createToken, hashPassword, verifyPassword } from "../auth";
import { authMiddleware, requireRole } from "../middleware";

const router = new Hono();

router.post("/login", async (c) => {
  const { username, password } = await c.req.json();
  if (!username || !password) {
    return c.json({ error: "Username and password required" }, 400);
  }

  const db = getDb();
  const user = db.query("SELECT id, username, password_hash, role FROM users WHERE username = ?").get(username) as any;

  if (!user) {
    return c.json({ error: "Invalid credentials" }, 401);
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    return c.json({ error: "Invalid credentials" }, 401);
  }

  const token = await createToken({
    sub: String(user.id),
    userId: user.id,
    role: user.role,
    username: user.username,
  });

  return c.json({
    token,
    user: { id: user.id, username: user.username, role: user.role },
  });
});

router.get("/me", authMiddleware, (c) => {
  const user = c.get("user");
  return c.json({ id: user.userId, username: user.username, role: user.role });
});

// GET /api/auth/users — list all users (owner only)
router.get("/users", authMiddleware, requireRole("owner"), (c) => {
  const db = getDb();
  const rows = db.query("SELECT id, username, role, created_at FROM users ORDER BY username").all();
  return c.json(rows);
});

// POST /api/auth/register — create a new user (owner only)
router.post("/register", authMiddleware, requireRole("owner"), async (c) => {
  const db = getDb();
  const { username, password, role } = await c.req.json();
  if (!username || !password) {
    return c.json({ error: "Username and password required" }, 400);
  }
  if (password.length < 4) {
    return c.json({ error: "Password must be at least 4 characters" }, 400);
  }

  const existing = db.query("SELECT id FROM users WHERE username = ?").get(username);
  if (existing) {
    return c.json({ error: "Username already exists" }, 409);
  }

  const passwordHash = await hashPassword(password);
  db.run("INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)", [
    username,
    passwordHash,
    role || "staff",
  ]);

  const user = db.query("SELECT id, username, role, created_at FROM users WHERE username = ?").get(username);
  return c.json(user, 201);
});

export default router;
