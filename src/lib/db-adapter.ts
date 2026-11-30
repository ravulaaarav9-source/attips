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

async function withPgClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPgPool().connect();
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
