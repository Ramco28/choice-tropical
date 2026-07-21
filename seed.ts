import { getDb } from "./server/db";
import { hashPassword } from "./server/auth";

const db = getDb();

console.log("Seeding database...");

// Create default owner user
const ownerHash = await hashPassword("admin123");
db.run(
  "INSERT OR IGNORE INTO users (username, password_hash, role) VALUES (?, ?, ?)",
  ["admin", ownerHash, "owner"]
);

// Create a staff user
const staffHash = await hashPassword("staff123");
db.run(
  "INSERT OR IGNORE INTO users (username, password_hash, role) VALUES (?, ?, ?)",
  ["staff", staffHash, "staff"]
);

// Default settings
db.run("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", ["base_currency", "USD"]);
db.run("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", ["exchange_rate", "600"]);

// Sample products
const products = [
  { name: "Jasmine Rice 25kg", category: "dry", unit: "bag", cost_price: 22, selling_price: 30, low_stock_threshold: 5 },
  { name: "Palm Oil 5L", category: "dry", unit: "bottle", cost_price: 8, selling_price: 12, low_stock_threshold: 10 },
  { name: "Dried Fish (smoked)", category: "dry", unit: "kg", cost_price: 15, selling_price: 22, low_stock_threshold: 3 },
  { name: "Yam Tubers", category: "fresh", unit: "kg", cost_price: 3, selling_price: 5, low_stock_threshold: 20, expiry_date: "2026-08-15" },
  { name: "Fresh Tomatoes", category: "fresh", unit: "crate", cost_price: 12, selling_price: 18, low_stock_threshold: 5, expiry_date: "2026-08-01" },
  { name: "Plantains", category: "fresh", unit: "bunch", cost_price: 5, selling_price: 8, low_stock_threshold: 10, expiry_date: "2026-08-10" },
  { name: "Frozen Chicken 10kg", category: "frozen", unit: "box", cost_price: 45, selling_price: 60, low_stock_threshold: 3, expiry_date: "2026-12-31", storage_note: "Keep at -18°C" },
  { name: "Frozen Goat Meat", category: "frozen", unit: "kg", cost_price: 12, selling_price: 16, low_stock_threshold: 5, expiry_date: "2026-11-30", storage_note: "Keep at -18°C" },
  { name: "Frozen Tilapia", category: "frozen", unit: "kg", cost_price: 8, selling_price: 11, low_stock_threshold: 5, expiry_date: "2026-10-15", storage_note: "Keep at -18°C" },
];

for (const p of products) {
  db.run(
    `INSERT INTO products (name, category, unit, cost_price, selling_price, current_stock, low_stock_threshold, expiry_date, storage_note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [p.name, p.category, p.unit, p.cost_price, p.selling_price, Math.floor(Math.random() * 30) + 5, p.low_stock_threshold, p.expiry_date || null, p.storage_note || null]
  );
}

// Sample customers
const customers = [
  { name: "Mama Adjoa", phone: "+228 90 12 34 56" },
  { name: "Restaurant Le Palmier", phone: "+228 91 23 45 67" },
  { name: "Marché Central Shop", phone: "+228 98 76 54 32" },
];

for (const c of customers) {
  db.run("INSERT INTO customers (name, phone) VALUES (?, ?)", [c.name, c.phone]);
}

// Sample suppliers
const suppliers = [
  { name: "AgriSource Togo", phone: "+228 70 11 22 33", notes: "Reliable for grains and dry goods" },
  { name: "Coastal Fresh Ltd", phone: "+228 71 44 55 66", notes: "Fresh produce wholesaler" },
];

for (const s of suppliers) {
  db.run("INSERT INTO suppliers (name, phone, notes) VALUES (?, ?, ?)", [s.name, s.phone, s.notes]);
}

// Sample stock-in movements
const productIds = db.query("SELECT id FROM products").all() as { id: number }[];
for (const p of productIds) {
  const qty = Math.floor(Math.random() * 20) + 10;
  const product = db.query("SELECT cost_price FROM products WHERE id = ?").get(p.id) as any;
  db.run(
    "INSERT INTO stock_movements (product_id, type, quantity, unit_cost, reference_type, notes) VALUES (?, 'in', ?, ?, 'delivery', 'Initial stock')",
    [p.id, qty, product.cost_price]
  );
}

// Update current stock to match movements
db.run(`
  UPDATE products SET current_stock = (
    SELECT COALESCE(SUM(CASE WHEN type='in' THEN quantity ELSE -quantity END), 0)
    FROM stock_movements WHERE product_id = products.id
  )
`);

console.log("Seed complete!");
console.log("  Owner login: admin / admin123");
console.log("  Staff login: staff / staff123");
console.log(`  Products: ${products.length}`);
console.log(`  Customers: ${customers.length}`);
console.log(`  Suppliers: ${suppliers.length}`);
