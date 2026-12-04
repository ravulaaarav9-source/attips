import { NextResponse } from "next/server";
import { asNum, dbAll, dbGet } from "@/lib/db-adapter";
import { requirePermission } from "@/lib/api-helpers";

function parseTimestampMs(raw: unknown): number {
  if (raw instanceof Date) return raw.getTime();
  const s = String(raw || "").trim();
  if (!s) return 0;
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(s) && !s.includes("T")) {
    return Date.parse(s.replace(" ", "T") + "Z") || 0;
  }
  return Date.parse(s) || 0;
}

function toDayString(raw: unknown): string {
  if (raw instanceof Date) return raw.toISOString().slice(0, 10);
  const s = String(raw || "").trim();
  return s.slice(0, 10);
}

export async function GET() {
  const auth = await requirePermission("analytics", "view");
  if (auth.error) return auth.error;

  const allOrders = await dbAll<{ total_amount: number | string; created_at: string | Date }>(
    `SELECT total_amount, created_at
     FROM orders
     WHERE order_status != 'cancelled'
     ORDER BY created_at DESC`
  );

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const nowMs = now.getTime();
  const sevenDaysMs = nowMs - 7 * 24 * 60 * 60 * 1000;
  const thirtyDaysMs = nowMs - 30 * 24 * 60 * 60 * 1000;

  const daily = { revenue: 0, orders: 0 };
  const weekly = { revenue: 0, orders: 0 };
  const monthly = { revenue: 0, orders: 0 };
  const byDay = new Map<string, { day: string; revenue: number; orders: number }>();

  for (const row of allOrders) {
    const amount = asNum(row.total_amount);
    const ts = parseTimestampMs(row.created_at);
    const day = toDayString(row.created_at);

    if (day === todayStr) {
      daily.revenue += amount;
      daily.orders += 1;
    }
    if (ts >= sevenDaysMs) {
      weekly.revenue += amount;
      weekly.orders += 1;
    }
    if (ts >= thirtyDaysMs) {
      monthly.revenue += amount;
      monthly.orders += 1;
    }

    if (day) {
      const existing = byDay.get(day) || { day, revenue: 0, orders: 0 };
      existing.revenue += amount;
      existing.orders += 1;
      byDay.set(day, existing);
    }
  }

  const revenueSeries = Array.from(byDay.values())
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))
    .slice(0, 14);

  const rawCounts = await dbGet<Record<string, number | string>>(
    `SELECT
      (SELECT COUNT(*) FROM products) as total_products,
      (SELECT COUNT(*) FROM products WHERE is_active = TRUE) as active_products,
      (SELECT COUNT(*) FROM products WHERE is_active = FALSE) as inactive_products,
      (SELECT COALESCE(SUM(quantity_available), 0) FROM inventory) as total_stock_qty,
      (SELECT COUNT(*) FROM customers) as total_customers,
      (SELECT COUNT(*) FROM cab_bookings WHERE status IN ('requested', 'confirmed', 'driver_assigned')) as active_cabs,
      (SELECT COUNT(*) FROM inventory WHERE quantity_available <= reorder_level) as low_stock_count,
      (SELECT COUNT(*) FROM inventory WHERE quantity_available = 0) as out_of_stock_count,
      (SELECT COUNT(*) FROM complaints WHERE status IN ('open', 'in_progress', 'escalated')) as open_complaints`
  );

  const totalCounts = {
    total_products: asNum(rawCounts?.total_products),
    active_products: asNum(rawCounts?.active_products),
    inactive_products: asNum(rawCounts?.inactive_products),
    total_stock_qty: asNum(rawCounts?.total_stock_qty),
    total_customers: asNum(rawCounts?.total_customers),
    active_cabs: asNum(rawCounts?.active_cabs),
    low_stock_count: asNum(rawCounts?.low_stock_count),
    out_of_stock_count: asNum(rawCounts?.out_of_stock_count),
    open_complaints: asNum(rawCounts?.open_complaints),
  };

  const [statusRows, profitRow, expiringProducts, priceHistory, auditLogs] = await Promise.all([
    dbAll<{ order_status: string; cnt: number | string }>(
      "SELECT order_status, COUNT(*) as cnt FROM orders GROUP BY order_status"
    ),
    dbGet<{ gross_sales: number | string; est_cost: number | string; gst_collected: number | string }>(
      `SELECT COALESCE(SUM(oi.line_total), 0) as gross_sales,
              COALESCE(SUM(oi.quantity * COALESCE(p.purchase_price, oi.unit_price * 0.78)), 0) as est_cost,
              COALESCE(SUM(oi.line_total * COALESCE(p.gst_rate, 0) / (100 + COALESCE(p.gst_rate, 0))), 0) as gst_collected
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id AND o.order_status != 'cancelled'
       LEFT JOIN products p ON p.id = oi.product_id`
    ),
    dbAll(
      `SELECT id, name, batch_no, expiry_date
       FROM products
       WHERE expiry_date IS NOT NULL AND expiry_date != ''
       ORDER BY expiry_date ASC
       LIMIT 20`
    ),
    dbAll("SELECT * FROM price_history ORDER BY created_at DESC LIMIT 20"),
    dbAll("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 30"),
  ]);

  const orderStatusCounts: Record<string, number> = {};
  for (const s of statusRows) {
    orderStatusCounts[s.order_status] = asNum(s.cnt);
  }

  const grossSales = asNum(profitRow?.gross_sales);
  const estCost = asNum(profitRow?.est_cost);
  const profitSummary = {
    gross_sales: Math.round(grossSales),
    estimated_cost: Math.round(estCost),
    estimated_profit: Math.round(grossSales - estCost),
    gst_collected: Math.round(asNum(profitRow?.gst_collected)),
  };

  const rawBreakdown = await dbAll<{
    category_name: string;
    revenue: number | string;
    units: number | string;
  }>(
    `SELECT c.name as category_name, COALESCE(SUM(oi.line_total), 0) as revenue, COALESCE(SUM(oi.quantity), 0) as units
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     LEFT JOIN order_items oi ON oi.product_id = p.id
     LEFT JOIN orders o ON o.id = oi.order_id AND o.order_status != 'cancelled'
     GROUP BY c.id, c.name
     ORDER BY revenue DESC`
  );

  const categoryBreakdown = rawBreakdown.map((r) => ({
    category_name: r.category_name,
    revenue: asNum(r.revenue),
    units: asNum(r.units),
  }));

  const rawTopProducts = await dbAll<{
    product_name: string;
    unit: string | null;
    units: number | string;
    revenue: number | string;
  }>(
    `SELECT COALESCE(oi.product_name, p.name) as product_name,
            MAX(oi.unit) as unit,
            COALESCE(SUM(oi.quantity), 0) as units,
            COALESCE(SUM(oi.line_total), 0) as revenue
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id AND o.order_status != 'cancelled'
     LEFT JOIN products p ON p.id = oi.product_id
     GROUP BY COALESCE(oi.product_name, p.name)
     ORDER BY units DESC, revenue DESC
     LIMIT 10`
  );

  const topProducts = rawTopProducts.map((r) => ({
    product_name: r.product_name,
    unit: r.unit || "",
    units: asNum(r.units),
    revenue: asNum(r.revenue),
  }));

  const lowStockItems = await dbAll(
    `SELECT p.id, p.name, p.unit, i.quantity_available, i.reorder_level, c.name as category_name
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     JOIN categories c ON c.id = p.category_id
     WHERE i.quantity_available <= i.reorder_level
     ORDER BY i.quantity_available ASC`
  );

  return NextResponse.json({
    revenue: {
      daily,
      weekly,
      monthly,
    },
    counts: totalCounts,
    orderStatusCounts,
    profitSummary,
    revenueSeries,
    categoryBreakdown,
    topProducts,
    lowStockItems,
    expiringProducts,
    priceHistory,
    auditLogs,
  });
}
