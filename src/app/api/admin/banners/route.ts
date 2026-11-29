import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbGet, dbRun, uid } from "@/lib/db-adapter";
import { jsonError, requirePermission } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requirePermission("offers_banners", "view");
  if (auth.error) return auth.error;

  const banners = await dbAll("SELECT * FROM banners ORDER BY display_order ASC");
  return NextResponse.json({ banners });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("offers_banners", "create");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    if (!title) return jsonError("Banner title is required", 400);

    const id = uid();
    await dbRun(
      `INSERT INTO banners (id, title, subtitle, badge, cta_text, cta_link, image_url, display_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [
        id,
        title,
        String(body.subtitle || "").trim(),
        String(body.badge || "FEATURED").trim(),
        String(body.cta_text || "Shop Now").trim(),
        String(body.cta_link || "/products").trim(),
        String(body.image_url || "/assets/hero-harvest.jpg").trim(),
        Number(body.display_order || 1),
      ]
    );
    const created = await dbGet("SELECT * FROM banners WHERE id = ?", [id]);
    return NextResponse.json({ banner: created }, { status: 201 });
  } catch {
    return jsonError("Failed to create banner", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("offers_banners", "delete");
  if (auth.error) return auth.error;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return jsonError("Banner id is required", 400);

  await dbRun("DELETE FROM banners WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
