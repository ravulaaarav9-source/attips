import crypto from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { getDb as getSqliteDb } from "./db";

export function uid(): string {
  return crypto.randomUUID();
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(val: string): boolean {
  return UUID_RE.test(val.trim());
}

declare global {
  // eslint-disable-next-line no-var
  var __attipsPgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __attipsPgErpReady: Promise<void> | undefined;
}

export type SqlValue = string | number | boolean | null | undefined;

export function isPostgresMode(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function getPgPool(): Pool {
  if (!globalThis.__attipsPgPool) {
    // Dynamic require so local SQLite/Edge builds stay clean
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pool } = require("pg") as typeof import("pg");
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 15,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 8000,
      keepAlive: true,
    });
    globalThis.__attipsPgPool = pool;
  }
  return globalThis.__attipsPgPool;
}

const configuredClients = new WeakSet<PoolClient>();

async function ensurePgErpSchema(pool: Pool): Promise<void> {
  if (globalThis.__attipsPgErpReady) return globalThis.__attipsPgErpReady;
  globalThis.__attipsPgErpReady = (async () => {
    const client = await pool.connect();
    try {
      await client.query("SET search_path TO attips, public");
      await client.query(`
        ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS sku TEXT;
        ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS brand TEXT;
        ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS subcategory TEXT;
        ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS hsn_code TEXT;
        ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS gst_rate NUMERIC(5,2) NOT NULL DEFAULT 0;
        ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS purchase_price NUMERIC(10,2) NOT NULL DEFAULT 0;
        ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS batch_no TEXT;
        ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS expiry_date TEXT;
        ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS specifications TEXT;

        ALTER TABLE attips.customers ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT FALSE;

        ALTER TABLE attips.orders ADD COLUMN IF NOT EXISTS delivery_slot TEXT;
        ALTER TABLE attips.orders ADD COLUMN IF NOT EXISTS gst_amount NUMERIC(10,2) NOT NULL DEFAULT 0;
        ALTER TABLE attips.orders ADD COLUMN IF NOT EXISTS cancel_reason TEXT;
        ALTER TABLE attips.orders ADD COLUMN IF NOT EXISTS order_source TEXT NOT NULL DEFAULT 'website';

        ALTER TABLE attips.offers ADD COLUMN IF NOT EXISTS starts_at TIMESTAMPTZ;
        ALTER TABLE attips.offers ADD COLUMN IF NOT EXISTS usage_limit INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE attips.offers ADD COLUMN IF NOT EXISTS used_count INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE attips.offers ADD COLUMN IF NOT EXISTS category_slug TEXT;

        CREATE TABLE IF NOT EXISTS attips.suppliers (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name TEXT NOT NULL,
          contact_person TEXT,
          phone TEXT NOT NULL,
          email TEXT,
          gstin TEXT,
          address TEXT,
          notes TEXT,
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS attips.stock_movements (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          product_id UUID NOT NULL REFERENCES attips.products(id) ON DELETE CASCADE,
          product_name TEXT NOT NULL,
          supplier_id UUID REFERENCES attips.suppliers(id) ON DELETE SET NULL,
          movement_type TEXT NOT NULL CHECK (movement_type IN ('in', 'out', 'damaged', 'wasted', 'adjustment')),
          quantity_change INTEGER NOT NULL,
          unit_cost NUMERIC(10,2) NOT NULL DEFAULT 0,
          batch_no TEXT,
          expiry_date TEXT,
          notes TEXT,
          created_by UUID REFERENCES attips.users(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS attips.complaints (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          ticket_number TEXT UNIQUE NOT NULL,
          customer_name TEXT NOT NULL,
          customer_phone TEXT NOT NULL,
          order_number TEXT,
          category TEXT NOT NULL DEFAULT 'order',
          message TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'open',
          resolution_notes TEXT,
          assigned_to UUID REFERENCES attips.users(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS attips.employee_tasks (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          title TEXT NOT NULL,
          description TEXT,
          priority TEXT NOT NULL DEFAULT 'medium',
          due_time TEXT,
          status TEXT NOT NULL DEFAULT 'pending',
          assigned_to UUID REFERENCES attips.users(id) ON DELETE SET NULL,
          created_by UUID REFERENCES attips.users(id) ON DELETE SET NULL,
          remarks TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS attips.attendance_logs (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES attips.users(id) ON DELETE CASCADE,
          user_name TEXT NOT NULL,
          action_type TEXT NOT NULL,
          notes TEXT,
          status TEXT NOT NULL DEFAULT 'logged',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS attips.price_history (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          product_id UUID NOT NULL REFERENCES attips.products(id) ON DELETE CASCADE,
          product_name TEXT NOT NULL,
          old_price NUMERIC(10,2) NOT NULL,
          new_price NUMERIC(10,2) NOT NULL,
          change_reason TEXT,
          changed_by UUID REFERENCES attips.users(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS attips.audit_logs (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID REFERENCES attips.users(id) ON DELETE SET NULL,
          user_name TEXT NOT NULL,
          user_role TEXT NOT NULL,
          action TEXT NOT NULL,
          entity TEXT NOT NULL,
          details TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        ALTER TABLE attips.suppliers ENABLE ROW LEVEL SECURITY;
        ALTER TABLE attips.stock_movements ENABLE ROW LEVEL SECURITY;
        ALTER TABLE attips.complaints ENABLE ROW LEVEL SECURITY;
        ALTER TABLE attips.employee_tasks ENABLE ROW LEVEL SECURITY;
        ALTER TABLE attips.attendance_logs ENABLE ROW LEVEL SECURITY;
        ALTER TABLE attips.price_history ENABLE ROW LEVEL SECURITY;
        ALTER TABLE attips.audit_logs ENABLE ROW LEVEL SECURITY;

        INSERT INTO attips.store_settings (key, value) VALUES
          ('store_name', 'attips'),
          ('whatsapp_number', '917780339449'),
          ('whatsapp_display', '+91 7780339449'),
          ('secondary_phone', '+91 7780339559'),
          ('store_address', 'Ground Floor, Bus Stand Rd, Usha Bala Nagar, Nuzividu, Andhra Pradesh 521201'),
          ('min_order_amount', '0'),
          ('serviceable_areas', 'Usha Bala Nagar, Bus Stand Rd, Nuzividu, Vijayawada, Andhra Pradesh 521201'),
          ('maintenance_mode', 'false'),
          ('terms_text', 'All orders placed on attips are confirmed via WhatsApp with real-time stock verification prior to dispatch.'),
          ('privacy_text', 'attips collects your name, phone number, and delivery address solely to fulfill grocery orders, support requests, and local cab bookings. Contact attipsproducts@gmail.com for account or data deletion.')
        ON CONFLICT (key) DO NOTHING;

        UPDATE attips.store_settings SET value = '917780339449' WHERE key = 'whatsapp_number' AND value IN ('918977355455', '917780339449');
        UPDATE attips.store_settings SET value = '+91 7780339449' WHERE key = 'whatsapp_display' AND value IN ('+91 89773 55455', '+91 77803 39449');
        UPDATE attips.store_settings SET value = '+91 7780339559' WHERE key = 'secondary_phone' AND value IN ('+91 77803 39559');
        UPDATE attips.store_settings SET value = 'Ground Floor, Bus Stand Rd, Usha Bala Nagar, Nuzividu, Andhra Pradesh 521201' WHERE key = 'store_address' AND (value = '' OR value = 'Vijayawada, AP' OR value ILIKE '%Hyderabad%' OR value ILIKE '%Jubilee Hills%');
        UPDATE attips.store_settings SET value = 'Usha Bala Nagar, Bus Stand Rd, Nuzividu, Vijayawada, Andhra Pradesh 521201' WHERE key = 'serviceable_areas' AND (value ILIKE '%Jubilee Hills%' OR value ILIKE '%Benz Circle%');

        UPDATE attips.products
        SET sku = COALESCE(sku, 'ATP-' || UPPER(SUBSTRING(REPLACE(id::text, '-', ''), 1, 6))),
            brand = COALESCE(brand, 'attips Select'),
            purchase_price = CASE WHEN purchase_price = 0 THEN ROUND((price * 0.78)::numeric, 2) ELSE purchase_price END,
            gst_rate = CASE WHEN gst_rate = 0 THEN 5 ELSE gst_rate END;

        INSERT INTO attips.suppliers (id, name, contact_person, phone, email, gstin, address, notes) VALUES
          ('11111111-1111-4111-8111-111111111101', 'Deccan Fresh Farms Co-op', 'Srinivas Rao', '+91 98480 11223', 'farms@deccanfresh.in', '36AAACD1234F1Z5', 'Bowenpally Agri Market, Hyderabad', 'Daily dawn vegetable supply'),
          ('11111111-1111-4111-8111-111111111102', 'Heritage Staples & Oils Pvt Ltd', 'Kavitha Reddy', '+91 98480 44556', 'dispatch@heritagestaples.in', '36AABCH5678K1Z2', 'Begum Bazar, Hyderabad', 'Aged basmati, cold-pressed oils & A2 ghee'),
          ('11111111-1111-4111-8111-111111111103', 'Telangana Cold-Chain Meats', 'Imran Khan', '+91 98480 77889', 'orders@tgcoldchain.in', '36AAACT9012L1Z8', 'Gachibowli Processing Hub, Hyderabad', 'Chilled poultry, mutton & coastal prawns')
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO attips.roles_permissions (id, role, module, can_view, can_create, can_edit, can_delete, description) VALUES
          (gen_random_uuid(), 'admin', 'suppliers', TRUE, TRUE, TRUE, TRUE, 'Manage suppliers, purchase orders & stock entries'),
          (gen_random_uuid(), 'admin', 'complaints', TRUE, TRUE, TRUE, TRUE, 'Resolve customer requests & complaints'),
          (gen_random_uuid(), 'admin', 'tasks', TRUE, TRUE, TRUE, TRUE, 'Assign & monitor employee tasks & attendance'),
          (gen_random_uuid(), 'manager', 'suppliers', TRUE, TRUE, TRUE, FALSE, 'Create purchase requests & record stock receipts'),
          (gen_random_uuid(), 'manager', 'complaints', TRUE, TRUE, TRUE, FALSE, 'Handle customer requests & escalate to admin'),
          (gen_random_uuid(), 'manager', 'tasks', TRUE, TRUE, TRUE, FALSE, 'Assign packer tasks & view employee attendance'),
          (gen_random_uuid(), 'employee', 'tasks', TRUE, FALSE, TRUE, FALSE, 'Start/complete assigned tasks & mark attendance'),
          (gen_random_uuid(), 'employee', 'complaints', TRUE, FALSE, TRUE, FALSE, 'Handle assigned customer support requests'),
          (gen_random_uuid(), 'employee', 'suppliers', FALSE, FALSE, FALSE, FALSE, 'Access supplier records'),
          (gen_random_uuid(), 'delivery', 'tasks', FALSE, FALSE, FALSE, FALSE, 'Access employee tasks'),
          (gen_random_uuid(), 'delivery', 'complaints', FALSE, FALSE, FALSE, FALSE, 'Access customer support requests'),
          (gen_random_uuid(), 'delivery', 'suppliers', FALSE, FALSE, FALSE, FALSE, 'Access supplier records')
        ON CONFLICT (role, module) DO NOTHING;
      `);
    } catch {
      globalThis.__attipsPgErpReady = undefined;
    } finally {
      client.release();
    }
  })();
  return globalThis.__attipsPgErpReady;
}

