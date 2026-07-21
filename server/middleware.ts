import { createMiddleware } from "hono/factory";
import { verifyToken, JwtPayload } from "./auth";

// Extend Hono's ContextVariableMap
declare module "hono" {
  interface ContextVariableMap {
    user: JwtPayload;
  }
}

/**
 * Auth middleware — verifies JWT from Authorization header.
 * Sets `c.var.user` on success, returns 401 on failure.
 */
export const authMiddleware = createMiddleware(async (c, next) => {
  const header = c.req.header("Authorization");
  if (!header || !header.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized — no token provided" }, 401);
  }

  const token = header.slice(7);
  try {
    const payload = await verifyToken(token);
    c.set("user", payload);
    await next();
  } catch {
    return c.json({ error: "Unauthorized — invalid or expired token" }, 401);
  }
});

/**
 * Role-check middleware factory.
 * Returns middleware that only allows the given roles.
 */
export function requireRole(...roles: Array<"owner" | "staff">) {
  return createMiddleware(async (c, next) => {
    const user = c.get("user");
    if (!user || !roles.includes(user.role)) {
      return c.json({ error: "Forbidden — insufficient permissions" }, 403);
    }
    await next();
  });
}
