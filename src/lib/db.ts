import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./auth";

declare global {
  // eslint-disable-next-line no-var
  var __attipsDb: DatabaseSync | undefined;
  // eslint-disable-next-line no-var
  var __attipsSeeded: boolean | undefined;
}

export function uid(): string {
  return crypto.randomUUID();
}

export function getDb(): DatabaseSync {
  if (!globalThis.__attipsDb) {
    // eslint-disable-next-line no-eval
    const { DatabaseSync: SqliteDb } = eval("require")("node:sqlite") as typeof import("node:sqlite");
    const dataDir = path.join(process.cwd(), "data");
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const dbPath = path.join(dataDir, "attips.db");
    const db = new SqliteDb(dbPath);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA foreign_keys = ON;");
    initSchema(db);
    globalThis.__attipsDb = db;
  }
  if (!globalThis.__attipsSeeded) {
    seedIfEmpty(globalThis.__attipsDb);
    ensurePermissionMatrix(globalThis.__attipsDb);
    globalThis.__attipsSeeded = true;
  }
  return globalThis.__attipsDb;
}

function ensurePermissionMatrix(db: DatabaseSync) {
  const insertPerm = db.prepare(
    `INSERT OR IGNORE INTO roles_permissions (id, role, module, can_view, can_create, can_edit, can_delete, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const fullMatrix: Array<[string, string, number, number, number, number, string]> = [
    ["admin", "analytics", 1, 1, 1, 1, "Full revenue reports & business telemetry"],
    ["admin", "categories", 1, 1, 1, 1, "Create, edit, and delete shopping categories"],
    ["admin", "products", 1, 1, 1, 1, "Create, edit, price, and delete products"],
    ["admin", "orders", 1, 1, 1, 1, "Approve, cancel, assign, and manage all orders"],
    ["admin", "inventory", 1, 1, 1, 1, "Manage stock quantities and reorder levels"],
    ["admin", "deliveries", 1, 1, 1, 1, "Manage delivery assignments and progress"],
    ["admin", "cabs", 1, 1, 1, 1, "Manage cab bookings and driver assignments"],
    ["admin", "staff", 1, 1, 1, 1, "Create, suspend, and remove staff & permissions"],
    ["admin", "customers", 1, 1, 1, 1, "View and remove customer accounts"],
    ["admin", "offers_banners", 1, 1, 1, 1, "Manage promo offers and homepage banners"],
    ["admin", "settings", 1, 1, 1, 1, "WhatsApp number, delivery fee & store settings"],

    ["manager", "analytics", 1, 0, 0, 0, "View daily sales & operational reports"],
    ["manager", "categories", 1, 0, 0, 0, "Access shopping categories"],
    ["manager", "products", 1, 0, 1, 0, "Manage product availability and inventory levels"],
    ["manager", "orders", 1, 0, 1, 0, "Approve orders and assign delivery partners"],
    ["manager", "inventory", 1, 0, 1, 0, "Update product stock quantities"],
    ["manager", "deliveries", 1, 0, 1, 0, "Assign and monitor delivery progress"],
    ["manager", "cabs", 1, 0, 1, 0, "Manage cab bookings and drivers"],
    ["manager", "staff", 1, 0, 0, 0, "View team roster and availability"],
    ["manager", "customers", 1, 0, 0, 0, "View customer directory"],
    ["manager", "offers_banners", 0, 0, 0, 0, "Manage promo offers and banners"],
    ["manager", "settings", 0, 0, 0, 0, "Restricted from sensitive store settings"],

    ["employee", "analytics", 0, 0, 0, 0, "Access analytics reports"],
    ["employee", "categories", 1, 0, 0, 0, "View categories"],
    ["employee", "products", 1, 0, 0, 0, "View products"],
    ["employee", "orders", 1, 0, 1, 0, "View assigned orders and update prep status"],
    ["employee", "inventory", 1, 0, 1, 0, "Check availability and update stock quantities"],
    ["employee", "deliveries", 0, 0, 0, 0, "Access delivery dispatch"],
    ["employee", "cabs", 0, 0, 0, 0, "Access cab bookings"],
    ["employee", "staff", 0, 0, 0, 0, "Access staff directory"],
    ["employee", "customers", 0, 0, 0, 0, "Access customer directory"],
    ["employee", "offers_banners", 0, 0, 0, 0, "Access offers & banners"],
    ["employee", "settings", 0, 0, 0, 0, "Access store settings"],

    ["delivery", "analytics", 0, 0, 0, 0, "Access analytics reports"],
    ["delivery", "categories", 0, 0, 0, 0, "Access categories"],
    ["delivery", "products", 0, 0, 0, 0, "Access products"],
    ["delivery", "orders", 1, 0, 1, 0, "View and update assigned order status"],
    ["delivery", "inventory", 0, 0, 0, 0, "Access inventory"],
    ["delivery", "deliveries", 1, 0, 1, 0, "Accept & update delivery progress"],
    ["delivery", "cabs", 0, 0, 0, 0, "Access cab bookings"],
    ["delivery", "staff", 0, 0, 0, 0, "Access staff directory"],
    ["delivery", "customers", 0, 0, 0, 0, "Access customer directory"],
    ["delivery", "offers_banners", 0, 0, 0, 0, "Access offers & banners"],
    ["delivery", "settings", 0, 0, 0, 0, "Access store settings"],
    ["admin", "suppliers", 1, 1, 1, 1, "Manage suppliers, purchase orders & stock entries"],
    ["admin", "complaints", 1, 1, 1, 1, "Resolve customer requests & complaints"],
    ["admin", "tasks", 1, 1, 1, 1, "Assign & monitor employee tasks & attendance"],
    ["manager", "suppliers", 1, 1, 1, 0, "Create purchase requests & record stock receipts"],
    ["manager", "complaints", 1, 1, 1, 0, "Handle customer requests & escalate to admin"],
    ["manager", "tasks", 1, 1, 1, 0, "Assign packer tasks & view employee attendance"],
    ["employee", "tasks", 1, 0, 1, 0, "Start/complete assigned tasks & mark attendance"],
    ["employee", "complaints", 1, 0, 1, 0, "Handle assigned customer support requests"],
    ["employee", "suppliers", 0, 0, 0, 0, "Access supplier records"],
    ["delivery", "tasks", 0, 0, 0, 0, "Access employee tasks"],
    ["delivery", "complaints", 0, 0, 0, 0, "Access customer support requests"],
    ["delivery", "suppliers", 0, 0, 0, 0, "Access supplier records"],
  ];

  for (const row of fullMatrix) {
    insertPerm.run(uid(), ...row);
  }
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'employee', 'delivery', 'customer')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      default_address TEXT,
      latitude REAL,
      longitude REAL,
      total_orders INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      employee_code TEXT UNIQUE NOT NULL,
      department TEXT NOT NULL,
      role_type TEXT NOT NULL CHECK (role_type IN ('admin', 'manager', 'employee', 'delivery')),
      shift TEXT DEFAULT 'Day Shift (8 AM - 8 PM)',
      vehicle_info TEXT,
      is_available INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS roles_permissions (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL,
      module TEXT NOT NULL,
      can_view INTEGER NOT NULL DEFAULT 0,
      can_create INTEGER NOT NULL DEFAULT 0,
      can_edit INTEGER NOT NULL DEFAULT 0,
      can_delete INTEGER NOT NULL DEFAULT 0,
      description TEXT,
      UNIQUE(role, module)
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT,
      image_url TEXT NOT NULL,
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL CHECK (price >= 0),
      mrp REAL,
      unit TEXT NOT NULL,
      image_url TEXT NOT NULL,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id TEXT PRIMARY KEY,
      product_id TEXT UNIQUE NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      quantity_available INTEGER NOT NULL DEFAULT 0 CHECK (quantity_available >= 0),
      reorder_level INTEGER NOT NULL DEFAULT 10,
      warehouse_aisle TEXT DEFAULT 'A1',
      updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL,
      customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      delivery_lat REAL,
      delivery_lng REAL,
      delivery_instructions TEXT,
      subtotal REAL NOT NULL,
      delivery_charge REAL NOT NULL DEFAULT 0,
      discount_amount REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      promo_code TEXT,
      payment_method TEXT NOT NULL CHECK (payment_method IN ('upi', 'razorpay', 'cod')),
      payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
      order_status TEXT NOT NULL DEFAULT 'pending' CHECK (order_status IN ('pending', 'approved', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled')),
      assigned_employee_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      assigned_delivery_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      approved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      whatsapp_notified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      unit TEXT NOT NULL,
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      line_total REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      gateway TEXT NOT NULL,
      razorpay_order_id TEXT,
      razorpay_payment_id TEXT,
      razorpay_signature TEXT,
      upi_vpa TEXT,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      status TEXT NOT NULL DEFAULT 'created',
      verified_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS delivery_assignments (
      id TEXT PRIMARY KEY,
      order_id TEXT UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      delivery_staff_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'accepted', 'picked_up', 'out_for_delivery', 'delivered', 'failed')),
      pickup_notes TEXT,
      accepted_at TEXT,
      picked_up_at TEXT,
      out_for_delivery_at TEXT,
      delivered_at TEXT,
      proof_notes TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cab_bookings (
      id TEXT PRIMARY KEY,
      booking_code TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      pickup_location TEXT NOT NULL,
      destination TEXT NOT NULL,
      ride_type TEXT NOT NULL DEFAULT 'Sedan',
      estimated_fare REAL NOT NULL DEFAULT 250,
      status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'driver_assigned', 'in_progress', 'completed', 'cancelled')),
      driver_name TEXT,
      driver_phone TEXT,
      whatsapp_sent INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS offers (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'flat')),
      discount_value REAL NOT NULL,
      min_order_amount REAL NOT NULL DEFAULT 0,
      banner_badge TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS banners (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT,
      badge TEXT,
      cta_text TEXT NOT NULL DEFAULT 'Shop Now',
      cta_link TEXT NOT NULL DEFAULT '/products',
      image_url TEXT,
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      neighborhood TEXT NOT NULL,
      rating INTEGER NOT NULL DEFAULT 5,
      quote TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS whatsapp_logs (
      id TEXT PRIMARY KEY,
      recipient TEXT NOT NULL,
      context TEXT NOT NULL,
      message TEXT NOT NULL,
      mode TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      contact_person TEXT,
      phone TEXT NOT NULL,
      email TEXT,
      gstin TEXT,
      address TEXT,
      notes TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS stock_movements (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      supplier_id TEXT,
      movement_type TEXT NOT NULL,
      quantity_change INTEGER NOT NULL,
      unit_cost REAL NOT NULL DEFAULT 0,
      batch_no TEXT,
      expiry_date TEXT,
      notes TEXT,
      created_by TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id TEXT PRIMARY KEY,
      ticket_number TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      order_number TEXT,
      category TEXT NOT NULL DEFAULT 'order',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      resolution_notes TEXT,
      assigned_to TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS employee_tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      priority TEXT NOT NULL DEFAULT 'medium',
      due_time TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      assigned_to TEXT,
      created_by TEXT,
      remarks TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS attendance_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      action_type TEXT NOT NULL,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'logged',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS price_history (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      old_price REAL NOT NULL,
      new_price REAL NOT NULL,
      change_reason TEXT,
      changed_by TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      user_name TEXT NOT NULL,
      user_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity TEXT NOT NULL,
      details TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const addCol = (table: string, colDef: string) => {
    try {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${colDef};`);
    } catch {
      // Column already exists
    }
  };
  addCol("products", "sku TEXT");
  addCol("products", "brand TEXT");
  addCol("products", "subcategory TEXT");
  addCol("products", "hsn_code TEXT");
  addCol("products", "gst_rate REAL NOT NULL DEFAULT 0");
  addCol("products", "purchase_price REAL NOT NULL DEFAULT 0");
  addCol("products", "batch_no TEXT");
  addCol("products", "expiry_date TEXT");
  addCol("products", "specifications TEXT");
  addCol("customers", "is_blocked INTEGER NOT NULL DEFAULT 0");
  addCol("orders", "delivery_slot TEXT");
  addCol("orders", "gst_amount REAL NOT NULL DEFAULT 0");
  addCol("orders", "cancel_reason TEXT");
  addCol("orders", "order_source TEXT NOT NULL DEFAULT 'website'");
  addCol("offers", "starts_at TEXT");
  addCol("offers", "usage_limit INTEGER NOT NULL DEFAULT 0");
  addCol("offers", "used_count INTEGER NOT NULL DEFAULT 0");
  addCol("offers", "category_slug TEXT");
}

