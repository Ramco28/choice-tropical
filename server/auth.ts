import { sign, verify } from "hono/jwt";

const JWT_SECRET = process.env.JWT_SECRET || "choicetropical-dev-secret-change-in-prod";

export interface JwtPayload {
  sub: string;
  userId: number;
  role: "owner" | "staff";
  username: string;
  iat?: number;
  exp?: number;
}

export async function createToken(payload: Omit<JwtPayload, "iat" | "exp">): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return await sign(
    { ...payload, iat: now, exp: now + 60 * 60 * 24 }, // 24h expiry
    JWT_SECRET
  );
}

export async function verifyToken(token: string): Promise<JwtPayload> {
  const payload = await verify(token, JWT_SECRET, "HS256");
  return payload as unknown as JwtPayload;
}

export async function hashPassword(password: string): Promise<string> {
  return await Bun.password.hash(password, { algorithm: "bcrypt", cost: 10 });
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return await Bun.password.verify(password, hash);
}

export { JWT_SECRET };
