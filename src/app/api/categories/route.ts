import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbGet, dbRun, uid } from "@/lib/db-adapter";
import { jsonError, requirePermission } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  const includeInactive = req.nextUrl.searchParams.get("includeInactive") === "1";

  let sql = `
    SELECT c.id, c.name, c.slug, c.description, c.image_url, c.display_order, c.is_active,
           (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = TRUE) as product_count
    FROM categories c
  `;
  if (!includeInactive) {
    sql += " WHERE c.is_active = TRUE";
  }
  sql += " ORDER BY c.display_order ASC, c.name ASC";

  const categories = await dbAll(sql);
  return NextResponse.json(
    { categories },
    {
      headers: includeInactive
        ? { "Cache-Control": "no-store" }
        : {
            "Cache-Control": "public, max-age=15, stale-while-revalidate=120",
            "Netlify-CDN-Cache-Control": "public, durable, max-age=30, stale-while-revalidate=300",
          },
    }
  );
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("categories", "create");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) return jsonError("Category name is required", 400);

    const slug = String(body.slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const exists = await dbGet("SELECT id FROM categories WHERE slug = ?", [slug]);
    if (exists) return jsonError("A category with this slug already exists", 409);

    const id = uid();
    await dbRun(
      `INSERT INTO categories (id, name, slug, description, image_url, display_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, TRUE)`,
      [
        id,
        name,
        slug,
        String(body.description || "").trim(),
        String(body.image_url || "/assets/cat-general.jpg").trim(),
        Number(body.display_order || 10),
      ]
    );

    const created = await dbGet("SELECT * FROM categories WHERE id = ?", [id]);
    return NextResponse.json({ category: created }, { status: 201 });
  } catch {
    return jsonError("Failed to create category", 500);
  }
}
