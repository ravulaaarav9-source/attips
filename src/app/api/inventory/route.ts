import { NextRequest, NextResponse } from "next/server";
import { asNum, dbAll, dbGet, dbRun, dbTransaction, logAudit, uid } from "@/lib/db-adapter";
import { jsonError, requirePermission } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requirePermission("inventory", "view");
  if (auth.error) return auth.error;

  const [items, movements] = await Promise.all([
    dbAll(
      `SELECT p.id as product_id, p.name, p.unit, p.price, p.purchase_price, p.is_active,
              p.sku, p.batch_no, p.expiry_date, c.name as category_name,
              COALESCE(i.quantity_available, 0) as quantity_available,
              COALESCE(i.reorder_level, 10) as reorder_level,
              COALESCE(i.warehouse_aisle, 'A1') as warehouse_aisle,
              i.updated_at
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN inventory i ON i.product_id = p.id
       ORDER BY quantity_available ASC, p.name ASC`
    ),
    dbAll(
      `SELECT sm.*, s.name as supplier_name
       FROM stock_movements sm
       LEFT JOIN suppliers s ON s.id = sm.supplier_id
       ORDER BY sm.created_at DESC
       LIMIT 60`
    ),
  ]);

  return NextResponse.json({ inventory: items, movements });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("inventory", "edit");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const productId = String(body.product_id || "").trim();
    const movementType = String(body.movement_type || "in").trim() as
      | "in"
      | "out"
      | "damaged"
      | "wasted"
      | "adjustment";
    const qtyInput = Math.floor(Number(body.quantity || 0));
    const unitCost = Number(body.unit_cost || 0);
    const batchNo = String(body.batch_no || "").trim() || null;
    const expiryDate = String(body.expiry_date || "").trim() || null;
    const supplierId = String(body.supplier_id || "").trim() || null;
    const notes = String(body.notes || "").trim() || null;

    if (!productId || !["in", "out", "damaged", "wasted", "adjustment"].includes(movementType) || qtyInput <= 0) {
      return jsonError("Product, valid movement type, and positive quantity are required", 400);
    }

    const prod = await dbGet<{ id: string; name: string }>("SELECT id, name FROM products WHERE id = ?", [
      productId,
    ]);
    if (!prod) return jsonError("Product not found", 404);

    const delta = movementType === "in" ? qtyInput : -qtyInput;
    const nowIso = new Date().toISOString();

    await dbTransaction(async (tx) => {
      const inv = await tx.get<{ quantity_available: number | string }>(
        "SELECT quantity_available FROM inventory WHERE product_id = ?",
        [productId]
      );
      const currentQty = asNum(inv?.quantity_available, 0);
      const nextQty = Math.max(0, currentQty + delta);

      await tx.run(
        "UPDATE inventory SET quantity_available = ?, updated_by = ?, updated_at = ? WHERE product_id = ?",
        [nextQty, auth.user.id, nowIso, productId]
      );
      if (batchNo || expiryDate) {
        await tx.run(
          "UPDATE products SET batch_no = COALESCE(?, batch_no), expiry_date = COALESCE(?, expiry_date), updated_at = ? WHERE id = ?",
          [batchNo, expiryDate, nowIso, productId]
        );
      }
      await tx.run(
        `INSERT INTO stock_movements (id, product_id, product_name, supplier_id, movement_type, quantity_change, unit_cost, batch_no, expiry_date, notes, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [uid(), productId, prod.name, supplierId, movementType, delta, unitCost, batchNo, expiryDate, notes, auth.user.id]
      );
    });

    await logAudit(auth.user, `STOCK_${movementType.toUpperCase()}`, "inventory", `${prod.name}: ${delta > 0 ? "+" : ""}${delta}`);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return jsonError("Failed to record stock movement", 500);
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("inventory", "edit");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const productId = String(body.product_id || "").trim();
    if (!productId) {
      return jsonError("product_id is required", 400);
    }

    const nowIso = new Date().toISOString();

    if (body.is_active !== undefined) {
      await dbRun("UPDATE products SET is_active = ?, updated_at = ? WHERE id = ?", [
        Boolean(body.is_active),
        nowIso,
        productId,
      ]);
    }

    if (body.quantity_available !== undefined || body.reorder_level !== undefined) {
      const existing = await dbGet<{ quantity_available: number | string; reorder_level: number | string }>(
        "SELECT quantity_available, reorder_level FROM inventory WHERE product_id = ?",
        [productId]
      );
      const quantity =
        body.quantity_available !== undefined
          ? Math.max(0, Math.floor(Number(body.quantity_available)))
          : asNum(existing?.quantity_available, 0);
      if (Number.isNaN(quantity)) {
        return jsonError("Valid quantity_available is required", 400);
      }
      const reorderLevel =
        body.reorder_level !== undefined
          ? Math.max(0, Math.floor(Number(body.reorder_level)))
          : asNum(existing?.reorder_level, 10);

      await dbRun(
        `UPDATE inventory
         SET quantity_available = ?,
             reorder_level = ?,
             updated_by = ?,
             updated_at = ?
         WHERE product_id = ?`,
        [quantity, reorderLevel, auth.user.id, nowIso, productId]
      );
    }

    const updated = await dbGet(
      `SELECT i.*, p.is_active
       FROM inventory i
       JOIN products p ON p.id = i.product_id
       WHERE i.product_id = ?`,
      [productId]
    );
    return NextResponse.json({ inventory: updated });
  } catch {
    return jsonError("Failed to update inventory", 500);
  }
}