async function withPgClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const pool = getPgPool();
  await ensurePgErpSchema(pool);
  const client = await pool.connect();
  try {
    if (!configuredClients.has(client)) {
      await client.query("SET search_path TO attips, public");
      configuredClients.add(client);
    }
    return await fn(client);
  } finally {
    client.release();
  }
}

function toPgPlaceholders(sql: string): string {
  let idx = 0;
  let inSingleQuote = false;
  let out = "";
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      out += ch;
    } else if (ch === "?" && !inSingleQuote) {
      idx += 1;
      out += `$${idx}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function toSqliteParams(params: SqlValue[]): Array<string | number | null> {
  return params.map((p) => {
    if (p === undefined || p === null) return null;
    if (typeof p === "boolean") return p ? 1 : 0;
    return p;
  });
}

function toPgParams(params: SqlValue[]): Array<string | number | boolean | null> {
  return params.map((p) => (p === undefined ? null : p));
}

export interface DbExecutor {
  all<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T[]>;
  get<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T | undefined>;
  run(sql: string, params?: SqlValue[]): Promise<void>;
}

export async function dbAll<T = Record<string, unknown>>(
  sql: string,
  params: SqlValue[] = []
): Promise<T[]> {
  if (isPostgresMode()) {
    return withPgClient(async (client) => {
      const res = await client.query(toPgPlaceholders(sql), toPgParams(params));
      return res.rows as T[];
    });
  }
  const db = getSqliteDb();
  return db.prepare(sql).all(...toSqliteParams(params)) as T[];
}

export async function dbGet<T = Record<string, unknown>>(
  sql: string,
  params: SqlValue[] = []
): Promise<T | undefined> {
  if (isPostgresMode()) {
    return withPgClient(async (client) => {
      const res = await client.query(toPgPlaceholders(sql), toPgParams(params));
      return res.rows[0] as T | undefined;
    });
  }
  const db = getSqliteDb();
  return db.prepare(sql).get(...toSqliteParams(params)) as T | undefined;
}

export async function dbRun(sql: string, params: SqlValue[] = []): Promise<void> {
  if (isPostgresMode()) {
    await withPgClient(async (client) => {
      await client.query(toPgPlaceholders(sql), toPgParams(params));
    });
    return;
  }
  const db = getSqliteDb();
  db.prepare(sql).run(...toSqliteParams(params));
}

export async function dbTransaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
  if (isPostgresMode()) {
    const pool = getPgPool();
    const client = await pool.connect();
    try {
      await client.query("SET search_path TO attips, public");
      await client.query("BEGIN");
      const tx: DbExecutor = {
        async all<R = Record<string, unknown>>(sql: string, params: SqlValue[] = []): Promise<R[]> {
          const res = await client.query(toPgPlaceholders(sql), toPgParams(params));
          return res.rows as R[];
        },
        async get<R = Record<string, unknown>>(
          sql: string,
          params: SqlValue[] = []
        ): Promise<R | undefined> {
          const res = await client.query(toPgPlaceholders(sql), toPgParams(params));
          return res.rows[0] as R | undefined;
        },
        async run(sql: string, params: SqlValue[] = []): Promise<void> {
          await client.query(toPgPlaceholders(sql), toPgParams(params));
        },
      };
      const result = await fn(tx);
      await client.query("COMMIT");
      return result;
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  const db = getSqliteDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const tx: DbExecutor = {
      async all<R = Record<string, unknown>>(sql: string, params: SqlValue[] = []): Promise<R[]> {
        return db.prepare(sql).all(...toSqliteParams(params)) as R[];
      },
      async get<R = Record<string, unknown>>(
        sql: string,
        params: SqlValue[] = []
      ): Promise<R | undefined> {
        return db.prepare(sql).get(...toSqliteParams(params)) as R | undefined;
      },
      async run(sql: string, params: SqlValue[] = []): Promise<void> {
        db.prepare(sql).run(...toSqliteParams(params));
      },
    };
    const result = await fn(tx);
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function asBool(v: unknown): boolean {
  return v === true || v === 1 || v === "1" || v === "true";
}

export function asNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isNaN(n) ? fallback : n;
}

export async function logAudit(
  user: { id: string; full_name: string; role: string } | null | undefined,
  action: string,
  entity: string,
  details?: string
): Promise<void> {
  try {
    await dbRun(
      `INSERT INTO audit_logs (id, user_id, user_name, user_role, action, entity, details)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        uid(),
        user?.id || null,
        user?.full_name || "System",
        user?.role || "system",
        action,
        entity,
        details || null,
      ]
    );
  } catch {
    // Audit logging is non-blocking
  }
}
