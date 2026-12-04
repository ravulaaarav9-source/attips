import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbGet, dbTransaction, isUuid, uid, type SqlValue } from "@/lib/db-adapter";
import { jsonError, requirePermission } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category");
  const search = req.nextUrl.searchParams.get("search")?.trim();
  const featured = req.nextUrl.searchParams.get("featured");
  const sort = req.nextUrl.searchParams.get("sort");
  const includeInactive = req.nextUrl.searchParams.get("includeInactive") === "1";

  const conditions: string[] = [];
  const params: SqlValue[] = [];

  if (!includeInactive) {
    conditions.push("p.is_active = TRUE");
    conditions.push("c.is_active = TRUE");
  }
  if (category && category !== "all") {
    if (isUuid(category)) {
      conditions.push("(c.id = ? OR c.slug = ?)");
      params.push(category, category);
    } else {
      conditions.push("c.slug = ?");
      params.push(category);
    }
  }
  if (featured === "1") {
    conditions.push("p.is_featured = TRUE");
  }
  if (search) {
    conditions.push("(lower(p.name) LIKE ? OR lower(p.description) LIKE ? OR lower(c.name) LIKE ? OR lower(COALESCE(p.brand, '')) LIKE ? OR lower(COALESCE(p.sku, '')) LIKE ?)");
    const q = `%${search.toLowerCase()}%`;
    params.push(q, q, q, q, q);
  }
  const brand = req.nextUrl.searchParams.get("brand")?.trim();
  if (brand && brand !== "all") {
    conditions.push("lower(COALESCE(p.brand, '')) = ?");
    params.push(brand.toLowerCase());
  }
  const maxPrice = Number(req.nextUrl.searchParams.get("maxPrice") || "");
  if (!Number.isNaN(maxPrice) && maxPrice > 0) {
    conditions.push("p.price <= ?");
    params.push(maxPrice);
  }
  if (req.nextUrl.searchParams.get("inStock") === "1") {
    conditions.push("COALESCE(i.quantity_available, 0) > 0");
  }

  let orderBy = "p.is_featured DESC, p.name ASC";
  if (sort === "price_asc") orderBy = "p.price ASC";
  if (sort === "price_desc") orderBy = "p.price DESC";
  if (sort === "newest") orderBy = "p.created_at DESC";

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const products = await dbAll(
    `SELECT p.id, p.category_id, c.name as category_name, c.slug as category_slug,
            p.name, p.slug, p.description, p.price, p.mrp, p.unit, p.image_url,
            p.is_featured, p.is_active, p.sku, p.brand, p.subcategory,
            p.hsn_code, p.gst_rate, p.purchase_price, p.batch_no, p.expiry_date, p.specifications,
            p.created_at, p.updated_at,
            COALESCE(i.quantity_available, 0) as quantity_available,
            COALESCE(i.reorder_level, 10) as reorder_level,
            COALESCE(i.warehouse_aisle, 'A1') as warehouse_aisle
     FROM products p
     JOIN categories c ON c.id = p.category_id
     LEFT JOIN inventory i ON i.product_id = p.id
     ${whereClause}
     ORDER BY ${orderBy}`,
    params
  );

  return NextResponse.json(
    { products },
    {
      headers: includeInactive
        ? { "Cache-Control": "no-store" }
        : {
            "Cache-Control": "public, max-age=15, stale-while-revalidate=120",
            "Netlify-CDN-Cache-Control": "public, durable, max-age=30, stale-while-revalidate=300",
            "Netlify-Vary": "query=category|search|featured|sort",
          },
    }
  );
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("products", "create");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const categoryId = String(body.category_id || "").trim();
    const description = String(body.description || "").trim();
    const price = Number(body.price);
    const mrp = body.mrp ? Number(body.mrp) : null;
    const unit = String(body.unit || "1 piece").trim();
    const imageUrl = String(body.image_url || "/assets/prod-basmati.svg").trim();
    const quantity = Math.max(0, Math.floor(Number(body.quantity_available ?? 25)));
    const reorderLevel = Math.max(0, Math.floor(Number(body.reorder_level ?? 10)));

    if (!name || !categoryId || !description || Number.isNaN(price) || price < 0) {
      return jsonError("Name, category, description, and valid price are required", 400);
    }

    const baseSlug = String(body.slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const existingSlug = await dbGet("SELECT id FROM products WHERE slug = ?", [baseSlug]);
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const id = uid();
    const sku = String(body.sku || `ATP-${id.slice(0, 6).toUpperCase()}`).trim();
    const brand = String(body.brand || "attips Select").trim();
    const subcategory = String(body.subcategory || "").trim() || null;
    const hsnCode = String(body.hsn_code || "").trim() || null;
    const gstRate = body.gst_rate !== undefined && body.gst_rate !== "" ? Number(body.gst_rate) : 5;
    const purchasePrice =
      body.purchase_price !== undefined && body.purchase_price !== ""
        ? Number(body.purchase_price)
        : Number((price * 0.78).toFixed(2));
    const batchNo = String(body.batch_no || "").trim() || null;
    const expiryDate = String(body.expiry_date || "").trim() || null;
    const specifications = String(body.specifications || "").trim() || null;

    await dbTransaction(async (tx) => {
      await tx.run(
        `INSERT INTO products (
           id, category_id, name, slug, description, price, mrp, unit, image_url,
           is_featured, is_active, sku, brand, subcategory, hsn_code, gst_rate, purchase_price, batch_no, expiry_date, specifications
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          categoryId,
          name,
          slug,
          description,
          price,
          mrp,
          unit,
          imageUrl,
          Boolean(body.is_featured),
          sku,
          brand,
          subcategory,
          hsnCode,
          gstRate,
          purchasePrice,
          batchNo,
          expiryDate,
          specifications,
        ]
      );

      await tx.run(
        `INSERT INTO inventory (id, product_id, quantity_available, reorder_level, warehouse_aisle, updated_by)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [uid(), id, quantity, reorderLevel, String(body.warehouse_aisle || "A1"), auth.user.id]
      );
    });

    const created = await dbGet(
      `SELECT p.*, c.name as category_name, c.slug as category_slug,
              i.quantity_available, i.reorder_level, i.warehouse_aisle
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN inventory i ON i.product_id = p.id
       WHERE p.id = ?`,
      [id]
    );

    return NextResponse.json({ product: created }, { status: 201 });
  } catch {
    return jsonError("Failed to create product", 500);
  }
}
