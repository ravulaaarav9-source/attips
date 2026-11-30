import { NextRequest, NextResponse } from "next/server";
import { asBool, asNum, dbAll, dbGet, dbRun, isUuid, uid } from "@/lib/db-adapter";
import { checkRolePermission, jsonError, requirePermission, requireUser } from "@/lib/api-helpers";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const lookupField = isUuid(slug) ? "p.id" : "p.slug";

  const product = await dbGet<Record<string, unknown>>(
    `SELECT p.*, c.name as category_name, c.slug as category_slug,
            COALESCE(i.quantity_available, 0) as quantity_available,
            COALESCE(i.reorder_level, 10) as reorder_level,
            COALESCE(i.warehouse_aisle, 'A1') as warehouse_aisle
     FROM products p
     JOIN categories c ON c.id = p.category_id
     LEFT JOIN inventory i ON i.product_id = p.id
     WHERE ${lookupField} = ?`,
    [slug]
  );

  if (!product) {
    return jsonError("Product not found", 404);
  }

  const related = await dbAll(
    `SELECT p.id, p.name, p.slug, p.price, p.mrp, p.unit, p.image_url,
            c.name as category_name, COALESCE(i.quantity_available, 0) as quantity_available
     FROM products p
     JOIN categories c ON c.id = p.category_id
     LEFT JOIN inventory i ON i.product_id = p.id
     WHERE p.category_id = ? AND p.id != ? AND p.is_active = TRUE
     LIMIT 4`,
    [String(product.category_id), String(product.id)]
  );

  return NextResponse.json(
    { product, related },
    {
      headers: {
        "Cache-Control": "public, max-age=15, stale-while-revalidate=120",
        "Netlify-CDN-Cache-Control": "public, durable, max-age=30, stale-while-revalidate=300",
      },
    }
  );
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireUser();
  if (auth.error) return auth.error;

  const canEditProd = await checkRolePermission(auth.user.role, "products", "edit");
  const canEditInv = await checkRolePermission(auth.user.role, "inventory", "edit");
  if (!canEditProd && !canEditInv) {
    return jsonError(`Permission denied: ${auth.user.role.toUpperCase()} cannot edit products or inventory`, 403);
  }

  const { slug } = await context.params;
  const lookupCol = isUuid(slug) ? "id" : "slug";
  const existing = await dbGet<{
    id: string;
    category_id: string;
    name: string;
    description: string;
    price: number | string;
    mrp: number | string | null;
    unit: string;
    image_url: string;
    is_featured: number | boolean;
    is_active: number | boolean;
  }>(`SELECT * FROM products WHERE ${lookupCol} = ?`, [slug]);

  if (!existing) return jsonError("Product not found", 404);

  const body = await req.json();
  const productId = String(existing.id);
  const nowIso = new Date().toISOString();

  if (canEditProd && (auth.user.role === "admin" || body.name !== undefined || body.price !== undefined)) {
    await dbRun(
      `UPDATE products
       SET category_id = ?, name = ?, description = ?, price = ?, mrp = ?,
           unit = ?, image_url = ?, is_featured = ?, is_active = ?, updated_at = ?
       WHERE id = ?`,
      [
        body.category_id ?? existing.category_id,
        body.name !== undefined ? String(body.name).trim() : existing.name,
        body.description !== undefined ? String(body.description).trim() : existing.description,
        body.price !== undefined ? Number(body.price) : asNum(existing.price),
        body.mrp !== undefined ? (body.mrp ? Number(body.mrp) : null) : existing.mrp !== null ? asNum(existing.mrp) : null,
        body.unit !== undefined ? String(body.unit).trim() : existing.unit,
        body.image_url !== undefined ? String(body.image_url).trim() : existing.image_url,
        body.is_featured !== undefined ? Boolean(body.is_featured) : asBool(existing.is_featured),
        body.is_active !== undefined ? Boolean(body.is_active) : asBool(existing.is_active),
        nowIso,
        productId,
      ]
    );
  } else if (body.is_active !== undefined) {
    await dbRun("UPDATE products SET is_active = ?, updated_at = ? WHERE id = ?", [
      Boolean(body.is_active),
      nowIso,
      productId,
    ]);
  }

  if (body.quantity_available !== undefined || body.reorder_level !== undefined || body.warehouse_aisle !== undefined) {
    const inv = await dbGet<{
      quantity_available: number | string;
      reorder_level: number | string;
      warehouse_aisle: string;
    }>("SELECT * FROM inventory WHERE product_id = ?", [productId]);
    if (inv) {
      await dbRun(
        `UPDATE inventory
         SET quantity_available = ?, reorder_level = ?, warehouse_aisle = ?, updated_by = ?, updated_at = ?
         WHERE product_id = ?`,
        [
          body.quantity_available !== undefined
            ? Math.max(0, Math.floor(Number(body.quantity_available)))
            : asNum(inv.quantity_available),
          body.reorder_level !== undefined
            ? Math.max(0, Math.floor(Number(body.reorder_level)))
            : asNum(inv.reorder_level),
          body.warehouse_aisle !== undefined ? String(body.warehouse_aisle) : inv.warehouse_aisle,
          auth.user.id,
          nowIso,
          productId,
        ]
      );
    } else {
      await dbRun(
        `INSERT INTO inventory (id, product_id, quantity_available, reorder_level, warehouse_aisle, updated_by)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          uid(),
          productId,
          Math.max(0, Math.floor(Number(body.quantity_available ?? 0))),
          Math.max(0, Math.floor(Number(body.reorder_level ?? 10))),
          String(body.warehouse_aisle || "A1"),
          auth.user.id,
        ]
      );
    }
  }

  const updated = await dbGet(
    `SELECT p.*, c.name as category_name, c.slug as category_slug,
            COALESCE(i.quantity_available, 0) as quantity_available,
            COALESCE(i.reorder_level, 10) as reorder_level,
            COALESCE(i.warehouse_aisle, 'A1') as warehouse_aisle
     FROM products p
     JOIN categories c ON c.id = p.category_id
     LEFT JOIN inventory i ON i.product_id = p.id
     WHERE p.id = ?`,
    [productId]
  );

  return NextResponse.json({ product: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requirePermission("products", "delete");
  if (auth.error) return auth.error;

  const { slug } = await context.params;
  const lookupCol = isUuid(slug) ? "id" : "slug";
  const existing = await dbGet<{ id: string }>(`SELECT id FROM products WHERE ${lookupCol} = ?`, [slug]);
  if (!existing) return jsonError("Product not found", 404);

  await dbRun("DELETE FROM products WHERE id = ?", [existing.id]);
  return NextResponse.json({ ok: true });
}
