import { Hono } from "hono";
import { serveStatic } from "hono/bun";
import { cors } from "hono/cors";
import authRoutes from "./routes/auth";
import productRoutes from "./routes/products";
import stockRoutes from "./routes/stock";
import salesRoutes from "./routes/sales";
import customerRoutes from "./routes/customers";
import supplierRoutes from "./routes/suppliers";
import dashboardRoutes from "./routes/dashboard";
import reportRoutes from "./routes/reports";
import settingsRoutes from "./routes/settings";

const app = new Hono();

// CORS for development
app.use("*", cors());

// Health check
app.get("/api/health", (c) => c.json({ status: "ok" }));

// API routes
app.route("/api/auth", authRoutes);
app.route("/api/products", productRoutes);
app.route("/api/stock", stockRoutes);
app.route("/api/sales", salesRoutes);
app.route("/api/customers", customerRoutes);
app.route("/api/suppliers", supplierRoutes);
app.route("/api/dashboard", dashboardRoutes);
app.route("/api/reports", reportRoutes);
app.route("/api/settings", settingsRoutes);

// Serve static client build (production)
app.use("/*", serveStatic({ root: "./client/dist" }));
app.get("/*", serveStatic({ path: "./client/dist/index.html" }));

const port = 3000;

console.log(`Choice Tropical server starting on port ${port}...`);

Bun.serve({
  port,
  fetch: app.fetch,
});