function seedIfEmpty(db: DatabaseSync) {
  const row = db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number };
  if (row && row.cnt > 0) return;

  const adminId = uid();
  const managerId = uid();
  const emp1Id = uid();
  const emp2Id = uid();
  const del1Id = uid();
  const del2Id = uid();
  const cust1UserId = uid();

  const insertUser = db.prepare(
    `INSERT INTO users (id, email, phone, full_name, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)`
  );
  insertUser.run(adminId, "admin@attips.in", "+918977355455", "Vikramaditya Rao", hashPassword("Admin@Attips2026!"), "admin");
  insertUser.run(managerId, "manager@attips.in", "+919849011223", "Meenakshi Iyer", hashPassword("Manager@Attips2026!"), "manager");
  insertUser.run(emp1Id, "employee@attips.in", "+919849033445", "Rohan Deshmukh", hashPassword("Employee@Attips2026!"), "employee");
  insertUser.run(emp2Id, "packer@attips.in", "+919849055667", "Ananya Sharma", hashPassword("Employee@Attips2026!"), "employee");
  insertUser.run(del1Id, "delivery@attips.in", "+919849077889", "Karthik Reddy", hashPassword("Delivery@Attips2026!"), "delivery");
  insertUser.run(del2Id, "rider2@attips.in", "+919849099001", "Syed Imran", hashPassword("Delivery@Attips2026!"), "delivery");
  insertUser.run(cust1UserId, "customer@attips.in", "+919000123456", "Priya Nair", hashPassword("Customer@2026!"), "customer");

  const insertStaff = db.prepare(
    `INSERT INTO staff (id, user_id, employee_code, department, role_type, shift, vehicle_info, is_available) VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
  );
  insertStaff.run(uid(), adminId, "ATP-ADM-01", "Executive", "admin", "All Hours", null);
  insertStaff.run(uid(), managerId, "ATP-MGR-01", "Store Operations", "manager", "Morning (7 AM - 4 PM)", null);
  insertStaff.run(uid(), emp1Id, "ATP-EMP-01", "Cold Storage & Produce", "employee", "Morning (6 AM - 3 PM)", null);
  insertStaff.run(uid(), emp2Id, "ATP-EMP-02", "Pantry & Packaging", "employee", "Evening (2 PM - 11 PM)", null);
  insertStaff.run(uid(), del1Id, "ATP-DEL-01", "Express Dispatch", "delivery", "Day Shift (8 AM - 8 PM)", "EV Scooter • TS09EV4521");
  insertStaff.run(uid(), del2Id, "ATP-DEL-02", "Chilled Van Fleet", "delivery", "Evening (12 PM - 11 PM)", "Refrigerated Van • TS09FC8810");

  const cust1Id = uid();
  const cust2Id = uid();
  const insertCustomer = db.prepare(
    `INSERT INTO customers (id, user_id, name, phone, email, default_address, latitude, longitude, total_orders) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertCustomer.run(
    cust1Id,
    cust1UserId,
    "Priya Nair",
    "+919000123456",
    "customer@attips.in",
    "Villa 18, Road No. 45, Jubilee Hills, Hyderabad 500033",
    17.4326,
    78.4071,
    3
  );
  insertCustomer.run(
    cust2Id,
    null,
    "Siddharth Kapoor",
    "+919885012345",
    "siddharth.k@example.com",
    "Apt 602, My Home Bhooja, Madhapur, Hyderabad 500081",
    17.4399,
    78.3816,
    2
  );

  // Roles & Permissions matrix
  const insertPerm = db.prepare(
    `INSERT INTO roles_permissions (id, role, module, can_view, can_create, can_edit, can_delete, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const permMatrix: Array<[string, string, number, number, number, number, string]> = [
    ["admin", "analytics", 1, 1, 1, 1, "Full revenue reports & business telemetry"],
    ["admin", "products", 1, 1, 1, 1, "Create, edit, price, and delete products"],
    ["admin", "categories", 1, 1, 1, 1, "Create, edit, and delete shopping categories"],
    ["admin", "orders", 1, 1, 1, 1, "Approve, cancel, assign, and manage all orders"],
    ["admin", "staff", 1, 1, 1, 1, "Manage managers, employees, delivery & permissions"],
    ["admin", "settings", 1, 1, 1, 1, "WhatsApp number, delivery fee, banners & store settings"],
    ["manager", "analytics", 1, 0, 0, 0, "View daily sales & operational reports"],
    ["manager", "products", 1, 0, 1, 0, "Manage product availability and inventory levels"],
    ["manager", "orders", 1, 0, 1, 0, "Approve orders and assign employees & riders"],
    ["manager", "staff", 1, 0, 0, 0, "Monitor employee and delivery assignments"],
    ["manager", "settings", 0, 0, 0, 0, "Restricted from sensitive store settings"],
    ["employee", "orders", 1, 0, 1, 0, "View assigned orders and update prep status"],
    ["employee", "inventory", 1, 0, 1, 0, "Check availability and update stock quantities"],
    ["delivery", "deliveries", 1, 0, 1, 0, "Accept & update delivery progress with Google Maps"],
  ];
  for (const p of permMatrix) {
    insertPerm.run(uid(), ...p);
  }

  // Categories
  const catGeneral = uid();
  const catVeg = uid();
  const catGroc = uid();
  const catMeat = uid();

  const insertCat = db.prepare(
    `INSERT INTO categories (id, name, slug, description, image_url, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)`
  );
  insertCat.run(catGeneral, "General Store", "general-store", "Curated everyday home care, personal wellness, and brass & linen essentials.", "/assets/cat-general.jpg", 1);
  insertCat.run(catVeg, "Vegetables", "vegetables", "Morning-harvested heirloom produce, leafy greens, and organic farm roots.", "/assets/cat-vegetables.jpg", 2);
  insertCat.run(catGroc, "Groceries", "groceries", "Aged basmati, cold-pressed oils, A2 cultured ghee, and single-origin spices.", "/assets/cat-groceries.jpg", 3);
  insertCat.run(catMeat, "Meat", "meat", "Antibiotic-free poultry, pasture-raised mutton, and wild-caught coastal seafood.", "/assets/cat-meat.jpg", 4);

  // 24 Realistic Products
  const insertProd = db.prepare(
    `INSERT INTO products (id, category_id, name, slug, description, price, mrp, unit, image_url, is_featured, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
  );
  const insertInv = db.prepare(
    `INSERT INTO inventory (id, product_id, quantity_available, reorder_level, warehouse_aisle, updated_by) VALUES (?, ?, ?, ?, ?, ?)`
  );

  const productsSeed: Array<{
    cat: string;
    name: string;
    slug: string;
    desc: string;
    price: number;
    mrp: number;
    unit: string;
    img: string;
    featured: number;
    stock: number;
    aisle: string;
  }> = [
    // General Store
    {
      cat: catGeneral,
      name: "Cold-Pressed Virgin Coconut Oil",
      slug: "cold-pressed-virgin-coconut-oil",
      desc: "Single-estate Kerala coconut oil extracted without heat, ideal for cooking, baby care, and daily wellness.",
      price: 420,
      mrp: 495,
      unit: "1 litre",
      img: "/assets/prod-coconut-oil.svg",
      featured: 1,
      stock: 46,
      aisle: "G1",
    },
    {
      cat: catGeneral,
      name: "Artisan Vetiver & Sandalwood Soap Trio",
      slug: "artisan-vetiver-sandalwood-soap-trio",
      desc: "Hand-cured botanical glycerin bathing bars enriched with Mysore sandalwood and wild vetiver root.",
      price: 360,
      mrp: 420,
      unit: "3 pieces",
      img: "/assets/prod-soap-trio.svg",
      featured: 0,
      stock: 34,
      aisle: "G2",
    },
    {
      cat: catGeneral,
      name: "Organic Bamboo Toothbrush Quartet",
      slug: "organic-bamboo-toothbrush-quartet",
      desc: "Biodegradable Moso bamboo handles with charcoal-infused soft bristles for gentle daily oral care.",
      price: 240,
      mrp: 299,
      unit: "4 pieces",
      img: "/assets/prod-bamboo-brush.svg",
      featured: 0,
      stock: 60,
      aisle: "G2",
    },
    {
      cat: catGeneral,
      name: "Pure Bhimseni Camphor & Brass Diya Set",
      slug: "bhimseni-camphor-brass-diya-set",
      desc: "Hand-cast solid brass oil lamp paired with aromatic crystalline Bhimseni camphor for daily rituals.",
      price: 540,
      mrp: 650,
      unit: "1 packet",
      img: "/assets/prod-brass-diya.svg",
      featured: 1,
      stock: 22,
      aisle: "G3",
    },
    {
      cat: catGeneral,
      name: "Citrus & Neem Dishwash Concentrate",
      slug: "citrus-neem-dishwash-concentrate",
      desc: "Plant-derived grease-cutting formula gentle on hands and safe for infant utensils.",
      price: 215,
      mrp: 260,
      unit: "500 ml",
      img: "/assets/prod-dishwash.svg",
      featured: 0,
      stock: 52,
      aisle: "G4",
    },
    {
      cat: catGeneral,
      name: "Waffle-Weave Organic Cotton Kitchen Towels",
      slug: "waffle-weave-cotton-kitchen-towels",
      desc: "Ultra-absorbent unbleached combed cotton towels in warm ivory and forest green trim.",
      price: 490,
      mrp: 580,
      unit: "3 pieces",
      img: "/assets/prod-kitchen-towels.svg",
      featured: 0,
      stock: 28,
      aisle: "G5",
    },

    // Vegetables
    {
      cat: catVeg,
      name: "Heirloom Vine-Ripened Tomatoes",
      slug: "heirloom-vine-ripened-tomatoes",
      desc: "Sun-ripened red tomatoes harvested before dawn from local polyhouse farms for rich acidity and sweetness.",
      price: 68,
      mrp: 85,
      unit: "1 kg",
      img: "/assets/prod-tomatoes.svg",
      featured: 1,
      stock: 85,
      aisle: "V1",
    },
    {
      cat: catVeg,
      name: "Hydroponic Baby Spinach",
      slug: "hydroponic-baby-spinach",
      desc: "Triple-washed tender palak leaves grown residue-free, crisp and ready for salads or sautés.",
      price: 55,
      mrp: 70,
      unit: "250 g",
      img: "/assets/prod-spinach.svg",
      featured: 1,
      stock: 40,
      aisle: "V1",
    },
    {
      cat: catVeg,
      name: "Nashik Organic Red Onions",
      slug: "nashik-organic-red-onions",
      desc: "Firm, aromatic crimson onions cured naturally for crisp texture and deep caramelized flavour.",
      price: 62,
      mrp: 78,
      unit: "1 kg",
      img: "/assets/prod-onions.svg",
      featured: 0,
      stock: 110,
      aisle: "V2",
    },
    {
      cat: catVeg,
      name: "Crispy English Greenhouse Cucumbers",
      slug: "english-greenhouse-cucumbers",
      desc: "Thin-skinned, seedless crunch cucumbers harvested at peak hydration.",
      price: 75,
      mrp: 95,
      unit: "500 g",
      img: "/assets/prod-cucumbers.svg",
      featured: 0,
      stock: 44,
      aisle: "V2",
    },
    {
      cat: catVeg,
      name: "Indore Creamy Gold Potatoes",
      slug: "indore-creamy-gold-potatoes",
      desc: "Low-moisture, velvety potatoes perfect for roasting, curries, and crisp home fries.",
      price: 52,
      mrp: 65,
      unit: "1 kg",
      img: "/assets/prod-potatoes.svg",
      featured: 0,
      stock: 95,
      aisle: "V3",
    },
    {
      cat: catVeg,
      name: "Fresh Coriander & Mint Duo",
      slug: "fresh-coriander-mint-duo",
      desc: "Fragrant garden-cut dhania and pudina bundles kept mist-chilled from farm to doorstep.",
      price: 35,
      mrp: 45,
      unit: "1 bunch",
      img: "/assets/prod-herbs.svg",
      featured: 0,
      stock: 64,
      aisle: "V1",
    },

    // Groceries
    {
      cat: catGroc,
      name: "24-Month Aged Himalayan Basmati Rice",
      slug: "aged-himalayan-basmati-rice",
      desc: "Extra-long slender grains aged two harvests in foothills warehouses for unmatched aroma and fluffiness.",
      price: 745,
      mrp: 860,
      unit: "5 kg",
      img: "/assets/prod-basmati.svg",
      featured: 1,
      stock: 38,
      aisle: "P1",
    },
    {
      cat: catGroc,
      name: "Bilona Gir Cow A2 Cultured Ghee",
      slug: "bilona-gir-cow-a2-ghee",
      desc: "Small-batch hand-churned A2 ghee from free-grazing Gir cows with nutty golden granules.",
      price: 980,
      mrp: 1150,
      unit: "500 ml",
      img: "/assets/prod-ghee.svg",
      featured: 1,
      stock: 29,
      aisle: "P2",
    },
    {
      cat: catGroc,
      name: "Stone-Ground MP Sharbati Wheat Atta",
      slug: "stone-ground-sharbati-wheat-atta",
      desc: "Chakki-fresh whole grain flour milled daily for cloud-soft phulkas that stay tender for hours.",
      price: 340,
      mrp: 390,
      unit: "5 kg",
      img: "/assets/prod-atta.svg",
      featured: 0,
      stock: 55,
      aisle: "P1",
    },
    {
      cat: catGroc,
      name: "Single-Origin Malabar Tellicherry Pepper",
      slug: "malabar-tellicherry-black-pepper",
      desc: "Bold late-harvest peppercorns rich in piperine oils, packed in an airtight UV-safe glass jar.",
      price: 265,
      mrp: 310,
      unit: "100 g",
      img: "/assets/prod-pepper.svg",
      featured: 0,
      stock: 42,
      aisle: "P3",
    },
    {
      cat: catGroc,
      name: "Unfiltered Kashmiri Acacia Saffron Honey",
      slug: "kashmiri-acacia-saffron-honey",
      desc: "Raw mountain acacia honey delicately infused with Grade-1 Pampore saffron strands.",
      price: 590,
      mrp: 680,
      unit: "250 g",
      img: "/assets/prod-honey.svg",
      featured: 1,
      stock: 31,
      aisle: "P3",
    },
    {
      cat: catGroc,
      name: "Wood-Pressed Groundnut Cooking Oil",
      slug: "wood-pressed-groundnut-oil",
      desc: "Kachi ghani cold-pressed peanut oil with high smoke point and delicate roasted aroma.",
      price: 385,
      mrp: 440,
      unit: "1 litre",
      img: "/assets/prod-groundnut-oil.svg",
      featured: 0,
      stock: 47,
      aisle: "P2",
    },

    // Meat
    {
      cat: catMeat,
      name: "Antibiotic-Free Chicken Curry Cut",
      slug: "antibiotic-free-chicken-curry-cut",
      desc: "Skinless, juicy bone-in cuts chilled at 0–4°C and vacuum-sealed within 4 hours of processing.",
      price: 265,
      mrp: 310,
      unit: "500 g",
      img: "/assets/prod-chicken.svg",
      featured: 1,
      stock: 35,
      aisle: "M1",
    },
    {
      cat: catMeat,
      name: "Pasture-Raised Tender Mutton Boneless",
      slug: "pasture-raised-mutton-boneless",
      desc: "Prime goat shoulder and leg cubes trimmed cleanly by master butchers for slow-braised biryanis.",
      price: 640,
      mrp: 720,
      unit: "500 g",
      img: "/assets/prod-mutton.svg",
      featured: 1,
      stock: 18,
      aisle: "M1",
    },
    {
      cat: catMeat,
      name: "Wild-Caught Coastal King Prawns (Deveined)",
      slug: "wild-caught-king-prawns",
      desc: "Sweet, firm jumbo prawns cleaned, tail-on deveined, and packed on crushed ice.",
      price: 520,
      mrp: 610,
      unit: "500 g",
      img: "/assets/prod-prawns.svg",
      featured: 0,
      stock: 20,
      aisle: "M2",
    },
    {
      cat: catMeat,
      name: "Free-Range Brown Country Eggs",
      slug: "free-range-brown-country-eggs",
      desc: "Deep amber-yolk eggs from cage-free hens fed natural herbs and grains.",
      price: 165,
      mrp: 195,
      unit: "12 pieces",
      img: "/assets/prod-eggs.svg",
      featured: 0,
      stock: 64,
      aisle: "M3",
    },
    {
      cat: catMeat,
      name: "Freshwater Rohu Center-Cut Steaks",
      slug: "freshwater-rohu-steaks",
      desc: "Evenly portioned Bengali-cut freshwater rohu steaks ready for mustard curry or pan-fry.",
      price: 290,
      mrp: 340,
      unit: "500 g",
      img: "/assets/prod-fish.svg",
      featured: 0,
      stock: 24,
      aisle: "M2",
    },
    {
      cat: catMeat,
      name: "Herb & Garlic Artisan Chicken Breast Fillets",
      slug: "herb-garlic-chicken-breast",
      desc: "Lean high-protein chicken fillets marinated in cold-pressed olive oil, rosemary, and roasted garlic.",
      price: 325,
      mrp: 380,
      unit: "500 g",
      img: "/assets/prod-chicken-fillet.svg",
      featured: 0,
      stock: 26,
      aisle: "M1",
    },
  ];

  const productMap = new Map<string, { id: string; name: string; unit: string; price: number }>();
  for (const p of productsSeed) {
    const pid = uid();
    insertProd.run(pid, p.cat, p.name, p.slug, p.desc, p.price, p.mrp, p.unit, p.img, p.featured);
    insertInv.run(uid(), pid, p.stock, 10, p.aisle, adminId);
    productMap.set(p.slug, { id: pid, name: p.name, unit: p.unit, price: p.price });
  }

  // Offers
  const insertOffer = db.prepare(
    `INSERT INTO offers (id, code, title, description, discount_type, discount_value, min_order_amount, banner_badge, is_active, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
  );
  insertOffer.run(uid(), "ATTIPS10", "10% Off Your First Basket", "Enjoy 10% instant savings across groceries, produce, and meats.", "percent", 10, 299, "WELCOME10", "2026-12-31T23:59:59Z");
  insertOffer.run(uid(), "FRESH50", "Flat ₹50 Off Fresh Produce", "Save ₹50 on orders above ₹499 with complimentary express delivery.", "flat", 50, 499, "FRESH DEAL", "2026-12-31T23:59:59Z");
  insertOffer.run(uid(), "GOLD15", "15% Champagne Privilege", "Save 15% on curated pantry & butcher orders above ₹1,499.", "percent", 15, 1499, "VIP GOLD", "2026-12-31T23:59:59Z");

  // Banners
  const insertBanner = db.prepare(
    `INSERT INTO banners (id, title, subtitle, badge, cta_text, cta_link, image_url, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
  );
  insertBanner.run(
    uid(),
    "Dawn-Harvested Produce & Artisanal Pantry",
    "Curated everyday essentials, farm vegetables, heritage staples, and cold-chain meats delivered in 45 minutes.",
    "SEASONAL HARVEST",
    "Explore Collection",
    "/products",
    "/assets/hero-harvest.jpg",
    1
  );
  insertBanner.run(
    uid(),
    "Everyday Essentials Delivered Fresh",
    "Browse vegetables, groceries, meats & home care and confirm your order directly on WhatsApp.",
    "ATTIPS EXPRESS",
    "Shop Now",
    "/categories",
    "/assets/cat-groceries.jpg",
    2
  );
  insertBanner.run(
    uid(),
    "Chauffeur Cabs on Standby",
    "Book point-to-point sedans, family SUVs, or airport transfers directly from ATTIPS Services.",
    "ATTIPS MOBILITY",
    "Book a Cab",
    "/services",
    "/assets/hero-cab.jpg",
    3
  );

  // Testimonials
  const insertTest = db.prepare(
    `INSERT INTO testimonials (id, customer_name, neighborhood, rating, quote, is_active) VALUES (?, ?, ?, ?, ?, 1)`
  );
  insertTest.run(uid(), "Dr. Kavita Menon", "Jubilee Hills", 5, "The A2 Bilona ghee and heirloom tomatoes arrive fresher than any supermarket in the city. Ordering on WhatsApp takes ten seconds.");
  insertTest.run(uid(), "Arjun & Rhea Malhotra", "Banjara Hills", 5, "ATTIPS replaced three separate apps for us—morning vegetables, antibiotic-free meats, and even reliable airport cabs.");
  insertTest.run(uid(), "Farhan Qureshi", "Madhapur", 5, "Live order tracking from kitchen prep to rider dispatch gives complete peace of mind. Truly luxury service for everyday needs.");
  insertTest.run(uid(), "Lakshmi Narayanan", "Film Nagar", 5, "Immaculate packaging, exact weights, and polite delivery partners every single time.");

  // Store Settings
  const insertSetting = db.prepare(
    `INSERT INTO store_settings (key, value, updated_by) VALUES (?, ?, ?)`
  );
  const settings: Array<[string, string]> = [
    ["store_name", "attips"],
    ["tagline", "Everything at Your Fingertips."],
    ["whatsapp_number", "917780339449"],
    ["whatsapp_display", "+91 7780339449"],
    ["secondary_phone", "+91 7780339559"],
    ["min_order_amount", "0"],
    ["serviceable_areas", "Usha Bala Nagar, Bus Stand Rd, Nuzividu, Vijayawada, Andhra Pradesh 521201"],
    ["maintenance_mode", "false"],
    ["terms_text", "All orders placed on attips are confirmed via WhatsApp with real-time stock verification prior to dispatch."],
    ["privacy_text", "attips collects your name, phone number, and delivery address solely to fulfill grocery orders, support requests, and local cab bookings. Contact attipsproducts@gmail.com for account or data deletion."],
    ["delivery_charge", "40"],
    ["free_delivery_threshold", "499"],
    ["upi_id", "attips@icici"],
    ["store_address", "Ground Floor, Bus Stand Rd, Usha Bala Nagar, Nuzividu, Andhra Pradesh 521201"],
    ["store_email", "attipsproducts@gmail.com"],
    ["store_hours", ""],
    ["hero_title", "Everyday Elegance, Delivered at Dawn."],
    ["hero_subtitle", "From farm-crisp vegetables, aged basmati, and cold-chain meats to on-demand chauffeur cabs—ATTIPS brings curated daily living to your fingertips."],
    ["about_text", "Founded on the promise of Everything at Your Fingertips, ATTIPS unites neighborhood trust with boutique quality. Every vegetable crate is inspected at 5 AM, every meat cut travels in temperature-controlled pouches, and every local cab ride is vetted by our concierge desk."],
  ];
  for (const [k, v] of settings) {
    insertSetting.run(k, v, adminId);
  }

  // Sample Orders across statuses
  const insertOrder = db.prepare(`
    INSERT INTO orders (
      id, order_number, customer_id, user_id, customer_name, customer_phone,
      delivery_address, delivery_lat, delivery_lng, delivery_instructions,
      subtotal, delivery_charge, discount_amount, total_amount, promo_code,
      payment_method, payment_status, order_status,
      assigned_employee_id, assigned_delivery_id, approved_by, whatsapp_notified, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  const insertItem = db.prepare(`
    INSERT INTO order_items (id, order_id, product_id, product_name, unit, unit_price, quantity, line_total)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertPayment = db.prepare(`
    INSERT INTO payments (id, order_id, gateway, razorpay_order_id, razorpay_payment_id, upi_vpa, amount, status, verified_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertDeliv = db.prepare(`
    INSERT INTO delivery_assignments (id, order_id, delivery_staff_id, status, pickup_notes, accepted_at, picked_up_at, out_for_delivery_at, delivered_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const pBasmati = productMap.get("aged-himalayan-basmati-rice")!;
  const pGhee = productMap.get("bilona-gir-cow-a2-ghee")!;
  const pTomato = productMap.get("heirloom-vine-ripened-tomatoes")!;
  const pChicken = productMap.get("antibiotic-free-chicken-curry-cut")!;
  const pCoco = productMap.get("cold-pressed-virgin-coconut-oil")!;
  const pMutton = productMap.get("pasture-raised-mutton-boneless")!;

  // Order 1: Delivered (earlier this week)
  const o1 = uid();
  insertOrder.run(
    o1, "ATP-2026-1001", cust1Id, cust1UserId, "Priya Nair", "+919000123456",
    "Villa 18, Road No. 45, Jubilee Hills, Hyderabad 500033", 17.4326, 78.4071, "Leave with security if bell unanswered",
    1725, 0, 172.5, 1552.5, "ATTIPS10",
    "razorpay", "paid", "delivered",
    emp1Id, del1Id, managerId, "2026-11-25 09:15:00"
  );
  insertItem.run(uid(), o1, pBasmati.id, pBasmati.name, pBasmati.unit, pBasmati.price, 1, pBasmati.price);
  insertItem.run(uid(), o1, pGhee.id, pGhee.name, pGhee.unit, pGhee.price, 1, pGhee.price);
  insertPayment.run(uid(), o1, "razorpay", "order_rzp_1001", "pay_rzp_1001", null, 1552.5, "captured", "2026-11-25 09:15:30");
  insertDeliv.run(uid(), o1, del1Id, "delivered", "Cold pouch included", "2026-11-25 09:22:00", "2026-11-25 09:30:00", "2026-11-25 09:35:00", "2026-11-25 09:52:00");

  // Order 2: Out for delivery (today)
  const o2 = uid();
  insertOrder.run(
    o2, "ATP-2026-1002", cust2Id, null, "Siddharth Kapoor", "+919885012345",
    "Apt 602, My Home Bhooja, Madhapur, Hyderabad 500081", 17.4399, 78.3816, "Call on arrival at Gate 2",
    905, 0, 50, 855, "FRESH50",
    "upi", "paid", "out_for_delivery",
    emp1Id, del1Id, managerId, "2026-11-27 16:40:00"
  );
  insertItem.run(uid(), o2, pMutton.id, pMutton.name, pMutton.unit, pMutton.price, 1, pMutton.price);
  insertItem.run(uid(), o2, pChicken.id, pChicken.name, pChicken.unit, pChicken.price, 1, pChicken.price);
  insertPayment.run(uid(), o2, "upi", null, "upi_ref_981234", "siddharth@okaxis", 855, "captured", "2026-11-27 16:41:00");
  insertDeliv.run(uid(), o2, del1Id, "out_for_delivery", "Keep chilled pack upright", "2026-11-27 16:50:00", "2026-11-27 17:02:00", "2026-11-27 17:05:00", null);

  // Order 3: Preparing (assigned to employee)
  const o3 = uid();
  insertOrder.run(
    o3, "ATP-2026-1003", cust1Id, cust1UserId, "Priya Nair", "+919000123456",
    "Villa 18, Road No. 45, Jubilee Hills, Hyderabad 500033", 17.4326, 78.4071, "Select firm tomatoes please",
    556, 0, 0, 556, null,
    "cod", "pending", "preparing",
    emp1Id, null, managerId, "2026-11-27 18:10:00"
  );
  insertItem.run(uid(), o3, pCoco.id, pCoco.name, pCoco.unit, pCoco.price, 1, pCoco.price);
  insertItem.run(uid(), o3, pTomato.id, pTomato.name, pTomato.unit, pTomato.price, 2, pTomato.price * 2);

  // Order 4: Pending approval (new order today)
  const o4 = uid();
  insertOrder.run(
    o4, "ATP-2026-1004", null, null, "Neha Reddy", "+919701144556",
    "Plot 88, Kavuri Hills, Madhapur, Hyderabad 500033", 17.4412, 78.3965, "Ring brass doorbell twice",
    745, 0, 0, 745, null,
    "upi", "paid", "pending",
    null, null, null, "2026-11-27 19:20:00"
  );
  insertItem.run(uid(), o4, pBasmati.id, pBasmati.name, pBasmati.unit, pBasmati.price, 1, pBasmati.price);
  insertPayment.run(uid(), o4, "upi", null, "upi_ref_448811", "neha@ybl", 745, "captured", "2026-11-27 19:20:10");

  // Sample Cab Bookings
  const insertCab = db.prepare(`
    INSERT INTO cab_bookings (id, booking_code, customer_name, customer_phone, pickup_location, destination, ride_type, estimated_fare, status, driver_name, driver_phone, whatsapp_sent, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  insertCab.run(uid(), "CAB-401", "Priya Nair", "+919000123456", "Road No. 45, Jubilee Hills", "RGIA Shamshabad Airport", "Luxury Sedan", 1150, "driver_assigned", "Ramesh Goud", "+919848055112", "2 cabin bags");
  insertCab.run(uid(), "CAB-402", "Devansh Verma", "+919123456789", "HITEC City Mindspace", "Banjara Hills Road No. 12", "Executive SUV", 520, "requested", null, null, "Need AC at pickup");
}
