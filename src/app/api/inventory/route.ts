import { NextRequest, NextResponse } from "next/server";
import { asNum, dbAll, dbGet, dbRun } from "@/lib/db-adapter";
import { jsonError, requirePermission } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requirePermission("inventory", "view");
  if (auth.error) return auth.error;

  const items = await dbAll(
    `SELECT p.id as product_id, p.name, p.unit, p.price, p.is_active, c.name as category_name,
            COALESCE(i.quantity_available, 0) as quantity_available,
            COALESCE(i.reorder_level, 10) as reorder_level,
            COALESCE(i.warehouse_aisle, 'A1') as warehouse_aisle,
            i.updated_at
     FROM products p
     JOIN categories c ON c.id = p.category_id
     LEFT JOIN inventory i ON i.product_id = p.id
     ORDER BY quantity_available ASC, p.name ASC`
  );

  return NextResponse.json({ inventory: items });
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
